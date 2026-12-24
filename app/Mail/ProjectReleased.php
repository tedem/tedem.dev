<?php

declare(strict_types=1);

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Tells someone who left an address on /workshop that the project they wait for is out, in the
 * language of the page they left it on. Sent once, as the address is deleted right after
 * (Admin\AnnounceReleaseController).
 *
 * Queued like every mailable here; the queue runs `sync` on the server, so a failure reaches
 * the controller, which keeps the address for another try.
 */
final class ProjectReleased extends Mailable implements ShouldQueue
{
    use Queueable;
    use SerializesModels;

    public function __construct(
        public readonly string $project,
        public readonly string $language,
        public readonly string $url,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->language === 'tr' ? "{$this->project} yayında" : "{$this->project} is out",
        );
    }

    public function content(): Content
    {
        return new Content(text: 'mail.project-released');
    }
}
