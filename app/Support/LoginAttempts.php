<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;
use Laravel\Fortify\LoginRateLimiter;
use Override;

/**
 * Fortify counts failed sign-ins under the address as it was typed. The cache's keys end at 255
 * characters, so a long one would be a server error: A hash always fits.
 */
final class LoginAttempts extends LoginRateLimiter
{
    #[Override]
    protected function throttleKey(Request $request): string
    {
        return hash('xxh128', parent::throttleKey($request));
    }
}
