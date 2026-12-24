<?php

declare(strict_types=1);

use App\Enums\WelcomePlatform;
use App\Models\CurrentWork;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * tedem.dev/x and the rest: the page a platform's bio links to (Site\WelcomeController).
 */

beforeEach(function (): void {
    config(['services.github.token' => null, 'contact.whatsapp' => null]);
    Http::fake(['https://github.com/*' => Http::response(''), 'api.github.com/users/*' => Http::response([[
        'name' => 'tedem.dev',
        'description' => 'My site',
        'html_url' => 'https://github.com/tedem/tedem.dev',
        'homepage' => '',
        'language' => 'TypeScript',
        'stargazers_count' => 0,
        'pushed_at' => '2026-12-12T10:00:00Z',
        'fork' => false,
        'archived' => false,
        'private' => false,
    ]])]);
});

test('every platform has a welcome page in both languages', function (string $platform): void {
    foreach (["/{$platform}", "/en/{$platform}"] as $url) {
        $this->get($url)
            ->assertOk()
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('site/welcome')
                ->where('platform', $platform)
                ->where('now', null)
                ->has('latestPosts')
                ->has('repositories')
                ->where('whatsapp', false));
    }
})->with(WelcomePlatform::values());

test('the language switcher leads to the same platform', function (): void {
    $this->get('/threads')->assertInertia(fn (Assert $page): Assert => $page
        ->where('alternates', ['tr' => route('welcome', ['platform' => 'threads']), 'en' => route('en.welcome', ['platform' => 'threads'])]));
});

test('only the GitHub page asks for the contribution calendar', function (): void {
    config(['services.github.token' => 'test-token']);
    Http::fake([
        'api.github.com/graphql' => Http::response(['data' => ['user' => ['contributionsCollection' => ['contributionCalendar' => [
            'totalContributions' => 1,
            'weeks' => [['contributionDays' => [['date' => '2026-12-13', 'contributionCount' => 1, 'contributionLevel' => 'FIRST_QUARTILE']]]],
        ]]]]]),
    ]);

    $this->get('/x')->assertInertia(fn (Assert $page): Assert => $page->where('contributions', null));
    $this->get('/github')->assertInertia(fn (Assert $page): Assert => $page->where('contributions.total', 1));
});

test("an address that is no platform isn't a welcome page", function (): void {
    $this->get('/facebook')->assertNotFound();
    $this->get('/en/facebook')->assertNotFound();
});

test("\"Now\" is what the admin wrote, in the page's language", function (): void {
    $this->travelTo('2026-12-13 10:00:00');

    CurrentWork::query()->create([
        'title' => 'talep.app',
        'description_tr' => 'Talep yönetimi',
        'description_en' => 'Request management',
        'url' => 'https://talep.app',
    ]);

    $this->get('/x')->assertInertia(fn (Assert $page): Assert => $page
        ->where('now.title', 'talep.app')
        ->where('now.description', 'Talep yönetimi')
        ->where('now.url', 'https://talep.app')
        ->where('now.updatedAt', '2026-12-13'));

    $this->get('/en/x')->assertInertia(fn (Assert $page): Assert => $page
        ->where('now.description', 'Request management'));
});

test('one description stands in for the other', function (): void {
    CurrentWork::query()->create(['title' => 'Settiny', 'description_tr' => 'Ayarlar']);

    $this->get('/en/github')->assertInertia(fn (Assert $page): Assert => $page
        ->where('now.description', 'Ayarlar')
        ->where('now.url', null));
});
