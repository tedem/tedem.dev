<?php

declare(strict_types=1);

use App\Models\Post;

test('the sitemap lists the public pages', function (): void {
    $response = $this->get(route('sitemap'));

    $response->assertOk()->assertHeader('Content-Type', 'application/xml; charset=UTF-8');

    $xml = simplexml_load_string($response->getContent());
    $locations = array_map(
        fn (SimpleXMLElement $url): string => (string) $url->loc,
        iterator_to_array($xml->url, false),
    );

    expect($locations)->toBe([
        route('home'), route('about'), route('projects'), route('projects.settiny'), route('projects.alpine'), route('posts'), route('workshop'), route('ask'), route('contact'), route('terms'), route('privacy'),
        route('en.home'), route('en.about'), route('en.projects'), route('en.projects.settiny'), route('en.projects.alpine'), route('en.posts'), route('en.workshop'), route('en.ask'), route('en.contact'), route('en.terms'), route('en.privacy'),
        url('showcase/alpine/mybb').'/', url('showcase/alpine/mybb/tr.html'), url('showcase/alpine/flarum').'/', url('showcase/alpine/flarum/tr.html'),
    ]);
});

test('the sitemap leaves out private pages', function (): void {
    $this->get(route('sitemap'))
        ->assertDontSee(route('login'))
        ->assertDontSee(route('admin.dashboard'));
});

test('each page lists its translations, with Turkish as x-default', function (): void {
    $xml = simplexml_load_string($this->get(route('sitemap'))->getContent());
    $xml->registerXPathNamespace('s', 'http://www.sitemaps.org/schemas/sitemap/0.9');
    $xml->registerXPathNamespace('xhtml', 'http://www.w3.org/1999/xhtml');

    foreach ([route('about'), route('en.about')] as $location) {
        $links = $xml->xpath("//s:url[s:loc='{$location}']/xhtml:link");
        $alternates = [];

        foreach ($links as $link) {
            $alternates[(string) $link['hreflang']] = (string) $link['href'];
        }

        expect($alternates)->toBe(['tr' => route('about'), 'en' => route('en.about'), 'x-default' => route('about')]);
    }
});

test('each showcase page is there and calls the address in the sitemap its own', function (): void {
    $xml = simplexml_load_string((string) $this->get(route('sitemap'))->getContent());
    $showcases = [];

    foreach ($xml->url as $url) {
        if (str_contains((string) $url->loc, '/showcase/')) {
            $showcases[] = mb_substr((string) $url->loc, mb_strlen(url('/')) + 1);
        }
    }

    expect($showcases)->toHaveCount(4);

    foreach ($showcases as $address) {
        $path = public_path($address);
        $html = (string) file_get_contents(is_dir($path) ? "{$path}index.html" : $path);
        preg_match('~property="og:image" content="https://tedem\.dev/([^"]+)"~', $html, $image);

        expect($html)->toContain('<link rel="canonical" href="https://tedem.dev/'.$address.'">')
            ->and(public_path($image[1]))->toBeFile();
    }
});

test('posts list no translations', function (): void {
    $post = Post::factory()->create();

    $this->get(route('sitemap'))->assertSee('<url><loc>'.$post->url().'</loc><lastmod>', false)
        ->assertDontSee('href="'.$post->url().'"', false);
});

test('the sitemap sets no cookies', function (): void {
    expect($this->get(route('sitemap'))->assertOk()->headers->getCookies())->toBeEmpty();
});
