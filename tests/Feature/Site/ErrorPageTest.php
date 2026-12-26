<?php

declare(strict_types=1);

use App\Http\Controllers\HealthController;
use App\Support\CookieConsent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

test('unknown URLs render the error page with a 404', function (): void {
    $this->get('/this-page-does-not-exist')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('site/error')
            ->where('status', 404)
            ->has('appUrl'));
});

test("the error page has the asset version of the other pages, so leaving it isn't a full load", function (): void {
    $version = null;
    $this->get('/')->assertInertia(function (Assert $page) use (&$version): void {
        $version = $page->toArray()['version'];
    });

    expect($version)->not->toBeEmpty();

    $this->get('/this-page-does-not-exist')
        ->assertInertia(fn (Assert $page): Assert => $page->where('status', 404)->etc())
        ->assertInertia(function (Assert $page) use (&$version): void {
            expect($page->toArray()['version'])->toBe($version);
        });
});

test('forbidden pages render the error page with a 403', function (): void {
    Route::get('/_test/forbidden', fn () => abort(403));

    $this->get('/_test/forbidden')
        ->assertForbidden()
        ->assertInertia(fn (Assert $page): Assert => $page->component('site/error')->where('status', 403));
});

test('other client errors render the error page too', function (string $url, int $status, string $locale): void {
    $this->get($url)
        ->assertStatus($status)
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('site/error')
            ->where('status', $status)
            ->where('locale', $locale));
})->with([
    "an address that isn't valid text" => ['/posts/%ff%fe', 400, 'tr'],
    'an address only a form is sent to' => ['/contact/whatsapp', 405, 'tr'],
    'the same in English' => ['/en/contact/whatsapp', 405, 'en'],
]);

test('the error page keeps the headers that programs go by', function (): void {
    Route::get('/_test/busy', fn () => abort(429, headers: ['Retry-After' => '30']));

    $this->get('/contact/whatsapp')->assertHeader('Allow', 'POST');
    $this->get('/_test/busy')->assertTooManyRequests()->assertHeader('Retry-After', '30');
});

test('the error page has the saved theme, for an unknown URL too', function (): void {
    $cookies = ['appearance' => 'dark', CookieConsent::COOKIE => '{"v":1,"preferences":true}'];

    $this->withUnencryptedCookies($cookies)->get('/this-page-does-not-exist')->assertNotFound()->assertSee('class="dark"', false);
});

test('server errors render the error page when debug is off', function (): void {
    config(['app.debug' => false]);
    Route::get('/_test/broken', fn (): never => throw new RuntimeException('Boom'));

    $this->get('/_test/broken')
        ->assertInternalServerError()
        ->assertInertia(fn (Assert $page): Assert => $page->component('site/error')->where('status', 500));
});

test('server errors keep the debug screen when debug is on', function (): void {
    config(['app.debug' => true]);
    Route::get('/_test/broken', fn (): never => throw new RuntimeException('Boom'));

    $this->get('/_test/broken')
        ->assertInternalServerError()
        // Laravel's debug screen shows the exception message; the site's error page never does.
        ->assertSee('Boom');
});

test('JSON requests keep a JSON error body', function (): void {
    $this->getJson('/this-page-does-not-exist')
        ->assertNotFound()
        ->assertJsonStructure(['message']);
});

test('an unknown URL gets the error page in the language of its path', function (string $url, string $locale): void {
    $this->get($url)
        ->assertNotFound()
        ->assertSee("<html lang=\"{$locale}\"", false)
        ->assertInertia(fn (Assert $page): Assert => $page->component('site/error')->where('locale', $locale));
})->with([
    'Turkish' => ['/olmayan-sayfa', 'tr'],
    'English' => ['/en/missing-page', 'en'],
    'admin area' => ['/admin/missing-page', 'en'],
]);

test('a missing post keeps the language of its route', function (): void {
    $this->get('/en/posts/any/zzzzzz')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page): Assert => $page->where('locale', 'en'));

    $this->get('/posts/any/zzzzzz')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page): Assert => $page->where('locale', 'tr'));
});

/** Points the site to a database that isn't there, as in an outage. */
function withoutDatabase(Closure $test): void
{
    $default = DB::getDefaultConnection();
    config([
        'app.debug' => false,
        'database.connections.gone' => ['driver' => 'sqlite', 'database' => '/nowhere/database.sqlite', 'prefix' => ''],
        'database.default' => 'gone',
        'session.driver' => 'database',
    ]);

    try {
        $test();
    } finally {
        // The test's own transaction is rolled back on the connection it began on.
        config(['database.default' => $default]);
    }
}

test('without a database, a page that needs none says so, and the log gets one error', function (string $url): void {
    Exceptions::fake();

    withoutDatabase(fn () => $this->get($url)
        ->assertInternalServerError()
        ->assertSee('Bir şeyler ters gitti.')
        ->assertSee('Something went wrong.')
        ->assertDontSee('SQLSTATE'));

    Exceptions::assertReportedCount(1);
})->with(['/', '/posts', '/en/missing-page']);

test('the uptime check fails without a database', function (): void {
    // A closure here broke once the routes were cached, as they are on the server.
    expect(Route::getRoutes()->match(Request::create('/up'))->getActionName())->toBe(HealthController::class);

    $this->get('/up')->assertOk()->assertSeeText('OK')->assertDontSee('<script', false);

    withoutDatabase(fn () => $this->get('/up')->assertInternalServerError());
});
