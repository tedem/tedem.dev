<?php

declare(strict_types=1);

/*
| Laravel's own messages, with the fields named as the admin's forms label them: "The Turkish text
| field is required", not "The body tr field is required". A field that two forms label
| differently (`title`, `body`) gets its name where it's validated. The public forms word their errors
| themselves, in the page's language.
*/
return [
    'attributes' => [
        'author_email' => 'email',
        'author_name' => 'name',
        'body_en' => 'English text',
        'body_tr' => 'Turkish text',
        'description_en' => 'English description',
        'description_tr' => 'Turkish description',
        'locale' => 'language',
        'noted_on' => 'date',
        'published_at' => 'publish date',
        'url' => 'link',
    ],
];
