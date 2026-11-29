<?php

declare(strict_types=1);

namespace App\Support;

use App\Enums\Locale;
use App\Models\Post;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use RuntimeException;

/**
 * A post's share image: 1200x630 PNG with its title and description, for link previews
 * (og:image, twitter:image). Drawn by resources/og/post-image.mjs on first request and
 * kept in storage/app/og, one file per version of the post, so an edit gets a new image.
 */
final class PostImage
{
    public const int WIDTH = 1200;

    public const int HEIGHT = 630;

    /** Seconds the renderer may take; it is about half a second. */
    private const int TIMEOUT = 30;

    /**
     * The image file for the post as it is now, drawn if it does not exist yet.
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

    /** Changes whenever the post is saved: part of the file name and of the image URL. */
    public function version(Post $post): int
    {
        return $post->updated_at?->getTimestamp() ?? 0;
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
            ->input(json_encode($this->text($post), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE))
            ->run(['node', 'resources/og/post-image.mjs', $path]);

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

    /**
     * What the image says, in the post's language.
     *
     * @return array{title: string, description: string, label: string, meta: string, site: string}
     */
    private function text(Post $post): array
    {
        $turkish = $post->locale === Locale::Turkish;
        $minutes = $post->readingMinutes();

        return [
            'title' => $post->title,
            'description' => $post->description,
            'label' => $turkish ? '~/yazılar' : '~/posts',
            'meta' => implode(' · ', array_filter([
                (string) config('app.owner'),
                $post->published_at?->format($turkish ? 'd.m.Y' : 'd/m/Y'),
                $turkish ? "{$minutes} dk okuma" : "{$minutes} min read",
            ])),
            'site' => (string) parse_url((string) config('app.url'), PHP_URL_HOST),
        ];
    }
}
