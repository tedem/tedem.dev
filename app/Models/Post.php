<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Locale;
use App\Markdown\MarkdownRenderer;
use App\Support\EditVersion;
use App\Support\PostImage;
use Carbon\CarbonImmutable;
use Database\Factories\PostFactory;
use Dom\HTMLDocument;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Str;
use Override;

/**
 * A blog post, written in Markdown in the admin area.
 *
 * @property int $id
 * @property string $public_id
 * @property int $reads
 * @property int $reading_minutes
 * @property Locale $locale
 * @property string $title
 * @property string $slug
 * @property string $description
 * @property string $body
 * @property CarbonImmutable|null $published_at
 * @property CarbonImmutable|null $revised_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read \Illuminate\Database\Eloquent\Collection<int, Comment> $comments
 * @property-read int|null $comments_count
 */
#[Fillable(['locale', 'title', 'slug', 'description', 'body', 'published_at'])]
final class Post extends Model
{
    /** @use HasFactory<PostFactory> */
    use HasFactory;

    /** Saved posts keep the time they were given: A new pace needs a migration that counts them again. */
    private const int WORDS_PER_MINUTE = 200;

    private const int PUBLIC_ID_LENGTH = 6;

    /**
     * A new post is in the site's default language until told otherwise.
     *
     * @var array<string, mixed>
     */
    #[Override]
    protected $attributes = [
        'locale' => Locale::Turkish->value,
    ];

    /**
     * A new, unused code for a post's URL: six random letters and digits. Assigned once when
     * the post is created and never changed, so a post's links outlive any rename.
     */
    public static function newPublicId(): string
    {
        do {
            $code = Str::random(self::PUBLIC_ID_LENGTH);
        } while (self::query()->where('public_id', $code)->exists());

        return $code;
    }

    /**
     * The public address, under the post's own language: /posts/{slug}/{publicId} for
     * Turkish, /en/posts/{slug}/{publicId} for English.
     */
    public function url(): string
    {
        return route($this->locale->route('posts.show'), ['slug' => $this->slug, 'publicId' => $this->public_id]);
    }

    /** @return HasMany<Comment, $this> */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    /** What the editor was opened with, for EditVersion. */
    public function editVersion(): string
    {
        return EditVersion::of($this, ['locale', 'title', 'slug', 'description', 'body', 'published_at']);
    }

    public function isPublished(): bool
    {
        return $this->published_at !== null && $this->published_at->isPast();
    }

    /**
     * The body rendered to HTML. Cached by its language and text, since code highlighting makes rendering
     * the slowest part of showing a post. For a month, so that what an edit left behind goes
     * too: Deploys delete only what has expired.
     */
    public function html(): string
    {
        return Cache::remember(
            'posts.html.'.MarkdownRenderer::VERSION.'.'.$this->locale->value.'.'.hash('xxh128', $this->body),
            now()->addDays(30),
            fn (): string => resolve(MarkdownRenderer::class)->render($this->body, $this->locale),
        );
    }

    /**
     * The post's h2 and h3 headings, for its table of contents. The IDs are the ones the
     * Markdown renderer gives the headings, so the entries link straight to them.
     *
     * @return list<array{level: int, id: string, text: string}>
     */
    public function outline(): array
    {
        $document = $this->document();
        $outline = [];

        foreach ($document->querySelectorAll('h2, h3') as $heading) {
            $id = $heading->getAttribute('id');

            if ($id === null || $id === '') {
                continue;
            }

            $heading->querySelector('a.heading-permalink')?->remove();

            $outline[] = [
                'level' => $heading->tagName === 'H2' ? 2 : 3,
                'id' => $id,
                'text' => mb_trim((string) $heading->textContent),
            ];
        }

        return $outline;
    }

    /**
     * Counts for the post page's side panel, from what a reader sees: the rendered body
     * without the "#" heading permalinks. Code counts as text too.
     *
     * @return array{words: int, characters: int, charactersWithoutSpaces: int, headings: int, codeBlocks: int, links: int, images: int}
     */
    public function stats(): array
    {
        $document = $this->document();

        foreach ($document->querySelectorAll('a.heading-permalink') as $permalink) {
            $permalink->remove();
        }

        $text = mb_trim((string) preg_replace('/\s+/u', ' ', (string) $document->body?->textContent));

        return [
            'words' => $this->countWords($text),
            'characters' => mb_strlen($text),
            'charactersWithoutSpaces' => mb_strlen(str_replace(' ', '', $text)),
            'headings' => $document->querySelectorAll('h2, h3, h4, h5, h6')->length,
            'codeBlocks' => $document->querySelectorAll('pre')->length,
            'links' => $document->querySelectorAll('a[href]')->length,
            'images' => $document->querySelectorAll('img')->length,
        ];
    }

    /** How long the body takes to read. Kept in `reading_minutes`, so that a list needn't render its posts. */
    public function countReadingMinutes(): int
    {
        // The words a reader sees, as in stats(): "&quot;" and "&gt;" are signs, not words.
        $text = html_entity_decode(strip_tags($this->html()), ENT_QUOTES | ENT_HTML5);

        return max(1, (int) ceil($this->countWords($text) / self::WORDS_PER_MINUTE));
    }

    /**
     * The day the post's text last changed while it was on the site, or null if it hasn't since
     * the day it's dated. updated_at can't tell: It moves with a new slug or date too, and a post
     * entered with a date in the past has a later one from the start. What changes while the post
     * is taken down doesn't count: It goes out again with the date it's given then.
     */
    public function revisedOn(): ?string
    {
        $revised = $this->revised_at?->toDateString();
        $published = $this->published_at?->toDateString();

        return $revised !== null && $published !== null && $revised > $published ? $revised : null;
    }

    /**
     * What a post list needs: everything but the body.
     *
     * @return array{slug: string, publicId: string, title: string, description: string, publishedAt: string|null, updatedAt: string|null, readingMinutes: int, reads: int}
     */
    public function toSummary(): array
    {
        return [
            'slug' => $this->slug,
            'publicId' => $this->public_id,
            'title' => $this->title,
            'description' => $this->description,
            'publishedAt' => $this->published_at?->toDateString(),
            'updatedAt' => $this->revisedOn(),
            'readingMinutes' => $this->reading_minutes,
            'reads' => (int) $this->reads,
        ];
    }

    protected static function booted(): void
    {
        self::creating(function (self $post): void {
            $post->public_id ??= self::newPublicId();
        });

        self::saving(function (self $post): void {
            if ($post->isDirty('body')) {
                $post->reading_minutes = $post->countReadingMinutes();
            }
        });

        self::updating(function (self $post): void {
            $published = $post->getOriginal('published_at');

            if ($published instanceof CarbonImmutable && $published->isPast() && $post->isDirty(['title', 'description', 'body'])) {
                $post->revised_at = CarbonImmutable::now();
            }
        });

        // Its share image carries the title and the description, so it goes with the post.
        self::updated(function (self $post): void {
            if (! $post->isPublished()) {
                resolve(PostImage::class)->forget($post);
            }
        });
        self::deleted(fn (self $post) => resolve(PostImage::class)->forget($post));
    }

    /**
     * Posts whose publication date has come; drafts (no date) and scheduled posts are left out.
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->whereNotNull('published_at')->where('published_at', '<=', Date::now());
    }

    /**
     * Only what toSummary() needs, so that a list doesn't fetch the bodies.
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function summarized(Builder $query): void
    {
        $query->select(['id', 'slug', 'public_id', 'title', 'description', 'published_at', 'revised_at', 'reading_minutes', 'reads']);
    }

    /**
     * Posts written in the given language.
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function inLocale(Builder $query, Locale $locale): void
    {
        $query->where('locale', $locale->value);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'locale' => Locale::class,
            'published_at' => 'immutable_datetime',
            'revised_at' => 'immutable_datetime',
            'reads' => 'integer',
            'reading_minutes' => 'integer',
        ];
    }

    /**
     * Words in any script: runs of letters and digits, with inner apostrophes and hyphens
     * ("Türkiye’de", "end-to-end"). str_word_count() only knows ASCII letters, so it split
     * Turkish words at every "ş" or "ı".
     */
    private function countWords(string $text): int
    {
        return (int) preg_match_all("/[\\p{L}\\p{N}]+(?:['’-][\\p{L}\\p{N}]+)*/u", $text);
    }

    private function document(): HTMLDocument
    {
        return HTMLDocument::createFromString('<!DOCTYPE html><body>'.$this->html().'</body>', LIBXML_NOERROR);
    }
}
