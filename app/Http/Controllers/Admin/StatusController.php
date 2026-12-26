<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CurrentWork;
use App\Models\Status;
use App\Support\Pages;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\Paginator;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Statuses: short lines the site shows like a story for a day. Posting one puts it up
 * at once; deleting takes it down early. Expired ones stay listed here.
 */
final class StatusController extends Controller
{
    /** Statuses per page. */
    private const int PER_PAGE = 50;

    public function index(): Response|RedirectResponse
    {
        $statuses = Status::query()
            ->latest()
            ->latest('id')
            ->paginate(self::PER_PAGE, page: min(Paginator::resolveCurrentPage(), 1_000_000));

        // Past the last page (the last statuses there were deleted): Go to the last page that has any.
        if ($statuses->isEmpty() && $statuses->currentPage() > 1) {
            return to_route('admin.statuses.index', $statuses->lastPage() > 1 ? ['page' => $statuses->lastPage()] : []);
        }

        return Inertia::render('admin/statuses/index', [
            'statuses' => $statuses->getCollection()->map(fn (Status $status): array => [
                'id' => $status->id,
                'body' => $status->body,
                'bodyEn' => $status->body_en,
                'createdAt' => $status->created_at?->toIso8601String(),
                'expiresAt' => $status->expires_at->toIso8601String(),
                'isActive' => $status->isActive(),
            ]),
            'pagination' => Pages::of($statuses),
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
            'body_en' => ['nullable', 'string', 'min:2', 'max:'.Status::MAX_LENGTH],
        ], [], ['body' => 'status']);

        Status::query()->create([
            'body' => mb_trim($validated['body']),
            'body_en' => filled($validated['body_en'] ?? null) ? mb_trim($validated['body_en']) : null,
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
