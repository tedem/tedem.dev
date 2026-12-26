<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/**
 * Keeps a form that was left open in one tab or on one device from undoing what was saved in
 * another. An edit form gets a hash of what it shows and sends it back as `version`; when the
 * record says something else by then, the save is refused with an error on that key, and the
 * form keeps its text. Sent with `overwrite`, it's saved all the same. Check only a save that
 * changes something: The same one sent again, after its answer was lost on the way, is no conflict.
 */
final class EditVersion
{
    /** The version of a record that doesn't exist (yet). */
    public const string NONE = 'none';

    /**
     * @param  list<string>  $attributes  what the form edits
     */
    public static function of(?Model $model, array $attributes): string
    {
        if (! $model instanceof Model) {
            return self::NONE;
        }

        // In the order of the list, whichever order the columns came in.
        $values = array_map($model->getRawOriginal(...), $attributes);

        return hash('xxh128', serialize($values));
    }

    /**
     * @throws ValidationException when the record has changed since the form was opened
     */
    public static function check(Request $request, string $current): void
    {
        if ($request->boolean('overwrite') || $request->input('version') === $current) {
            return;
        }

        throw ValidationException::withMessages([
            'version' => __('Not saved: This was changed in another tab or on another device after you opened it. Your text is still here.'),
        ]);
    }
}
