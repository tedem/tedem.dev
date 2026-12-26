<?php

declare(strict_types=1);

use App\Support\CookieConsent;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

test('pages share the app URL for canonical links', function (): void {
    config(['app.url' => 'https://tedem.dev']);

    $this->get(route('about'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('appUrl', 'https://tedem.dev'));
});

/** Asks for an address as it is: get() would drop the slashes at its ends first. */
function visitExactly(string $address): TestResponse
{
    return TestResponse::fromBaseResponse(resolve(Kernel::class)->handle(Request::create(config('app.url').$address)));
}

test('a page has one address', function (string $address, string $plain): void {
    $response = visitExactly($address);

    $response->assertStatus(301)->assertRedirect(url($plain));
    expect($response->headers->getCookies())->toBeEmpty();
})->with([
    'a slash at the end' => ['/about/', '/about'],
    'with a query' => ['/en/posts/?page=2&q=a%20b', '/en/posts?page=2&q=a%20b'],
    'the home page in English' => ['/en/', '/en'],
]);

test('the home page and unknown addresses are left alone', function (): void {
    visitExactly('/')->assertOk();
    visitExactly('/nope/')->assertNotFound();
    visitExactly('//evil.example/')->assertNotFound();
});

test("the color of the browser's bars follows the theme", function (): void {
    $this->get('/')->assertSee('content="#f5f5f7" media="(prefers-color-scheme: light)"', false)
        ->assertSee('content="#060606" media="(prefers-color-scheme: dark)"', false);

    $consent = [CookieConsent::COOKIE => json_encode(['v' => CookieConsent::VERSION, 'preferences' => true])];
    $this->withUnencryptedCookies([...$consent, 'appearance' => 'dark'])->get('/')
        ->assertSee('<meta name="theme-color" content="#060606">', false)
        ->assertDontSee('#f5f5f7', false);
});
