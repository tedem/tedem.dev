<?php

declare(strict_types=1);

use App\Markdown\MarkdownRenderer;

/*
 * Heading ids (and so the links to them) stay plain for Turkish headings: a dotted
 * capital "İ" must not leave a combining dot (U+0307) behind.
 */

test('a heading starting with a dotted capital gets a plain id', function (string $heading, string $id): void {
    $html = (new MarkdownRenderer)->render("## {$heading}");

    preg_match('/<a id="([^"]*)"[^>]*class="heading-permalink"/', $html, $match);

    expect($match[1] ?? null)->toBe($id);
})->with([
    'precomposed' => ['İzleyici yok', 'izleyici-yok'],
    'decomposed' => ["I\u{0307}ki dil, tek URL düzeni", 'iki-dil-tek-url-düzeni'],
    'in the middle' => ['Neden İstanbul', 'neden-istanbul'],
]);

test('other headings keep their letters', function (): void {
    $html = (new MarkdownRenderer)->render("## Küçük ayrıntılar, büyük farklar\n\n## ISO ve ılık");

    expect($html)->toContain('id="küçük-ayrıntılar-büyük-farklar"')
        ->toContain('id="iso-ve-ılık"');
});
