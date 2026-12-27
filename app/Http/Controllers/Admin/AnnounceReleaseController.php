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
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\Mailer\Exception\UnexpectedResponseException;
use Throwable;

/**
 * Tells those who wait for a project that it's out: one email each, after which the address is
 * deleted. One that couldn't be sent keeps its address, is marked, and goes to the end of the line,
 * so it never holds up the others.
 *
 * The server sends mail within the request (its queue runs `sync`), so a press sends to a
 * limited number and for a limited time, and the next press goes on from there.
 */
final class AnnounceReleaseController extends Controller
{
    public const int PER_PRESS = 40;

    /** No email is begun after this many seconds, since nginx gives up on the page after 60. */
    public const int SECONDS = 30;

    public function __invoke(Project $project): RedirectResponse
    {
        // The page was open while the stage changed elsewhere.
        if (ProjectStage::current()[$project->value] !== Stage::Live) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __("This project isn't out yet.")]);

            return back();
        }

        $sent = 0;
        $failed = 0;
        $unreachable = false;
        $end = Date::now()->addSeconds(self::SECONDS);

        foreach ($this->next($project) as $id) {
            if (Date::now()->gte($end)) {
                break;
            }

            try {
                $sent += (int) $this->tell($id);
            } catch (Throwable $throwable) {
                report($throwable);

                // No answer from the mail server says nothing about the address, and the next one
                // would only wait for it again.
                if ($this->isDown($throwable)) {
                    $unreachable = true;

                    break;
                }

                ReleaseSubscriber::query()->whereKey($id)->update(['failed_at' => Date::now()]);
                $failed++;
            }
        }

        Inertia::flash('toast', $this->outcome($project, $sent, $failed, $unreachable));

        return back();
    }

    /**
     * Those not tried yet, then those whose email couldn't be sent, the longest ago first.
     *
     * @return list<int>
     */
    private function next(Project $project): array
    {
        $subscribers = ReleaseSubscriber::query()
            ->where('project', $project)
            // Spelled out, as databases don't agree on where null goes.
            ->orderByRaw('case when failed_at is null then 0 else 1 end')
            ->oldest('failed_at')
            ->oldest('id')
            ->limit(self::PER_PRESS)
            ->get();

        return array_values($subscribers->map(fn (ReleaseSubscriber $subscriber): int => $subscriber->id)->all());
    }

    /** Not reached, or reached and closed for now: code 421, whatever it was asked. */
    private function isDown(Throwable $throwable): bool
    {
        return $throwable instanceof UnexpectedResponseException
            ? $throwable->getCode() === 421
            : $throwable instanceof TransportExceptionInterface;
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

    /**
     * @return array{type: string, message: string}
     */
    private function outcome(Project $project, int $sent, int $failed, bool $unreachable): array
    {
        $left = ReleaseSubscriber::query()->where('project', $project)->count();
        $counts = ['sent' => $sent, 'failed' => $failed, 'left' => $left];

        return match (true) {
            $unreachable => ['type' => 'error', 'message' => __("Emails sent: :sent. The mail server can't be reached. Still waiting: :left. Try again later.", $counts)],
            $failed > 0 => ['type' => 'error', 'message' => __("Emails sent: :sent. Couldn't be sent: :failed, marked under \"Addresses\". Still waiting in all: :left.", $counts)],
            $left > 0 => ['type' => 'success', 'message' => __('Emails sent: :sent. Still waiting: :left. Send again to go on.', $counts)],
            default => ['type' => 'success', 'message' => __('Emails sent: :sent.', $counts)],
        };
    }
}
