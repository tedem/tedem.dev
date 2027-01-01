<?php

declare(strict_types=1);

namespace App\Exceptions;

use App\Enums\Locale;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use PDOException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * Renders error responses with the site's own error page instead of Laravel's plain one: every
 * 4xx but 401 and 422, whose forms and sign-ins answer for themselves, and 500 and 503. A
 * sign-in or settings form sent too often stays and says how long to wait. With APP_DEBUG on,
 * server errors keep Laravel's debug screen so the stack trace stays visible; JSON requests
 * always keep their JSON body.
 *
 * The error page needs the database too (the signed-in user, the statuses). When that is what's
 * broken, a page that needs nothing stands in: An exception from here would start the whole
 * thing again in every middleware around the request, and end in a blank page.
 */
final class RenderErrorPage
{
    /** The client errors that aren't for a page: signed out, and a form with mistakes. */
    private const array NOT_PAGES = [401, 422];

    private const array SERVER_ERRORS = [500, 503];

    /** The admin's forms with a limit, each with fields that are always there to show a message. */
    private const array LIMITED_FORMS = [
        'login.store' => ['email'],
        'two-factor.login.store' => ['code', 'recovery_code'],
        'password.email' => ['email'],
        'password.update' => ['email'],
        'password.confirm.store' => ['password'],
        'verification.send' => ['verification'],
        'admin.profile.update' => ['email'],
        'admin.profile.destroy' => ['password'],
        'admin.user-password.update' => ['current_password'],
    ];

    public function __invoke(Response $response, Throwable $exception, Request $request): Response
    {
        $status = $response->getStatusCode();

        if ($request->expectsJson() || ! $this->handles($status)) {
            return $response;
        }

        if ($status === Response::HTTP_TOO_MANY_REQUESTS && $request->inertia() && ($form = $this->backToForm($response, $request)) instanceof Response) {
            return $form;
        }

        try {
            return $this->page($response, $request);
        } catch (Throwable $throwable) {
            if (config('app.debug')) {
                throw $throwable;
            }

            // Once is enough: The database being down is in the log already when that led here.
            if (! $throwable instanceof PDOException || ! $exception instanceof PDOException) {
                report($throwable);
            }

            return response()->view('unavailable', status: max($status, 500));
        }
    }

    /** Back to a form that was sent too often, with the time left beside its field. */
    private function backToForm(Response $response, Request $request): ?Response
    {
        $fields = self::LIMITED_FORMS[(string) $request->route()?->getName()] ?? null;

        if ($fields === null) {
            return null;
        }

        $seconds = max(1, (int) $response->headers->get('Retry-After', '60'));

        return back()->withErrors(array_fill_keys(
            $fields,
            'Too many attempts. Please try again in '.$this->wait($seconds).'.',
        ));
    }

    /** In the unit that fits, rounded up: The limits of a day can take hours. */
    private function wait(int $seconds): string
    {
        [$length, $unit] = match (true) {
            $seconds <= 90 => [$seconds, 'second'],
            $seconds <= 90 * 60 => [(int) ceil($seconds / 60), 'minute'],
            default => [(int) ceil($seconds / 3600), 'hour'],
        };

        return $length.' '.Str::plural($unit, $length);
    }

    private function page(Response $response, Request $request): Response
    {
        $status = $response->getStatusCode();

        // An unknown URL, or a request turned away early, fails before the middleware that sets
        // these: The language comes from the path (/en/... is English), the theme from its
        // cookie, and the shared props (site name, app URL, time) that the layout and page need
        // are added here. So is the asset version: Without it, Inertia takes the next page for a
        // new release and loads it from scratch.
        app()->setLocale(Locale::fromPath($request->path())->value);
        HandleAppearance::share($request);

        $inertia = resolve(HandleInertiaRequests::class);
        Inertia::version(fn (): ?string => $inertia->version($request));
        Inertia::share($inertia->share($request));

        $page = Inertia::render('site/error', ['status' => $status])
            ->toResponse($request)
            ->setStatusCode($status);

        // What the plain answer told programs: the methods allowed, and when to try again.
        foreach (['Allow', 'Retry-After'] as $header) {
            if ($response->headers->has($header)) {
                $page->headers->set($header, $response->headers->get($header));
            }
        }

        return $page;
    }

    private function handles(int $status): bool
    {
        if ($status >= 400 && $status < 500) {
            return ! in_array($status, self::NOT_PAGES, true);
        }

        return in_array($status, self::SERVER_ERRORS, true) && ! config('app.debug');
    }
}
