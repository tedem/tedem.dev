<?php

declare(strict_types=1);

namespace App\Concerns;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

/**
 * The answer to a form of the public site. Sent by its script, the form thanks its sender
 * itself. Sent by the browser, before the scripts had loaded, the page opens anew and is told
 * what to say (use-early-form.ts).
 */
trait ThanksSenders
{
    /**
     * @param  string  $form  the form's name in use-early-form.ts
     * @param  list<string>  $fields  what the thanks mention
     */
    private function thank(Request $request, string $form, array $fields = []): RedirectResponse
    {
        if (! $request->inertia()) {
            // From the request, as a bot is thanked too, whatever it sent.
            $mentioned = array_filter($request->only($fields), is_string(...));

            Inertia::flash('sent', [
                ...array_map(fn (string $value): string => Str::limit($value, 255, ''), $mentioned),
                'form' => $form,
            ]);
        }

        return back();
    }
}
