<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\Project;
use App\Enums\Stage;
use App\Http\Controllers\Controller;
use App\Models\ProjectStage;
use App\Models\ReleaseSubscriber;
use App\Models\WorkshopNote;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * What /workshop shows: where each project stands, and the journal. Also who is waiting for a
 * project (ReleaseSubscriberController takes an address off that list).
 */
final class WorkshopController extends Controller
{
    public function index(): Response
    {
        $stages = ProjectStage::current();
        $waiting = ReleaseSubscriber::query()->oldest('id')->get()->groupBy(fn (ReleaseSubscriber $row): string => $row->project->value);

        return Inertia::render('admin/workshop/index', [
            'projects' => array_map(fn (Project $project): array => [
                'key' => $project->value,
                'name' => $project->name,
                'stage' => $stages[$project->value]->value,
                'subscribers' => $waiting->get($project->value, collect())
                    ->map(fn (ReleaseSubscriber $row): array => [
                        'id' => $row->id,
                        'email' => $row->email,
                        'failedAt' => $row->failed_at?->toIso8601String(),
                    ])
                    ->values(),
            ], Project::cases()),
            'notes' => WorkshopNote::query()
                ->latest('noted_on')
                ->latest('id')
                ->get()
                ->map(fn (WorkshopNote $note): array => [
                    'id' => $note->id,
                    'project' => $note->project?->value,
                    'bodyTr' => $note->body_tr,
                    'bodyEn' => $note->body_en,
                    'date' => $note->noted_on->toDateString(),
                ]),
            'today' => now()->toDateString(),
            'maxLength' => WorkshopNote::MAX_LENGTH,
            'perPress' => AnnounceReleaseController::PER_PRESS,
        ]);
    }

    /** Moves a project to another stop. Nobody is written to: That's AnnounceReleaseController's. */
    public function update(Request $request, Project $project): RedirectResponse
    {
        $validated = $request->validate(['stage' => ['required', Rule::enum(Stage::class)]]);

        ProjectStage::query()->updateOrCreate(['project' => $project], ['stage' => $validated['stage']]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __(':project moved.', ['project' => $project->name])]);

        return back();
    }
}
