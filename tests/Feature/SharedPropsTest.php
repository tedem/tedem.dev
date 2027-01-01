<?php

declare(strict_types=1);

use Inertia\Testing\AssertableInertia as Assert;

/*
 * Props every page receives (HandleInertiaRequests::share()). Their TypeScript types live in
 * resources/js/types/global.d.ts; keep both in step when one changes.
 */

test('the owner clock is shared as a time zone and a UTC offset in minutes', function (): void {
    config(['app.timezone' => 'Europe/Istanbul']);

    $this->get(route('home'))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('time', fn ($time): bool => array_keys($time->all()) === ['timezone', 'offset']
                && $time['timezone'] === 'Europe/Istanbul'
                && $time['offset'] === 180));
});

test('no page asks for consent to cookies', function (): void {
    // Whoever answered an earlier version's question may still have its cookie.
    $this->withUnencryptedCookie('cookie_consent', '{"v":1,"preferences":false}')
        ->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->missing('cookieConsent'));
});

test('the chosen theme comes with the page', function (string $theme): void {
    $this->withUnencryptedCookie('appearance', $theme)
        ->get(route('home'))
        ->assertViewHas('appearance', $theme);
})->with(['light', 'dark']);

test('the server sets no cookie for the theme, chosen or not', function (array $cookies): void {
    $response = $this->withUnencryptedCookies($cookies)->get(route('home'));

    expect($response->getCookie('appearance', decrypt: false))->toBeNull();
})->with(['not chosen' => [[]], 'chosen' => [['appearance' => 'dark']]]);

test('an appearance cookie the site never set falls back to the system', function (string|array $cookie): void {
    $this->call('GET', route('home'), cookies: ['appearance' => $cookie])
        ->assertOk()
        ->assertViewHas('appearance', 'system');
})->with(['a list' => [['a' => '1']], 'an unknown one' => 'pink', 'one from before, for the default' => 'system']);
