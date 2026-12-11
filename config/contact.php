<?php

declare(strict_types=1);

/*
| The contact form on /contact (App\Http\Controllers\Site\ContactController).
*/
return [
    // Where the form's messages go. Each one's Reply-To is the sender, so a reply reaches them.
    'recipient' => env('CONTACT_RECIPIENT', env('MAIL_FROM_ADDRESS')),
];
