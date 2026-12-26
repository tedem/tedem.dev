<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Illuminate\Foundation\Http\Middleware\TransformsRequest;
use Override;

/**
 * Puts texts into a form the rest of the app can count on:
 *
 * - A form that the browser sends itself has its line breaks as "\r\n", two characters where
 *   the field counted one. A text within its limit would then be refused for its length.
 * - PostgreSQL refuses null characters and broken UTF-8. No browser sends them, but anyone can,
 *   and each would be a server error.
 */
final class NormalizeInput extends TransformsRequest
{
    #[Override]
    protected function transform($key, $value): mixed
    {
        return is_string($value)
            ? str_replace(["\0", "\r\n"], ['', "\n"], mb_scrub($value, 'UTF-8'))
            : $value;
    }
}
