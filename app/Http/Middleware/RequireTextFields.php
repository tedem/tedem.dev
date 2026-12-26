<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Refuses a list in place of a text (`email[]=...`) on Fortify's forms, where it would be a
 * server error: Fortify lowercases the address before it checks it, and compares the token of a
 * password reset only for an address with an account, so the error would tell who has one.
 */
final class RequireTextFields
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $request->validate(['email' => ['nullable', 'string'], 'token' => ['nullable', 'string']]);

        return $next($request);
    }
}
