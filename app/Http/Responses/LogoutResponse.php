<?php

declare(strict_types=1);

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Laravel\Fortify\Contracts\LogoutResponse as LogoutResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

/**
 * Fortify's own, which also makes the admin pages in the browser's history unreadable
 * (KeepAdminPrivate) and has this device drop what it kept of unsaved posts (lib/shared-sign-out.ts).
 */
final class LogoutResponse implements LogoutResponseContract
{
    public function toResponse($request): Response
    {
        if ($request->wantsJson()) {
            return new JsonResponse('', 204);
        }

        Inertia::clearHistory();
        Inertia::flash('signedOut', true);

        return redirect(Fortify::redirects('logout', '/'));
    }
}
