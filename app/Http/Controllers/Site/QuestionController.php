<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Concerns\ThanksSenders;
use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Rules\ReachableEmail;
use App\Support\ClientNetwork;
use App\Support\OwnerNotice;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * /ask: visitors' questions, and the answers to them. A new question reaches only the admin
 * (Admin\QuestionController), told by an email that it's there, and shows here once it's
 * answered, in the language it was asked in unless the owner moved it to the other one, or
 * never, when its asker wants the answer by email alone.
 *
 * Spam is kept out the way comments keep it out (CommentController): a honeypot field, a few
 * questions per IP a minute and a day, refused as an error on the `form` key, and nothing
 * public before the owner has read it.
 */
final class QuestionController extends Controller
{
    use ThanksSenders;

    /** Same meaningless name as the comment form's, for the same reason (see CommentController). */
    public const string HONEYPOT = 'hp_field';

    /** @var array<string, array{0: int, 1: int}> window => [max attempts, seconds] */
    private const array LIMITS = [
        'minute' => [3, 60],
        'day' => [10, 86400],
    ];

    public function index(): Response
    {
        return Inertia::render('site/ask', [
            'questions' => Question::query()
                ->published()
                ->inLocale(Locale::current())
                ->latest('answered_at')
                ->latest('id')
                ->get()
                ->map(fn (Question $question): array => $question->toPublic()),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        // A bot filled in the hidden field: Answer as if it worked, so it learns nothing.
        if ($request->filled(self::HONEYPOT)) {
            Log::warning('Question dropped by the honeypot.', ['ip' => $request->ip()]);

            return $this->thank($request, 'question', ['name', 'email', 'is_private']);
        }

        $validated = $request->validate([
            'body' => ['required', 'string', 'min:'.Question::MIN_LENGTH, 'max:'.Question::MAX_LENGTH],
            'color' => ['required', 'string', Rule::in(Question::COLORS)],
            'name' => ['nullable', 'string', 'max:80'],
            'is_private' => ['required', 'boolean'],
            // A private answer has nowhere else to go.
            'email' => ['nullable', 'required_if_accepted:is_private', 'string', 'email', new ReachableEmail, 'max:255'],
        ]);

        $this->throttle($request);

        $question = new Question($validated);
        $question->locale = Locale::current();
        $question->save();
        OwnerNotice::send('question', route('admin.questions.index'));

        return $this->thank($request, 'question', ['name', 'email', 'is_private']);
    }

    /**
     * Counts this question against its sender (ClientNetwork), or refuses it once a limit is reached.
     */
    private function throttle(Request $request): void
    {
        $sender = ClientNetwork::of($request);

        foreach (self::LIMITS as $window => [$max]) {
            if (RateLimiter::tooManyAttempts("questions|{$window}|{$sender}", $max)) {
                throw ValidationException::withMessages(['form' => 'throttled']);
            }
        }

        foreach (self::LIMITS as $window => [, $seconds]) {
            RateLimiter::hit("questions|{$window}|{$sender}", $seconds);
        }
    }
}
