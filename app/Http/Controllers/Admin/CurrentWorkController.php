<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CurrentWork;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

/**
 * "Now": what the owner is working on, edited on the statuses page and shown on the welcome
 * pages. Saving replaces it; clearing takes the card off the site.
 */
final class CurrentWorkController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:2', 'max:'.CurrentWork::TITLE_LENGTH],
            'description_tr' => ['nullable', 'string', 'max:'.CurrentWork::DESCRIPTION_LENGTH],
            'description_en' => ['nullable', 'string', 'max:'.CurrentWork::DESCRIPTION_LENGTH],
            'url' => ['nullable', 'url:https', 'max:255'],
        ]);

        $attributes = array_map(
            fn (?string $value): ?string => filled($value) ? mb_trim($value) : null,
            [
                'title' => $validated['title'],
                'description_tr' => $validated['description_tr'] ?? null,
                'description_en' => $validated['description_en'] ?? null,
                'url' => $validated['url'] ?? null,
            ],
        );

        DB::transaction(function () use ($attributes): void {
            $current = CurrentWork::current();

            if ($current instanceof CurrentWork) {
                $current->update($attributes);
            } else {
                CurrentWork::query()->create($attributes);
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('"Now" updated.')]);

        return back();
    }

    public function destroy(): RedirectResponse
    {
        CurrentWork::query()->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('"Now" cleared.')]);

        return back();
    }
}
