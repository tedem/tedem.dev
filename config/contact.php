<?php

declare(strict_types=1);

/*
| The contact form on /contact and its WhatsApp button (App\Http\Controllers\Site\ContactController).
*/
return [
    // Where the form's messages go. Each one's Reply-To is the sender, so a reply reaches them.
    'recipient' => env('CONTACT_RECIPIENT') ?: env('MAIL_FROM_ADDRESS'),

    // The WhatsApp number, digits only with the country code (905xxxxxxxxx). It's never put
    // in a page: The button posts to the server, which answers with the wa.me link. Empty
    // hides the button.
    'whatsapp' => env('CONTACT_WHATSAPP'),
];
