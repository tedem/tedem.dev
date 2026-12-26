<?php

declare(strict_types=1);

namespace App\Mail;

use App\Support\OwnerNotice;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Tells the owner that a comment or a question is waiting in the admin area (OwnerNotice). In
 * English, like the admin area, and without a word of what the visitor wrote: That stays on the
 * site.
 */
final class WaitingForOwner extends Mailable implements ShouldQueue
{
    use Queueable;
    use SerializesModels;

    /**
     * @param  'comment'|'question'  $kind
     * @param  bool  $last  the last one for now, as there were many (OwnerNotice::A_DAY)
     */
    public function __construct(
        public readonly string $kind,
        public readonly string $url,
        public readonly bool $last = false,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: "A new {$this->kind} is waiting");
    }

    public function content(): Content
    {
        return new Content(text: 'mail.waiting-for-owner', with: ['limit' => OwnerNotice::A_DAY]);
    }
}
