<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Sends /about/ to /about for good. The router takes both for the same page, and each would
 * call its own address the page's real one, so search engines would have it twice.
 */
final class RedirectToPlainPath
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $plain = '/'.mb_trim($request->getPathInfo(), '/');

        if ($request->getPathInfo() === $plain || ! $request->isMethodSafe()) {
            return $next($request);
        }

        $query = $request->server->getString('QUERY_STRING');

        return redirect()->to(url($plain).($query === '' ? '' : "?{$query}"), 301);
    }
}
