<?php

declare(strict_types=1);

namespace App\Concerns;

use App\Support\FormInput;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

/**
 * The answer to a form of the public site. Sent by its script, the form thanks its sender
 * itself. When the page opens anew, it's told what to say (use-early-form.ts): The browser sent the
 * form before the scripts had loaded, or a new version went live since the page was opened.
 */
trait ThanksSenders
{
    /**
     * @param  string  $form  the form's name in use-early-form.ts
     * @param  list<string>  $fields  what the thanks mention
     * @param  string|null  $to  where the form is, when that isn't simply the page before
     */
    private function thank(Request $request, string $form, array $fields = [], ?string $to = null): RedirectResponse
    {
        // From the request, as a bot is thanked too, whatever it sent.
        $mentioned = FormInput::texts($request->only($fields));

        Inertia::flash('sent', [
            ...array_map(fn (string $value): string => Str::limit($value, 255, ''), $mentioned),
            'form' => $form,
        ]);

        return $to === null ? back() : redirect()->to($to);
    }
}
