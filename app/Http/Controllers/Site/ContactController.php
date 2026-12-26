<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Concerns\ThanksSenders;
use App\Enums\Locale;
use App\Enums\WelcomePlatform;
use App\Http\Controllers\Controller;
use App\Mail\ContactMessage;
use App\Support\ClientNetwork;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * /contact: the page and the form on it (its WhatsApp button is ContactWhatsAppController).
 *
 * The form is mailed to the owner and not stored. Spam is kept out the way comments keep it
 * out (Site\CommentController): a honeypot field, and a few messages per IP a minute and a
 * day, refused as an error on the `form` key so the visitor stays on the page.
 */
final class ContactController extends Controller
{
    use ThanksSenders;

    /** Keep in step with resources/js/pages/site/contact.tsx. */
    public const array TOPICS = ['web', 'mobile', 'game', 'desktop', 'cad', 'other'];

    /** Same meaningless name as the comment form's, for the same reason (see CommentController). */
    public const string HONEYPOT = 'hp_field';

    public const int MAX_LENGTH = 5000;

    /** @var array<string, array{0: int, 1: int}> window => [max attempts, seconds] */
    private const array LIMITS = [
        'minute' => [2, 60],
        'day' => [5, 86400],
    ];

    public function show(): Response
    {
        return Inertia::render('site/contact', [
            'whatsapp' => filled(config('contact.whatsapp')),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        // A bot filled in the hidden field: Answer as if it worked, so it learns nothing.
        if ($request->filled(self::HONEYPOT)) {
            Log::warning('Contact message dropped by the honeypot.', ['ip' => $request->ip()]);

            return $this->thank($request, 'contact', ['name', 'topic']);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            // `email` alone takes "name@gmail", which no reply can reach; the form asks for a dot too.
            'email' => ['required', 'string', 'email', 'regex:/\.[^\s@.]{2,}$/', 'max:255'],
            'topic' => ['required', 'string', Rule::in(self::TOPICS)],
            'message' => ['required', 'string', 'min:10', 'max:'.self::MAX_LENGTH],
            // Sent from a welcome page (WelcomeController): the platform its sender came from.
            'source' => ['nullable', 'string', Rule::enum(WelcomePlatform::class)],
        ]);

        $this->throttle($request);

        try {
            Mail::to((string) config('contact.recipient'))->send(new ContactMessage(
                senderName: $validated['name'],
                senderEmail: $validated['email'],
                topic: $validated['topic'],
                body: $validated['message'],
                language: Locale::current()->value,
                source: WelcomePlatform::tryFrom((string) ($validated['source'] ?? ''))?->label(),
            ));
        } catch (Throwable $throwable) {
            // Nothing is stored, so a message that couldn't be sent is lost: Say so, and the
            // page points to the address instead.
            report($throwable);

            throw ValidationException::withMessages(['form' => 'failed']);
        }

        return $this->thank($request, 'contact', ['name', 'topic']);
    }

    /**
     * Counts this message against its sender (ClientNetwork), or refuses it once a limit is reached.
     */
    private function throttle(Request $request): void
    {
        $sender = ClientNetwork::of($request);

        foreach (self::LIMITS as $window => [$max]) {
            if (RateLimiter::tooManyAttempts("contact|{$window}|{$sender}", $max)) {
                throw ValidationException::withMessages(['form' => 'throttled']);
            }
        }

        foreach (self::LIMITS as $window => [, $seconds]) {
            RateLimiter::hit("contact|{$window}|{$sender}", $seconds);
        }
    }
}
