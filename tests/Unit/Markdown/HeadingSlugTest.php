<?php

declare(strict_types=1);

use App\Markdown\MarkdownRenderer;

/*
 * Heading ids (and so the links to them) stay plain for Turkish headings: a dotted
 * capital "İ" must not leave a combining dot (U+0307) behind.
 */

test('a heading starting with a dotted capital gets a plain id', function (string $heading, string $id): void {
    $html = (new MarkdownRenderer)->render("## {$heading}");

    preg_match('/<h2 id="([^"]*)"/', $html, $match);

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

test('the id is on the heading, not on the hidden "#" link', function (): void {
    $html = (new MarkdownRenderer)->render('## MariaDB');

    expect($html)->toContain('<h2 id="mariadb">')
        ->toMatch('/<a href="#mariadb" class="heading-permalink" aria-hidden="true" tabindex="-1"/')
        ->not->toMatch('/<a id=/');
});
