<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Support\PendingSignIn;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * A new password also ends a sign-in that still waits for its two-factor code (PendingSignIn).
 * Runs on Fortify's routes (config/fortify.php `middleware`).
 */
final class EndOutdatedChallenge
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        PendingSignIn::endIfOutdated($request->session());

        return $next($request);
    }
}
