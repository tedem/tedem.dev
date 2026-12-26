<?php

declare(strict_types=1);

namespace App\Http\Responses;

use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Contracts\FailedPasswordResetResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * A refused password reset always blames the link: "No user with this address" would tell who
 * has an account.
 */
final class FailedPasswordReset implements FailedPasswordResetResponse
{
    /**
     * @throws ValidationException
     */
    public function toResponse($request): Response
    {
        $error = ['email' => __(Password::INVALID_TOKEN)];

        if ($request->wantsJson()) {
            throw ValidationException::withMessages($error);
        }

        return back()->withInput($request->only('email'))->withErrors($error);
    }
}
