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
use App\Support\ClientNetwork;
use App\Support\ReleaseRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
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

    private const int EMAILS_A_DAY = 3;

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
            // The dot is asked for as on the contact form.
            'email' => ['required', 'string', 'email', 'regex:/\.[^\s@.]{2,}$/', 'max:255'],
        ]);

        $this->throttle($request);

        $this->askToConfirm(new ReleaseRequest(
            Project::from($validated['project']),
            Str::lower($validated['email']),
            Locale::current(),
        ));

        return $this->thank($request, 'release', ['project']);
    }

    /**
     * Anyone can type anyone's address, so only its owner puts it on the list, with the link in
     * this email. Sent once the answer is out: The time it takes would tell who is on the list.
     */
    private function askToConfirm(ReleaseRequest $release): void
    {
        $listed = ReleaseSubscriber::query()->where(['project' => $release->project, 'email' => $release->email])->exists();

        // A few emails a day to one address, whoever asks for them; kept as a hash.
        $address = 'release-emails|'.hash_hmac('sha256', $release->email, Config::string('app.key'));

        if ($listed || RateLimiter::tooManyAttempts($address, self::EMAILS_A_DAY)) {
            return;
        }

        RateLimiter::hit($address, 86400);
        defer(fn () => Mail::to($release->email)->send(ConfirmReleaseRequest::for($release)));
    }

    /**
     * Counts this try against its sender (ClientNetwork), or refuses it once a limit is reached.
     */
    private function throttle(Request $request): void
    {
        $sender = ClientNetwork::of($request);

        foreach (self::LIMITS as $window => [$max]) {
            if (RateLimiter::tooManyAttempts("releases|{$window}|{$sender}", $max)) {
                throw ValidationException::withMessages(['form' => 'throttled']);
            }
        }

        foreach (self::LIMITS as $window => [, $seconds]) {
            RateLimiter::hit("releases|{$window}|{$sender}", $seconds);
        }
    }
}
