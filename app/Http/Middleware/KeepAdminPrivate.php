<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Keeps admin pages, with readers' email addresses on them, out of the browser's Back button
 * after signing out. Inertia keeps every page's data in the browser's history: Here it's
 * encrypted, and signing out or landing on the login throws the key away
 * (`Inertia::clearHistory()`), in every open tab (lib/shared-sign-out.ts). `no-store` does the
 * same for whole pages the browser keeps.
 */
final class KeepAdminPrivate
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->is('admin', 'admin/*')) {
            return $next($request);
        }

        Inertia::encryptHistory();

        $response = $next($request);
        $response->headers->set('Cache-Control', 'no-store, private');

        return $response;
    }
}
