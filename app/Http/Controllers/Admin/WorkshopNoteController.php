<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\Project;
use App\Http\Controllers\Controller;
use App\Models\WorkshopNote;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/** Writes, corrects, and deletes the lines of the workshop's journal; they show on /workshop at once. */
final class WorkshopNoteController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        WorkshopNote::query()->create($this->validated($request));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Note added.')]);

        return back();
    }

    public function update(Request $request, WorkshopNote $note): RedirectResponse
    {
        $note->update($this->validated($request));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Note updated.')]);

        return back();
    }

    public function destroy(WorkshopNote $note): RedirectResponse
    {
        $note->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Note deleted.')]);

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'project' => ['nullable', Rule::enum(Project::class)],
            'body_tr' => ['required', 'string', 'min:2', 'max:'.WorkshopNote::MAX_LENGTH],
            'body_en' => ['required', 'string', 'min:2', 'max:'.WorkshopNote::MAX_LENGTH],
            'noted_on' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
        ], [], [
            // As on the page. Not in `lang/`, where `body_en` is the text of a status.
            'body_tr' => 'Turkish note',
            'body_en' => 'English note',
        ]);
    }
}
