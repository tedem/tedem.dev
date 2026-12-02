<?php

declare(strict_types=1);

use App\Markdown\MarkdownRenderer;

test('the renderer treats the site host from APP_URL as internal, with or without www', function (): void {
    config(['app.url' => 'https://www.tedem.dev']);
    app()->forgetInstance(MarkdownRenderer::class);

    $renderer = resolve(MarkdownRenderer::class);

    expect($renderer->render('[a](https://tedem.dev/posts)'))->not->toContain('target=')
        ->and($renderer->render('[b](https://www.tedem.dev/posts)'))->not->toContain('target=')
        ->and($renderer->render('[c](https://laravel.com)'))->toContain('rel="noopener noreferrer" target="_blank"');
});
