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

test('cookie consent is null until the visitor chooses', function (): void {
    $this->get(route('home'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('cookieConsent', null));
});

test('cookie consent is read from its unencrypted cookie', function (): void {
    $this->withUnencryptedCookie('cookie_consent', json_encode(['v' => 1, 'preferences' => true]))
        ->get(route('home'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('cookieConsent', ['preferences' => true]));
});

test('cookie consent from another version or malformed is ignored', function (string $value): void {
    $this->withUnencryptedCookie('cookie_consent', $value)
        ->get(route('home'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('cookieConsent', null));
})->with([
    'old version' => json_encode(['v' => 0, 'preferences' => true]),
    'not JSON' => '{nope',
    'not an object' => '"yes"',
]);

test('a missing category counts as declined', function (): void {
    $this->withUnencryptedCookie('cookie_consent', json_encode(['v' => 1]))
        ->get(route('home'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('cookieConsent', ['preferences' => false]));
});

test('an appearance cookie the site never set falls back to the system', function (string|array $cookie): void {
    $this->call('GET', route('home'), cookies: ['appearance' => $cookie, 'cookie_consent' => '{"v":1,"preferences":true}'])
        ->assertOk()
        ->assertViewHas('appearance', 'system');
})->with(['a list' => [['a' => '1']], 'an unknown one' => 'pink']);

test('the theme is remembered only while the consent to preferences is', function (?string $consent, string $expected): void {
    $this->call('GET', route('home'), cookies: array_filter(['appearance' => 'dark', 'cookie_consent' => $consent]))
        ->assertViewHas('appearance', $expected);
})->with([
    'allowed' => ['{"v":1,"preferences":true}', 'dark'],
    'refused' => ['{"v":1,"preferences":false}', 'system'],
    'run out' => [null, 'system'],
]);
