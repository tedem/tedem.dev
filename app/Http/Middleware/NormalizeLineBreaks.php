<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Illuminate\Foundation\Http\Middleware\TransformsRequest;
use Override;

/**
 * A form that the browser sends itself has its line breaks as "\r\n", two characters where the
 * field counted one. A text within its limit would then be refused for its length.
 */
final class NormalizeLineBreaks extends TransformsRequest
{
    #[Override]
    protected function transform($key, $value): mixed
    {
        return is_string($value) ? str_replace("\r\n", "\n", $value) : $value;
    }
}
