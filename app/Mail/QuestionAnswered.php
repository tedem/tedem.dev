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
 * Tells someone who left an address on /ask that their question is answered: the question,
 * the answer, and where it stands on the site, in the language they asked in. Sent once, as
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
        public readonly string $question,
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
        return new Content(text: 'mail.question-answered');
    }
}
