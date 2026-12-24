<?php

declare(strict_types=1);

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * A message from the contact form, sent to the owner as plain text. Replying answers the
 * sender: Their address is the Reply-To, never the From, so the mail still passes the
 * site's own SPF and DKIM.
 *
 * Queued like every mailable here; the queue runs `sync` on the server, so it still goes out
 * during the request, and a failure reaches ContactController, which tells the visitor.
 */
final class ContactMessage extends Mailable implements ShouldQueue
{
    use Queueable;
    use SerializesModels;

    public function __construct(
        public readonly string $senderName,
        public readonly string $senderEmail,
        public readonly string $topic,
        public readonly string $body,
        public readonly string $language,
        /** The platform its sender came from, when sent from a welcome page ("X"). */
        public readonly ?string $source = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            replyTo: [new Address($this->senderEmail, $this->senderName)],
            subject: "Contact form ({$this->topic}): {$this->senderName}",
        );
    }

    public function content(): Content
    {
        return new Content(text: 'mail.contact-message');
    }
}
