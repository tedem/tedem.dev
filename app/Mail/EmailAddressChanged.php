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
 * Tells the old address of an account that another one took its place, so its owner notices
 * when it wasn't them (Admin\Settings\ProfileController). In English, like the admin area.
 */
final class EmailAddressChanged extends Mailable implements ShouldQueue
{
    use Queueable;
    use SerializesModels;

    public function __construct(public readonly string $newAddress) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Your email address was changed');
    }

    public function content(): Content
    {
        return new Content(text: 'mail.email-address-changed');
    }
}
