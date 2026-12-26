<?php

declare(strict_types=1);

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Translation\PotentiallyTranslatedString;

/**
 * An address that mail can reach. Laravel's `email` also takes "ayşe@gmail.com" and "name@gmail";
 * this goes beside it and asks for ASCII before the @ and a dot in the domain, which may
 * have letters of any language. Keep in step with resources/js/lib/email.ts.
 */
final class ReachableEmail implements ValidationRule
{
    private const string SHAPE = '/^[\x21-\x3f\x41-\x7e]+@[^\s@]+\.(?!\d+$)[\p{L}\p{M}\p{N}-]{2,}$/uD';

    /**
     * @param  Closure(string, ?string=): PotentiallyTranslatedString  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || preg_match(self::SHAPE, $value) !== 1) {
            $fail('validation.email')->translate();
        }
    }
}
