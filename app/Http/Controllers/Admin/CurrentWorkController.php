<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CurrentWork;
use App\Support\EditVersion;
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
        ], [], ['title' => 'project']);

        $attributes = array_map(
            fn (?string $value): ?string => filled($value) ? mb_trim($value) : null,
            [
                'title' => $validated['title'],
                'description_tr' => $validated['description_tr'] ?? null,
                'description_en' => $validated['description_en'] ?? null,
                'url' => $validated['url'] ?? null,
            ],
        );

        $changed = DB::transaction(function () use ($request, $attributes): bool {
            // Locked, so the second of two saves at the same moment sees the first.
            $current = CurrentWork::query()->lockForUpdate()->latest('id')->first();
            $work = ($current ?? new CurrentWork)->fill($attributes);

            if (! $work->isDirty()) {
                return false;
            }

            EditVersion::check($request, CurrentWork::version($current));

            return $work->save();
        });

        Inertia::flash('toast', $changed
            ? ['type' => 'success', 'message' => __('"Now" updated.')]
            : ['type' => 'info', 'message' => __('Nothing has changed in "Now", so its date stays.')]);

        return back();
    }

    public function destroy(): RedirectResponse
    {
        CurrentWork::query()->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('"Now" cleared.')]);

        return back();
    }
}
