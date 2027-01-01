<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;
use Symfony\Component\HttpFoundation\Response;

final class HandleAppearance
{
    /** What the cookie can say (resources/js/hooks/use-appearance.tsx); without one it's the system's theme. */
    private const array APPEARANCES = ['light', 'dark'];

    /**
     * Gives the page template the visitor's theme. The error page needs it too, also for an
     * unknown URL, which no route middleware runs for (App\Exceptions\RenderErrorPage).
     */
    public static function share(Request $request): void
    {
        $appearance = $request->cookie('appearance');

        // A cookie can hold anything, a list too (`appearance[a]=1`), which no view can print.
        View::share('appearance', in_array($appearance, self::APPEARANCES, true) ? $appearance : 'system');
    }

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        self::share($request);

        return $next($request);
    }
}
