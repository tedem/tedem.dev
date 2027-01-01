<?php

declare(strict_types=1);

use App\Models\Post;
use App\Models\User;
use App\Support\PostReads;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * Read counts (App\Support\PostReads): each reader once a day, no bots, no admins, and
 * nothing kept that says who read what.
 */

const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

function readPost(Post $post, string $agent = BROWSER, string $ip = '203.0.113.10'): Illuminate\Testing\TestResponse
{
    return test()->withServerVariables(['REMOTE_ADDR' => $ip])
        ->withHeader('User-Agent', $agent)
        ->post(route('posts.reads.store', ['publicId' => $post->public_id]));
}

test('a read is counted once a day per reader', function (): void {
    $post = Post::factory()->create();

    readPost($post)->assertNoContent();
    readPost($post)->assertNoContent();

    expect($post->refresh()->reads)->toBe(1);

    $this->travel(1)->day();
    readPost($post);

    expect($post->refresh()->reads)->toBe(2);
});

test('different readers each count', function (): void {
    $post = Post::factory()->create();

    readPost($post, ip: '203.0.113.10');
    readPost($post, ip: '203.0.113.11');
    readPost($post, agent: BROWSER.' Edg/130.0', ip: '203.0.113.10');

    expect($post->refresh()->reads)->toBe(3);
});

test('another browser name each time is no crowd', function (): void {
    $post = Post::factory()->create();

    foreach (range(1, 25) as $number) {
        readPost($post, agent: BROWSER." Edg/{$number}")->assertNoContent();
    }

    expect($post->refresh()->reads)->toBe(20);

    readPost($post, ip: '203.0.113.11');
    expect($post->refresh()->reads)->toBe(21);
});

test("reading one post doesn't use up the reader's read of another", function (): void {
    [$first, $second] = Post::factory()->count(2)->create();

    readPost($first);
    readPost($second);

    expect($first->refresh()->reads)->toBe(1)
        ->and($second->refresh()->reads)->toBe(1);
});

test("bots and requests without a browser aren't counted", function (string $agent): void {
    $post = Post::factory()->create();

    readPost($post, $agent)->assertNoContent();

    expect($post->refresh()->reads)->toBe(0);
})->with([
    'search engine' => ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'],
    'link preview' => ['Twitterbot/1.0'],
    'Facebook' => ['facebookexternalhit/1.1'],
    'headless browser' => ['Mozilla/5.0 HeadlessChrome/130.0'],
    'script' => ['curl/8.7.1'],
    'none' => [''],
]);

test("admins reading their own posts aren't counted", function (): void {
    $post = Post::factory()->create();

    $this->actingAs(User::factory()->admin()->create());
    readPost($post)->assertNoContent();

    expect($post->refresh()->reads)->toBe(0);
});

test("drafts and scheduled posts can't be read", function (): void {
    readPost(Post::factory()->draft()->create())->assertNotFound();
    readPost(Post::factory()->scheduled()->create())->assertNotFound();

    expect(DB::table('post_reads')->count())->toBe(0);
});

test("counting a read doesn't change the post's version", function (): void {
    $post = Post::factory()->create(['updated_at' => now()->subDay()]);
    $updated = $post->updated_at->getTimestamp();

    readPost($post);

    expect($post->refresh()->updated_at->getTimestamp())->toBe($updated);
});

test('no IP address or browser is stored, only a hash', function (): void {
    $post = Post::factory()->create();

    readPost($post);

    $visitor = DB::table('post_reads')->value('visitor');

    expect($visitor)->toMatch('/^[0-9a-f]{64}$/')
        ->not->toContain('203.0.113.10')
        ->and(collect((array) DB::table('post_reads')->first())->keys()->all())
        ->toBe(['id', 'post_id', 'visitor', 'created_at']);
});

test("the hashes don't tell that one reader read two posts", function (): void {
    [$first, $second] = Post::factory()->count(2)->create();

    readPost($first);
    readPost($second);

    expect(DB::table('post_reads')->distinct()->count('visitor'))->toBe(2);
});

test('the same reader gets an unrelated hash the next day', function (): void {
    $post = Post::factory()->create();

    readPost($post);
    $this->travel(1)->day();
    readPost($post);

    $hashes = DB::table('post_reads')->orderBy('id')->pluck('visitor');

    expect($hashes)->toHaveCount(2)
        ->and($hashes[0])->not->toBe($hashes[1]);
});

test("yesterday's secret is gone after the first read of a new day", function (): void {
    $post = Post::factory()->create();

    readPost($post);
    $yesterday = Cache::get('post-reads.secret');
    $this->travelTo(today()->addDay()->addMinute());

    expect($yesterday)->toBeString()
        ->and(Cache::get('post-reads.secret'))->toBeNull();

    readPost($post);

    expect(Cache::get('post-reads.secret'))->toBeString()->not->toBe($yesterday);
});

test('old hashes are deleted', function (): void {
    $post = Post::factory()->create();
    DB::table('post_reads')->insert(['post_id' => $post->id, 'visitor' => str_repeat('a', 64), 'created_at' => now()->subDays(3)]);

    readPost($post);
    resolve(PostReads::class)->prune();

    expect(DB::table('post_reads')->pluck('visitor')->all())->not->toContain(str_repeat('a', 64))
        ->and(DB::table('post_reads')->count())->toBe(1);
});

test('reads are limited per IP', function (): void {
    $post = Post::factory()->create();

    foreach (range(1, 30) as $attempt) {
        readPost($post)->assertNoContent();
    }

    readPost($post)->assertTooManyRequests();
});

test('the public pages are sent no read counts', function (): void {
    $older = Post::factory()->create(['published_at' => now()->subDays(2)]);
    $post = Post::factory()->create(['published_at' => now()->subDay()]);
    DB::table('posts')->update(['reads' => 128]);

    $this->get($post->url())->assertInertia(fn (Assert $page): Assert => $page
        ->where('older.slug', $older->slug)
        ->missing('older.reads')
        ->missing('post.reads'));
    $this->get(route('posts'))->assertInertia(fn (Assert $page): Assert => $page->has('posts', 2)->missing('posts.0.reads'));
    $this->get(route('home'))->assertInertia(fn (Assert $page): Assert => $page->has('latestPosts', 2)->missing('latestPosts.0.reads'));
});

test("reads don't use up the presses of the WhatsApp button", function (): void {
    $post = Post::factory()->create();

    foreach (range(1, 11) as $ignored) {
        readPost($post)->assertNoContent();
    }

    expect($this->postJson(route('contact.whatsapp'))->status())->not->toBe(429);
});
