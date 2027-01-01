<?php

declare(strict_types=1);

namespace App\Mail;

use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * Tells someone who left an address on /ask that their question is answered: when they asked,
 * the answer, and where both stand on the site, in the language they asked in. Sent once, as
 * the address is removed right after (Admin\AnswerQuestionController).
 *
 * Queued like every mailable here; the queue runs `sync` on the server, so a failure reaches
 * the controller, which keeps the address for another try.
 */
final class QuestionAnswered extends Mailable implements ShouldQueue
{
    use Queueable;
    use SerializesModels;

    public function __construct(
        public readonly CarbonImmutable $askedAt,
        public readonly string $answer,
        public readonly string $language,
        /** Null for a private question, which isn't on the site. */
        public readonly ?string $url = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->language === 'tr' ? 'Soruna cevap geldi' : 'Your question has an answer',
        );
    }

    public function content(): Content
    {
        return new Content(text: 'mail.question-answered', with: [
            'asked' => $this->askedAt->settings(['locale' => $this->language])
                ->translatedFormat($this->language === 'tr' ? 'j F Y' : 'F j, Y'),
        ]);
    }
}
