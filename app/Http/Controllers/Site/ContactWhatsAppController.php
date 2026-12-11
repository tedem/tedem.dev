<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Enums\Locale;
use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * The WhatsApp button on /contact. The number is never in a page, where scrapers would
 * collect it: the button posts here (with the CSRF token a bot that only reads pages does
 * not have, under a rate limit), and only this answer carries the wa.me link, which the
 * browser follows.
 */
final class ContactWhatsAppController extends Controller
{
    public function __invoke(): Response
    {
        $number = preg_replace('/\D/', '', (string) config('contact.whatsapp'));

        abort_if(in_array($number, [null, ''], true), 404);

        $text = Locale::current() === Locale::Turkish
            ? 'Merhaba Medet, bir proje hakkında yazıyorum.'
            : 'Hi Medet, I am writing about a project.';

        return Inertia::location("https://wa.me/{$number}?text=".rawurlencode($text));
    }
}
