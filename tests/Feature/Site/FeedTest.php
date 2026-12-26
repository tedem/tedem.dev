<?php

declare(strict_types=1);

use App\Models\Post;
use Illuminate\Support\Facades\Date;

/** The feed as XML, with the Atom namespace registered as "a". */
function feed(string $route): SimpleXMLElement
{
    $xml = simplexml_load_string(test()->get(route($route))->assertOk()->getContent());
    $xml->registerXPathNamespace('a', 'http://www.w3.org/2005/Atom');

    return $xml;
}

/** A time in the app's time zone, as Atom writes it. */
function atom(string $time): string
{
    return Date::parse($time)->toAtomString();
}

test('the feed is an Atom document', function (): void {
    $this->get(route('feed'))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/atom+xml; charset=UTF-8');

    $xml = feed('feed');

    expect($xml->getName())->toBe('feed')
        ->and((string) $xml->attributes('xml', true)['lang'])->toBe('tr')
        ->and((string) $xml->xpath('a:link[@rel="self"]')[0]['href'])->toBe(route('feed'))
        ->and((string) $xml->xpath('a:link[@rel="alternate"]')[0]['href'])->toBe(route('posts'))
        ->and((string) $xml->author->name)->toBe(config('app.owner'));
});

test('each language has a feed of its own name', function (): void {
    expect((string) feed('feed')->title)->toBe('Yazılar - '.config('app.name'))
        ->and((string) feed('en.feed')->title)->toBe('Posts - '.config('app.name'));
});

test('each language lists only its own published posts, newest first', function (): void {
    $older = Post::factory()->create(['published_at' => now()->subDays(3)]);
    $newer = Post::factory()->create(['published_at' => now()->subDay()]);
    $english = Post::factory()->english()->create();
    Post::factory()->draft()->create();
    Post::factory()->scheduled()->create();

    $titles = fn (string $route): array => array_map(
        fn (SimpleXMLElement $entry): string => (string) $entry->title,
        feed($route)->xpath('a:entry'),
    );

    expect($titles('feed'))->toBe([$newer->title, $older->title])
        ->and($titles('en.feed'))->toBe([$english->title])
        ->and((string) feed('en.feed')->attributes('xml', true)['lang'])->toBe('en');
});

test('an entry carries the post in full', function (): void {
    $post = Post::factory()->create([
        'published_at' => '2026-11-20 09:00:00',
        'created_at' => '2026-11-18 09:00:00',
        'body' => "## Setup\n\nInstall <it> & go.",
    ]);

    $entry = feed('feed')->xpath('a:entry')[0];

    expect((string) $entry->id)->toBe("tag:localhost,2026-11-18:posts/{$post->public_id}")
        ->and((string) $entry->link['href'])->toBe($post->url())
        ->and((string) $entry->summary)->toBe($post->description)
        ->and((string) $entry->published)->toBe(atom('2026-11-20 09:00:00'))
        ->and((string) $entry->content['type'])->toBe('html')
        ->and((string) $entry->content)->toBe("<h2 id=\"setup\">Setup</h2>\n<p>Install <it> &amp; go.</p>\n");
});

test('an entry stays the same one when the post gets another date', function (): void {
    $post = Post::factory()->create(['published_at' => now()->subDays(9)]);
    $id = (string) feed('feed')->xpath('a:entry')[0]->id;

    $post->update(['published_at' => now()->subDay()]);

    expect((string) feed('feed')->xpath('a:entry')[0]->id)->toBe($id);
});

test('a control character in a post leaves the feed readable', function (): void {
    Post::factory()->create(['title' => "One\x08 two", 'body' => "A\x0B line 😀"]);

    $entry = feed('feed')->xpath('a:entry')[0];

    expect((string) $entry->title)->toBe('One two')
        ->and((string) $entry->content)->toContain('A line 😀');
});

test('a reader that has the feed already gets no second copy until it changes', function (): void {
    $post = Post::factory()->create();
    $etag = (string) $this->get(route('feed'))->assertOk()->headers->get('ETag');

    $this->get(route('feed'), ['If-None-Match' => $etag])->assertStatus(304);
    // nginx marks the tag as weak when it compresses the feed.
    $this->get(route('feed'), ['If-None-Match' => "W/{$etag}"])->assertStatus(304);

    $post->update(['title' => 'Another title']);

    $this->get(route('feed'), ['If-None-Match' => $etag])->assertOk();
});

test('an entry is updated only by changes after it went out', function (string $updated, string $shown): void {
    $post = Post::factory()->create(['published_at' => '2026-11-20 09:00:00']);
    Post::query()->whereKey($post->id)->toBase()->update(['updated_at' => $updated]);

    $xml = feed('feed');

    expect((string) $xml->xpath('a:entry')[0]->updated)->toBe(atom($shown))
        ->and((string) $xml->updated)->toBe(atom($shown));
})->with([
    'written as a draft the day before' => ['2026-11-19 18:00:00', '2026-11-20 09:00:00'],
    'edited later' => ['2026-11-21 10:00:00', '2026-11-21 10:00:00'],
]);

test('the feed keeps the latest 20 posts', function (): void {
    Post::factory()->count(21)->create();

    expect(feed('feed')->xpath('a:entry'))->toHaveCount(20);
});

test('the feed sets no cookies', function (): void {
    expect($this->get(route('feed'))->assertOk()->headers->getCookies())->toBeEmpty();
});

test('a feed without posts stays the same for the day', function (): void {
    $this->travelTo('2026-11-20 09:00:00');
    $etag = (string) $this->get(route('feed'))->assertOk()->headers->get('ETag');

    $this->travel(1)->minutes();

    $this->get(route('feed'), ['If-None-Match' => $etag])->assertStatus(304);
});
