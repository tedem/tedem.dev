<?php

declare(strict_types=1);

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;
use Laravel\Fortify\Contracts\SuccessfulPasswordResetLinkRequestResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * The one answer to a request for a password reset link, whether a link went out, the address
 * has no account, or it got a link a moment ago: Which it was would tell who has an account.
 */
final class PasswordResetLinkAnswer implements FailedPasswordResetLinkRequestResponse, SuccessfulPasswordResetLinkRequestResponse
{
    public const string MESSAGE = 'If this address has an account, a link to reset its password is on its way.';

    public function toResponse($request): Response
    {
        return $request->wantsJson()
            ? new JsonResponse(['message' => __(self::MESSAGE)])
            : back()->with('status', __(self::MESSAGE));
    }
}
