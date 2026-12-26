<?php

declare(strict_types=1);

use App\Enums\Locale;
use App\Models\Post;
use App\Support\PostImage;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * Share images (App\Support\PostImage, resources/og/post-image.mjs). Storage points at a
 * temporary folder, so no test writes into the real storage/app/og.
 */

beforeEach(function (): void {
    $this->storage = sys_get_temp_dir().'/tedem-og-'.uniqid();
    $this->app->useStoragePath($this->storage);
    Process::preventStrayProcesses();
});

afterEach(function (): void {
    File::deleteDirectory($this->storage);
});

/**
 * Fakes the renderer: writes a stand-in PNG where it was told to. Returns the JSON input
 * of each run.
 *
 * @return ArrayObject<int, array<string, string>>
 */
function fakeRenderer(): ArrayObject
{
    $inputs = new ArrayObject;

    Process::fake(function (PendingProcess $process) use ($inputs) {
        $inputs[] = json_decode((string) $process->input, true);
        $command = (array) $process->command;
        File::put(end($command), "\x89PNG fake");

        return Process::result();
    });

    return $inputs;
}

test('a published post has a share image, drawn once and then reused', function (): void {
    fakeRenderer();
    $post = Post::factory()->create(['title' => 'Hello', 'description' => 'A first post.']);
    $url = route('posts.image', ['publicId' => $post->public_id]);

    $this->get($url)
        ->assertOk()
        ->assertHeader('Content-Type', 'image/png')
        ->assertHeader('Cache-Control', 'immutable, max-age=31536000, public, s-maxage=86400');

    $this->get($url)->assertOk();

    Process::assertRanTimes(fn (PendingProcess $process): bool => $process->command[0] === 'node'
        && $process->command[1] === 'resources/og/post-image.mjs', 1);
});

test("the image text is in the post's language", function (Locale $locale, string $section, array $labels, string $date, string $minutes): void {
    $inputs = fakeRenderer();
    $post = Post::factory()->create([
        'locale' => $locale,
        'title' => 'Title',
        'description' => 'Description.',
        'published_at' => '2026-11-29 10:00:00',
    ]);

    $this->get(route('posts.image', ['publicId' => $post->public_id]))->assertOk();

    expect($inputs[0])
        ->title->toBe('Title')
        ->description->toBe('Description.')
        ->section->toBe($section)
        ->code->toBe("#{$post->public_id}")
        ->details->toBe([
            ['label' => $labels[0], 'value' => $date],
            ['label' => $labels[1], 'value' => "{$post->readingMinutes()} {$minutes}"],
            ['label' => $labels[2], 'value' => 'Medet Erdal'],
        ])
        ->site->toBe(parse_url(config('app.url'), PHP_URL_HOST));
})->with([
    'Turkish' => [Locale::Turkish, 'Yazılar', ['Yayın', 'Okuma süresi', 'Yazar'], '29 Kas 2026', 'dk'],
    'English' => [Locale::English, 'Posts', ['Published', 'Reading time', 'Author'], 'November 29, 2026', 'min'],
]);

test("the image's date is the page's, also for a post published just after midnight", function (): void {
    $inputs = fakeRenderer();
    $post = Post::factory()->create(['locale' => Locale::Turkish, 'published_at' => '2026-12-14 01:22:00']);

    $this->get(route('posts.image', ['publicId' => $post->public_id]))->assertOk();

    expect($inputs[0]['details'][0]['value'])->toBe('14 Ara 2026');
});

test('an edited post gets a new image, and the old one is removed', function (): void {
    fakeRenderer();
    $post = Post::factory()->create();
    $this->get(route('posts.image', ['publicId' => $post->public_id]))->assertOk();
    $first = File::glob(storage_path("app/og/posts/{$post->public_id}-*.png"));

    $this->travel(1)->minutes();
    $post->update(['title' => 'A new title']);
    $this->get(route('posts.image', ['publicId' => $post->public_id]))->assertOk();
    $second = File::glob(storage_path("app/og/posts/{$post->public_id}-*.png"));

    expect($first)->toHaveCount(1)
        ->and($second)->toHaveCount(1)
        ->and($second)->not->toBe($first);
});

test('the version changes with the post and with the design', function (): void {
    $post = Post::factory()->create();
    $version = resolve(PostImage::class)->version($post);

    expect($version)->toMatch('/^\d+-[0-9a-f]{8}$/')
        ->toStartWith($post->updated_at->getTimestamp().'-')
        ->toBe(resolve(PostImage::class)->version($post));

    // The design: The scripts are read from a copy, one of them changed.
    $copy = $this->storage.'/copy';
    File::ensureDirectoryExists("{$copy}/resources/og");
    File::copy(base_path('resources/og/card.mjs'), "{$copy}/resources/og/card.mjs");
    File::put("{$copy}/resources/og/post-image.mjs", 'another design');
    $base = base_path();
    $this->app->setBasePath($copy);
    $redesigned = (new PostImage)->version($post);
    $this->app->setBasePath($base);

    expect($redesigned)->not->toBe($version);
});

test('the version changes with what the image says', function (): void {
    $post = Post::factory()->create();
    $version = resolve(PostImage::class)->version($post);

    config(['app.owner' => 'Someone Else']);

    expect(resolve(PostImage::class)->version($post))->not->toBe($version);
});

test('a post that is deleted or taken back loses its image', function (Closure $away): void {
    fakeRenderer();
    [$post, $other] = Post::factory()->count(2)->create();
    $this->get(route('posts.image', ['publicId' => $post->public_id]))->assertOk();
    $this->get(route('posts.image', ['publicId' => $other->public_id]))->assertOk();

    $away($post);

    expect(File::glob(storage_path("app/og/posts/{$post->public_id}-*.png")))->toBeEmpty()
        ->and(File::glob(storage_path("app/og/posts/{$other->public_id}-*.png")))->toHaveCount(1);
})->with([
    'deleted' => [fn (Post $post) => $post->delete()],
    'back to a draft' => [fn (Post $post) => $post->update(['published_at' => null])],
    'scheduled' => [fn (Post $post) => $post->update(['published_at' => now()->addWeek()])],
]);

test('drafts and scheduled posts have no image', function (): void {
    fakeRenderer();
    $draft = Post::factory()->draft()->create();
    $scheduled = Post::factory()->scheduled()->create();

    $this->get(route('posts.image', ['publicId' => $draft->public_id]))->assertNotFound();
    $this->get(route('posts.image', ['publicId' => $scheduled->public_id]))->assertNotFound();

    Process::assertNothingRan();
});

test('a failed render is an error, not a broken file', function (): void {
    Process::fake(fn () => Process::result(errorOutput: 'boom', exitCode: 1));
    $post = Post::factory()->create();

    $this->withoutExceptionHandling();

    expect(fn () => $this->get(route('posts.image', ['publicId' => $post->public_id])))
        ->toThrow(RuntimeException::class, 'boom')
        ->and(File::glob(storage_path('app/og/posts/*.png')))->toBeEmpty();
});

test('the post page links its share image, versioned by the last edit', function (): void {
    $post = Post::factory()->create();

    $this->get($post->url())->assertInertia(fn (Assert $page): Assert => $page->where(
        'post.image',
        route('posts.image', ['publicId' => $post->public_id, 'v' => resolve(PostImage::class)->version($post)]),
    ));
});

test('the renderer draws a real 1200x630 PNG', function (): void {
    // The real thing, once: catches a broken script or a missing font package.
    Process::preventStrayProcesses(false);
    $post = Post::factory()->create(['title' => 'Çağrı, şimdi ılık: İstanbul’da Ğ', 'description' => 'Türkçe harfler.']);

    $response = $this->get(route('posts.image', ['publicId' => $post->public_id]))->assertOk();
    [$width, $height, $type] = getimagesize($response->getFile()->getPathname());

    expect([$width, $height, $type])->toBe([1200, 630, IMAGETYPE_PNG]);
})->skip(fn (): bool => Process::run(['node', '--version'])->failed(), 'Node.js is not installed.');

test('share images set no cookies, so Cloudflare and other caches keep them', function (): void {
    fakeRenderer();
    $post = Post::factory()->create();

    $response = $this->get(route('posts.image', ['publicId' => $post->public_id]))->assertOk();

    expect($response->headers->getCookies())->toBeEmpty();
});

test('a missing share image still gets the error page without a session', function (): void {
    $response = $this->get(route('posts.image', ['publicId' => 'MISSING1']))->assertNotFound();

    expect($response->headers->getCookies())->toBeEmpty();
});
