<?php

declare(strict_types=1);

namespace App\Support;

use App\Mail\WaitingForOwner;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;

/**
 * An email to the owner when a visitor leaves something that waits in the admin area. It goes
 * where the contact form's messages go (config/contact.php).
 */
final class OwnerNotice
{
    /** So that a flood of comments doesn't become a flood of emails. */
    public const int A_DAY = 20;

    /**
     * Sent once the visitor has their answer: They don't wait for it, and nothing fails for them
     * when it can't be sent.
     *
     * @param  'comment'|'question'  $kind
     */
    public static function send(string $kind, string $url): void
    {
        $recipient = Config::get('contact.recipient');

        if (! is_string($recipient) || $recipient === '') {
            return;
        }

        $count = RateLimiter::hit('owner-notices', 86400);

        if ($count > self::A_DAY) {
            return;
        }

        $last = $count === self::A_DAY;

        defer(fn () => Mail::to($recipient)->send(new WaitingForOwner($kind, $url, $last)));
    }
}
