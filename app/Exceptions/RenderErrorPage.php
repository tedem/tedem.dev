<?php

declare(strict_types=1);

namespace App\Exceptions;

use App\Enums\Locale;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Http\Request;
use Inertia\Inertia;
use PDOException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * Renders 403, 404, 500, and 503 responses with the site's own error page instead of
 * Laravel's plain one. With APP_DEBUG on, server errors keep Laravel's debug screen so
 * the stack trace stays visible; JSON requests always keep their JSON body.
 *
 * The error page needs the database too (the signed-in user, the statuses). When that is what's
 * broken, a page that needs nothing stands in: An exception from here would start the whole
 * thing again in every middleware around the request, and end in a blank page.
 */
final class RenderErrorPage
{
    private const array CLIENT_ERRORS = [403, 404];

    private const array SERVER_ERRORS = [500, 503];

    public function __invoke(Response $response, Throwable $exception, Request $request): Response
    {
        $status = $response->getStatusCode();

        if ($request->expectsJson() || ! $this->handles($status)) {
            return $response;
        }

        try {
            return $this->page($status, $request);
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

    private function page(int $status, Request $request): Response
    {
        // An unknown URL fails before the middleware that sets these: The language comes from the
        // path (/en/... is English), the theme from its cookie, and the shared props (site name,
        // app URL, time) that the layout and page need are added here. So is the asset version:
        // Without it, Inertia takes the next page for a new release and loads it from scratch.
        if ($request->route() === null) {
            app()->setLocale(Locale::fromPath($request->path())->value);
            HandleAppearance::share($request);
        }

        $inertia = resolve(HandleInertiaRequests::class);
        Inertia::version(fn (): ?string => $inertia->version($request));
        Inertia::share($inertia->share($request));

        return Inertia::render('site/error', ['status' => $status])
            ->toResponse($request)
            ->setStatusCode($status);
    }

    private function handles(int $status): bool
    {
        if (in_array($status, self::CLIENT_ERRORS, true)) {
            return true;
        }

        return in_array($status, self::SERVER_ERRORS, true) && ! config('app.debug');
    }
}
