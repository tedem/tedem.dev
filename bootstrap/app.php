<?php

declare(strict_types=1);

use App\Exceptions\RenderErrorPage;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\ServerHealthController;
use App\Http\Middleware\AddRobotsTag;
use App\Http\Middleware\AddSecurityHeaders;
use App\Http\Middleware\CleanUpDaily;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\KeepAdminPrivate;
use App\Http\Middleware\NormalizeInput;
use App\Http\Middleware\RedirectToPlainPath;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Session\Middleware\AuthenticateSession;
use Illuminate\Support\Facades\Route;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        // Not `health`, whose page isn't the site's own (HealthController).
        then: function (): void {
            Route::get('/up', HealthController::class);
            Route::get('/up/server', ServerHealthController::class);
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // The links in emails take their host from the request: Only the site's own is answered.
        $middleware->trustHosts(at: fn (): array => ['^'.preg_quote((string) parse_url(config('app.url'), PHP_URL_HOST)).'$'], subdomains: false);

        $middleware->preventRequestsDuringMaintenance(except: ['/up', '/up/server']);

        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        // Signed-in users who open a guest page (for example /admin/login) go to the admin dashboard.
        $middleware->redirectUsersTo(fn (): string => route('admin.dashboard'));

        // Every session keeps a hash of the password it began with, and ends once that's another
        // one. So a new password, changed or reset, signs out whoever else is in.
        $middleware->authenticateSessions();

        // A form that holds a long text (the post editor) asks to stay on its page: It gets a 401
        // and says so, instead of being swapped for the login page together with the text.
        $middleware->redirectGuestsTo(fn (Request $request): ?string => $request->hasHeader('X-Stay-On-Page') ? null : route('login'));

        // An outdated session makes its visitor a guest. Only the admin has to send a guest to the
        // login: The site's own pages open again, and a form's page opens where it was sent from.
        AuthenticateSession::redirectUsing(fn (Request $request): ?string => match (true) {
            $request->hasHeader('X-Stay-On-Page') => null,
            $request->is('admin', 'admin/*') => route('login'),
            $request->isMethod('GET') => $request->fullUrl(),
            default => url()->previous(),
        });

        // Global, not web-only, so 404s for unknown URLs get the headers too.
        $middleware->append(AddSecurityHeaders::class);
        $middleware->append(CleanUpDaily::class);

        // First, so that an address that only leads on starts no session.
        $middleware->web(prepend: RedirectToPlainPath::class);
        $middleware->web(append: [
            NormalizeInput::class,
            KeepAdminPrivate::class,
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
            AddRobotsTag::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request): bool => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->respond(new RenderErrorPage);
    })->create();
