<?php

declare(strict_types=1);

use App\Models\Comment;
use App\Models\Post;
use Illuminate\Cache\Events\KeyWritten;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;

test('the posts page lists published posts, newest first', function (): void {
    Post::factory()->create(['slug' => 'older', 'published_at' => now()->subDays(5)]);
    Post::factory()->create(['slug' => 'newer', 'published_at' => now()->subDay()]);
    Post::factory()->draft()->create(['slug' => 'draft']);
    Post::factory()->scheduled()->create(['slug' => 'later']);

    $this->get(route('posts'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('site/posts')
            ->has('posts', 2)
            ->where('posts.0.slug', 'newer')
            ->where('posts.1.slug', 'older')
            ->missing('posts.0.html'));
});

test('a post page shows rendered Markdown and its neighbors', function (): void {
    $older = Post::factory()->create(['published_at' => now()->subDays(3)]);
    $post = Post::factory()->create([
        'slug' => 'middle',
        'body' => "## Heading\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```js\nconsole.log(1)\n```",
        'published_at' => now()->subDays(2),
    ]);
    $newer = Post::factory()->create(['published_at' => now()->subDay()]);

    $this->get($post->url())
        ->assertOk()
        ->assertHeaderMissing('X-Robots-Tag')
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('site/post')
            ->where('post.slug', 'middle')
            ->where('post.publicId', $post->public_id)
            ->where('post.html', fn (string $html): bool => str_contains($html, '<table>')
                && str_contains($html, 'class="phiki language-javascript'))
            ->where('older.slug', $older->slug)
            ->where('newer.slug', $newer->slug));
});

test('a post that was edited shows its new text', function (): void {
    $post = Post::factory()->create(['body' => 'The first text.']);
    $this->get($post->url())->assertInertia(fn (Assert $page): Assert => $page->where('post.html', fn (string $html): bool => str_contains($html, 'The first text.')));

    $post->update(['body' => 'The second text.']);

    $this->get($post->url())->assertInertia(fn (Assert $page): Assert => $page
        ->where('post.html', fn (string $html): bool => str_contains($html, 'The second text.') && ! str_contains($html, 'The first text.')));
});

test("drafts and scheduled posts aren't found", function (): void {
    $draft = Post::factory()->draft()->create();
    $scheduled = Post::factory()->scheduled()->create();

    $this->get($draft->url())->assertNotFound();
    $this->get($scheduled->url())->assertNotFound();
});

test('a wrong or old slug redirects to the current address', function (): void {
    $post = Post::factory()->create(['slug' => 'merhaba-dunya']);

    $this->get(route('posts.show', ['slug' => 'something-else', 'publicId' => $post->public_id]))
        ->assertStatus(301)
        ->assertRedirect($post->url());
});

test('browsers ask again for an old address, so a post can take one back', function (): void {
    $post = Post::factory()->create(['slug' => 'ilk']);
    $first = $post->url();
    $post->update(['slug' => 'ikinci']);
    $second = $post->url();

    expect($this->get($first)->headers->get('Cache-Control'))->toContain('no-cache');

    $post->update(['slug' => 'ilk']);

    $this->get($second)->assertStatus(301)->assertRedirect($first);
    $this->get($first)->assertOk();
});

test('the reading time counts the words a reader sees, not the signs of the HTML', function (): void {
    // 200 words are a minute; each quotation mark and ">" is an entity in the HTML.
    $post = Post::factory()->create(['body' => str_repeat('"a" > ', 200)]);

    expect($post->reading_minutes)->toBe(1)
        ->and($post->stats()['words'])->toBe(200);
});

test('the reading time follows the body', function (): void {
    $post = Post::factory()->create(['body' => str_repeat('word ', 1000)]);
    expect($post->fresh()?->reading_minutes)->toBe(5);

    $post->update(['body' => str_repeat('word ', 300)]);
    expect($post->fresh()?->reading_minutes)->toBe(2);
});

test('lists of posts never fetch the bodies', function (string $path): void {
    Post::factory()->count(3)->create();
    DB::enableQueryLog();

    $this->get($path)->assertOk();

    $queries = collect(DB::getQueryLog())->pluck('query')->filter(fn (string $query): bool => str_contains($query, 'from "posts"'));

    expect($queries)->toHaveCount(1)
        ->and($queries->first())->not->toContain('*, ')->not->toContain('select *')->not->toContain('"body"');
})->with(['/', '/posts', '/github']);

test('a post page fetches no other body than its own', function (): void {
    $post = Post::factory()->create(['published_at' => now()->subDays(2)]);
    Post::factory()->create(['published_at' => now()->subDays(3)]);
    Post::factory()->create(['published_at' => now()->subDay()]);
    DB::enableQueryLog();

    $this->get($post->url())->assertOk();

    $queries = collect(DB::getQueryLog())->pluck('query')->filter(fn (string $query): bool => str_contains($query, 'from "posts"'));

    expect($queries)->toHaveCount(3)
        ->and($queries->filter(fn (string $query): bool => str_contains($query, 'select *')))->toHaveCount(1);
});

test('a new post is rendered once, not again for its first reader', function (): void {
    $post = Post::factory()->create();
    Event::fake([KeyWritten::class]);

    $this->get($post->url())->assertOk();

    Event::assertNotDispatched(KeyWritten::class, fn (KeyWritten $event): bool => str_starts_with($event->key, 'posts.html.'));
});

test('posts written before the reading time was kept get theirs from the migration', function (): void {
    $post = Post::factory()->create(['body' => str_repeat('word ', 1000)]);
    $migration = require database_path('migrations/2026_12_27_000002_add_reading_minutes_to_posts_table.php');

    $migration->down();
    $migration->up();

    expect($post->fresh())->reading_minutes->toBe(5)
        ->and($post->fresh()?->updated_at?->getTimestamp())->toBe($post->updated_at?->getTimestamp());
});

test('renaming a post keeps its old link working', function (): void {
    $post = Post::factory()->create(['slug' => 'merhaba-dunya']);
    $oldUrl = $post->url();

    $post->update(['slug' => 'hello-world']);

    $this->get($oldUrl)->assertStatus(301)->assertRedirect($post->url());
    $this->get($post->url())->assertOk();
});

test("codes that aren't a post aren't found", function (): void {
    Post::factory()->create();

    $this->get(route('posts.show', ['slug' => 'any', 'publicId' => 'zzzzzz']))->assertNotFound();
});

test("every post gets its own six-character code when it's created", function (): void {
    $posts = Post::factory()->count(5)->create();

    expect($posts->pluck('public_id')->unique())->toHaveCount(5)
        ->each->toMatch('/^[A-Za-z0-9]{6}$/');
});

test("a post keeps its code when it's edited", function (): void {
    $post = Post::factory()->create();
    $code = $post->public_id;

    $post->update(['title' => 'Renamed', 'slug' => 'renamed']);

    expect($post->refresh()->public_id)->toBe($code);
});

test('the home page shows the three latest posts', function (): void {
    Post::factory()->count(4)->sequence(fn ($sequence): array => ['published_at' => now()->subDays($sequence->index + 1)])->create();

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page): Assert => $page->has('latestPosts', 3));
});

test('the sitemap lists published posts with their date', function (): void {
    $post = Post::factory()->create(['slug' => 'in-sitemap']);
    Post::factory()->draft()->create(['slug' => 'not-in-sitemap']);

    $this->get(route('sitemap'))
        ->assertSee('<loc>'.$post->url().'</loc><lastmod>'.$post->published_at?->toDateString().'</lastmod>', false)
        ->assertDontSee('not-in-sitemap');
});

test('the posts page counts approved comments per post', function (): void {
    $post = Post::factory()->create();
    Comment::factory()->for($post)->count(2)->create();
    Comment::factory()->for($post)->pending()->create();

    $this->get(route('posts'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('posts.0.commentCount', 2));
});

test('a post page lists its h2 and h3 headings for the table of contents', function (): void {
    $post = Post::factory()->create(['body' => "## First **part**\n\nText.\n\n### A detail\n\n#### Too deep\n\n## Second"]);

    $this->get($post->url())
        ->assertInertia(fn (Assert $page): Assert => $page->where('post.outline', [
            ['level' => 2, 'id' => 'first-part', 'text' => 'First part'],
            ['level' => 3, 'id' => 'a-detail', 'text' => 'A detail'],
            ['level' => 2, 'id' => 'second', 'text' => 'Second'],
        ]));
});

test('a post page counts words, characters, and parts of the post', function (): void {
    $post = Post::factory()->create(['body' => "## Başlık\n\nTürkiye’de çalışıyorum, end-to-end. [link](https://example.com)\n\n```php\necho 1;\n```\n\n![alt](/a.png)"]);

    $this->get($post->url())
        ->assertInertia(fn (Assert $page): Assert => $page->where('post.stats', [
            'words' => 7,
            'characters' => 55,
            'charactersWithoutSpaces' => 49,
            'headings' => 1,
            'codeBlocks' => 1,
            'links' => 1,
            'images' => 1,
        ]));
});

test('a post shows an update only when it changed after it went out', function (string $updated, ?string $shown): void {
    $post = Post::factory()->create(['published_at' => '2026-11-20 09:00:00']);
    Post::query()->whereKey($post->id)->toBase()->update(['revised_at' => $updated]);

    $this->get($post->url())->assertInertia(fn (Assert $page): Assert => $page->where('post.updatedAt', $shown));
    $this->get(route('sitemap'))->assertSee('<lastmod>'.($shown ?? '2026-11-20').'</lastmod>', false);
})->with([
    'dated anew since' => ['2026-11-19 18:00:00', null],
    'edited the same day' => ['2026-11-20 15:00:00', null],
    'edited a day later' => ['2026-11-21 10:00:00', '2026-11-21'],
]);

test('only a new text on the site counts as an update', function (): void {
    $this->travelTo('2026-11-20 09:00:00');
    $draft = Post::factory()->draft()->create();
    $backdated = Post::factory()->create(['published_at' => '2026-10-01 09:00:00']);

    $this->travelTo('2026-11-22 09:00:00');
    $draft->update(['body' => 'Rewritten before it went out.', 'published_at' => '2026-10-01 09:00:00']);
    $backdated->update(['slug' => 'another', 'published_at' => '2026-10-02 09:00:00']);

    expect($draft->revisedOn())->toBeNull()
        ->and($backdated->revisedOn())->toBeNull();

    $draft->update(['body' => 'Rewritten on the site.']);
    expect($draft->fresh()?->revisedOn())->toBe('2026-11-22');

    $draft->update(['published_at' => '2026-11-22 09:00:00']);
    expect($draft->fresh()?->revisedOn())->toBeNull();
});
