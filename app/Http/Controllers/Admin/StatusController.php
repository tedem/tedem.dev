<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CurrentWork;
use App\Models\Status;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Statuses: short lines the site shows like a story for a day. Posting one puts it up
 * at once; deleting takes it down early. Expired ones stay listed here.
 */
final class StatusController extends Controller
{
    private const int LIST_LIMIT = 50;

    public function index(): Response
    {
        return Inertia::render('admin/statuses/index', [
            'statuses' => Status::query()
                ->latest()
                ->limit(self::LIST_LIMIT)
                ->get()
                ->map(fn (Status $status): array => [
                    ...$status->toPublic(),
                    'isActive' => $status->isActive(),
                ]),
            'maxLength' => Status::MAX_LENGTH,
            'lifetimeHours' => Status::LIFETIME_HOURS,
            // "Now", edited on the same page: the welcome pages' card.
            'currentWork' => CurrentWork::current()?->toAdmin(),
            'currentWorkLimits' => [
                'title' => CurrentWork::TITLE_LENGTH,
                'description' => CurrentWork::DESCRIPTION_LENGTH,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'min:2', 'max:'.Status::MAX_LENGTH],
        ], [], ['body' => 'status']);

        Status::query()->create([
            'body' => mb_trim($validated['body']),
            'expires_at' => now()->addHours(Status::LIFETIME_HOURS),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Status posted.')]);

        return back();
    }

    public function destroy(Status $status): RedirectResponse
    {
        $status->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Status deleted.')]);

        return back();
    }
}
