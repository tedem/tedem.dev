<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Support\CookieConsent;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;
use Symfony\Component\HttpFoundation\Response;

final class HandleAppearance
{
    /** Keep in step with Appearance in resources/js/hooks/use-appearance.tsx. */
    private const array APPEARANCES = ['light', 'dark', 'system'];

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Remembered only while the consent to preferences is (use-appearance.tsx).
        $allowed = CookieConsent::fromRequest($request)['preferences'] ?? false;
        $appearance = $allowed ? $request->cookie('appearance') : null;

        // A cookie can hold anything, a list too (`appearance[a]=1`), which no view can print.
        View::share('appearance', in_array($appearance, self::APPEARANCES, true) ? $appearance : 'system');

        return $next($request);
    }
}
