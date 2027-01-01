<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Concerns\ThanksSenders;
use App\Enums\Locale;
use App\Enums\Project;
use App\Http\Controllers\Controller;
use App\Mail\ConfirmReleaseRequest;
use App\Models\ProjectStage;
use App\Models\ReleaseSubscriber;
use App\Models\WorkshopNote;
use App\Rules\ReachableEmail;
use App\Support\ReleaseRequest;
use App\Support\SenderLimit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * /workshop: how far each project is on its way, the journal beside it, and a form for those who
 * want one email when a project is out. All of it is kept in the admin (Admin\WorkshopController).
 *
 * Spam is kept out as on /ask (QuestionController): a honeypot field and a few tries per IP a
 * minute and a day. An address goes on the list once its owner confirms it
 * (ConfirmReleaseController). One that is already there gets the same answer as a new one, so the
 * form doesn't tell who is on it.
 */
final class WorkshopController extends Controller
{
    use ThanksSenders;

    /** Same meaningless name as the comment form's, for the same reason (see CommentController). */
    public const string HONEYPOT = 'hp_field';

    /** The newest notes; older ones stay in the admin. */
    private const int NOTES = 8;

    /** @var array<string, array{0: int, 1: int}> window => [max attempts, seconds] */
    private const array LIMITS = [
        'minute' => [3, 60],
        'day' => [10, 86400],
    ];

    /** To one address, whoever asks for them. */
    private const int EMAILS_A_DAY = 3;

    /** From everyone together: Each may send an email to someone who never asked for it. */
    private const int TRIES_A_DAY = 100;

    public function index(): Response
    {
        return Inertia::render('site/workshop', [
            'stages' => ProjectStage::current(),
            'notes' => WorkshopNote::query()
                ->latest('noted_on')
                ->latest('id')
                ->limit(self::NOTES)
                ->get()
                ->map(fn (WorkshopNote $note): array => $note->toPublic(Locale::current())),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        // A bot filled in the hidden field: Answer as if it worked, so it learns nothing.
        if ($request->filled(self::HONEYPOT)) {
            Log::warning('Release subscription dropped by the honeypot.', ['ip' => $request->ip()]);

            return $this->thank($request, 'release', ['project']);
        }

        $validated = $request->validate([
            'project' => ['required', 'string', Rule::in(ProjectStage::upcoming())],
            'email' => ['required', 'string', 'email', new ReachableEmail, 'max:255'],
        ]);

        SenderLimit::check('releases', $request, self::LIMITS);

        // Every try counts, also one that sends nothing: The form doesn't tell who is on the list.
        if (! SenderLimit::everyone('releases', self::TRIES_A_DAY)) {
            throw ValidationException::withMessages(['form' => 'full']);
        }

        $this->askToConfirm(new ReleaseRequest(
            Project::from($validated['project']),
            Str::lower($validated['email']),
            Locale::current(),
        ));

        return $this->thank($request, 'release', ['project']);
    }

    /**
     * Anyone can type anyone's address, so only its owner puts it on the list, with the link in
     * this email. All of it runs once the answer is out: The time it takes would tell who is on
     * the list.
     */
    private function askToConfirm(ReleaseRequest $release): void
    {
        defer(function () use ($release): void {
            $listed = ReleaseSubscriber::query()->where(['project' => $release->project, 'email' => $release->email])->exists();

            if (! $listed && SenderLimit::take($this->mailbox($release->email), self::EMAILS_A_DAY, 86400)) {
                Mail::to($release->email)->send(ConfirmReleaseRequest::for($release));
            }
        });
    }

    /**
     * The mailbox an address leads to, kept as a hash. What follows a plus sign is only a label:
     * ada+news@example.com is ada@example.com.
     */
    private function mailbox(string $email): string
    {
        $mailbox = Str::before(Str::beforeLast($email, '@'), '+').'@'.Str::afterLast($email, '@');

        return 'release-emails|'.hash_hmac('sha256', $mailbox, Config::string('app.key'));
    }
}
