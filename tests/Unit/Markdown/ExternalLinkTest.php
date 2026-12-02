<?php

declare(strict_types=1);

use App\Markdown\MarkdownRenderer;

test('links to other sites open in a new tab without opener or referrer', function (): void {
    $html = new MarkdownRenderer(['tedem.dev', 'www.tedem.dev'])->render('[Laravel](https://laravel.com/docs)');

    expect($html)->toContain('<a rel="noopener noreferrer" target="_blank" href="https://laravel.com/docs">Laravel</a>')
        ->and($html)->not->toContain('nofollow');
});

test('links within the site are left alone', function (string $url): void {
    $html = new MarkdownRenderer(['tedem.dev', 'www.tedem.dev'])->render("[Here]({$url})");

    expect($html)->not->toContain('target=')
        ->and($html)->not->toContain('noopener');
})->with([
    'own host' => 'https://tedem.dev/posts',
    'www host' => 'https://www.tedem.dev/about',
    'relative' => '/posts',
    'fragment' => '#intro',
    'mail' => 'mailto:hello@example.com',
]);
