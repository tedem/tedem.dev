<?php

declare(strict_types=1);

namespace App\Support;

/**
 * What a form of the site sent, for the page to go on with. Its script sends numbers and true or
 * false as they are, the browser sends everything as text; the page is given the browser's form.
 */
final class FormInput
{
    /**
     * @param  array<array-key, mixed>  $input
     * @return array<string, string>
     */
    public static function texts(array $input): array
    {
        $texts = [];

        foreach ($input as $name => $value) {
            if (is_scalar($value)) {
                $texts[(string) $name] = is_bool($value) ? ($value ? '1' : '0') : (string) $value;
            }
        }

        return $texts;
    }
}
