<?php

declare(strict_types=1);

namespace App\Support;

use App\Enums\Locale;
use App\Models\Post;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use IntlDateFormatter;
use RuntimeException;

/**
 * A post's share image: a 1200x630 PNG with its title and description, for link previews
 * (og:image, twitter:image). Drawn by resources/og/post-image.mjs on first request and
 * kept in storage/app/og, one file per version of the post and of the design.
 */
final class PostImage
{
    public const int WIDTH = 1200;

    public const int HEIGHT = 630;

    private const string SCRIPT = 'resources/og/post-image.mjs';

    /** The card the script draws on, shared with the site's own share image. */
    private const string CARD = 'resources/og/card.mjs';

    /** Seconds the renderer may take; it's about half a second. */
    private const int TIMEOUT = 30;

    /** The renderer's own code, the script and its card, so a new design means new images. */
    private ?string $design = null;

    /**
     * The image file for the post as it is now, drawn if it doesn't exist yet.
     *
     * @throws RuntimeException when the renderer fails
     */
    public function file(Post $post): string
    {
        $path = $this->path($post);

        if (! File::exists($path)) {
            $this->render($post, $path);
        }

        return $path;
    }

    /**
     * Changes whenever the post is saved, or the design or what the image says changes: part of
     * the file name and of the image URL, so neither this server nor a link preview keeps an
     * outdated image.
     */
    public function version(Post $post): string
    {
        $this->design ??= File::get(base_path(self::SCRIPT)).File::get(base_path(self::CARD));

        return ($post->updated_at?->getTimestamp() ?? 0).'-'.mb_substr(hash('xxh128', $this->design.$this->input($post)), 0, 8);
    }

    /** Deletes the post's images, for a post that is no longer public. */
    public function forget(Post $post): void
    {
        File::delete(File::glob(storage_path("app/og/posts/{$post->public_id}-*.png")));
    }

    private function path(Post $post): string
    {
        return storage_path("app/og/posts/{$post->public_id}-{$this->version($post)}.png");
    }

    private function render(Post $post, string $path): void
    {
        File::ensureDirectoryExists(dirname($path));

        $result = Process::path(base_path())
            ->timeout(self::TIMEOUT)
            ->input($this->input($post))
            ->run(['node', self::SCRIPT, $path]);

        if ($result->failed() || ! File::exists($path)) {
            throw new RuntimeException('Rendering the share image failed: '.mb_trim($result->errorOutput()));
        }

        // Earlier versions of this post's image are no longer linked from anywhere.
        foreach (File::glob(dirname($path)."/{$post->public_id}-*.png") as $old) {
            if ($old !== $path) {
                File::delete($old);
            }
        }
    }

    private function input(Post $post): string
    {
        return json_encode($this->text($post), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * What the image says, in the post's language, as the post page's header says it: the
     * list it belongs to and its code, then its published date, reading time, and author.
     *
     * @return array{title: string, description: string, section: string, code: string, details: list<array{label: string, value: string}>, site: string}
     */
    private function text(Post $post): array
    {
        $turkish = $post->locale === Locale::Turkish;
        $minutes = $post->readingMinutes();
        // "29 Kas 2026" / "November 29, 2026", as formatPostDate() writes it on the page.
        $published = $post->published_at === null ? null : (string) new IntlDateFormatter(
            $turkish ? 'tr_TR' : 'en_US',
            timezone: (string) config('app.timezone'),
            pattern: $turkish ? 'd MMM y' : 'MMMM d, y',
        )->format($post->published_at);

        return [
            'title' => $post->title,
            'description' => $post->description,
            'section' => $turkish ? 'Yazılar' : 'Posts',
            'code' => '#'.$post->public_id,
            'details' => array_values(array_filter([
                $published === null ? null : ['label' => $turkish ? 'Yayın' : 'Published', 'value' => $published],
                ['label' => $turkish ? 'Okuma süresi' : 'Reading time', 'value' => $turkish ? "{$minutes} dk" : "{$minutes} min"],
                ['label' => $turkish ? 'Yazar' : 'Author', 'value' => (string) config('app.owner')],
            ])),
            'site' => (string) parse_url((string) config('app.url'), PHP_URL_HOST),
        ];
    }
}
