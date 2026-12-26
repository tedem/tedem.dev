<?php

declare(strict_types=1);

namespace App\Mail;

use App\Support\ReleaseRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Asks an address left on /workshop to confirm that it wants to hear when a project is out, in
 * the language of the page it was left on. Until that's done, it isn't on the list
 * (Site\ConfirmReleaseController).
 */
final class ConfirmReleaseRequest extends Mailable implements ShouldQueue
{
    use Queueable;
    use SerializesModels;

    public function __construct(
        public readonly string $project,
        public readonly string $language,
        public readonly string $url,
    ) {}

    public static function for(ReleaseRequest $request): self
    {
        return new self(
            project: $request->project->name,
            language: $request->locale->value,
            url: route($request->locale->route('workshop.confirm'), $request->token()),
        );
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->language === 'tr' ? "{$this->project} haberi için adresini onayla" : "Confirm your address for news of {$this->project}",
        );
    }

    public function content(): Content
    {
        return new Content(text: 'mail.confirm-release-request', with: ['days' => ReleaseRequest::DAYS]);
    }
}
