<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\Project;
use App\Enums\Stage;
use App\Http\Controllers\Controller;
use App\Mail\ProjectReleased;
use App\Models\ProjectStage;
use App\Models\ReleaseSubscriber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Throwable;

/**
 * Tells those who wait for a project that it's out: one email each, after which the address is
 * deleted. One that couldn't be sent keeps its address, so pressing again tries only those.
 *
 * The server sends mail within the request (its queue runs `sync`), so a press sends to a
 * limited number, and the next press goes on from there.
 */
final class AnnounceReleaseController extends Controller
{
    public const int PER_PRESS = 40;

    public function __invoke(Project $project): RedirectResponse
    {
        // The page was open while the stage changed elsewhere.
        if (ProjectStage::current()[$project->value] !== Stage::Live) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __("This project isn't out yet.")]);

            return back();
        }

        $sent = 0;
        $subscribers = ReleaseSubscriber::query()->where('project', $project)->oldest('id')->limit(self::PER_PRESS)->get();

        foreach ($subscribers as $subscriber) {
            try {
                $sent += (int) $this->tell($subscriber->id);
            } catch (Throwable $throwable) {
                report($throwable);
            }
        }

        $left = ReleaseSubscriber::query()->where('project', $project)->count();

        Inertia::flash('toast', $left === 0
            ? ['type' => 'success', 'message' => __('Emails sent: :sent.', ['sent' => $sent])]
            : ['type' => 'error', 'message' => __('Emails sent: :sent. Still waiting: :left. Press again to go on.', ['sent' => $sent, 'left' => $left])]);

        return back();
    }

    /**
     * Whether the email went out. The row stays locked until it has: A second press at the same
     * moment passes over it, and finds it gone later, so nobody is written to twice.
     */
    private function tell(int $id): bool
    {
        return DB::transaction(function () use ($id): bool {
            $subscriber = ReleaseSubscriber::query()->lock('for update skip locked')->find($id);

            if (! $subscriber instanceof ReleaseSubscriber) {
                return false;
            }

            Mail::to($subscriber->email)->send(new ProjectReleased(
                project: $subscriber->project->name,
                language: $subscriber->locale->value,
                url: route($subscriber->locale->route('projects')).'#'.$subscriber->project->value,
            ));

            $subscriber->delete();

            return true;
        });
    }
}
