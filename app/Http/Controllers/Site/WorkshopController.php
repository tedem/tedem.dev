<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Concerns\ThanksSenders;
use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Models\ProjectStage;
use App\Models\ReleaseSubscriber;
use App\Models\WorkshopNote;
use App\Support\ClientNetwork;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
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
 * minute and a day. An address that is already on the list gets the same answer as a new one, so
 * the form doesn't tell who is on it.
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

        ReleaseSubscriber::query()->createOrFirst(
            ['project' => $validated['project'], 'email' => Str::lower($validated['email'])],
            ['locale' => Locale::current()],
        );

        return $this->thank($request, 'release', ['project']);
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
