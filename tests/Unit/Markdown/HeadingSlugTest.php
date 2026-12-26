<?php

declare(strict_types=1);

use App\Enums\Locale;
use App\Markdown\MarkdownRenderer;

/*
 * Heading IDs (and so the links to them) stay plain for Turkish headings: A dotted
 * capital "İ" must not leave a combining dot (U+0307) behind.
 */

test('a heading starting with a dotted capital gets a plain ID', function (string $heading, string $id): void {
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

test('the ID is on the heading, not on the hidden "#" link', function (): void {
    $html = (new MarkdownRenderer)->render('## MariaDB');

    expect($html)->toContain('<h2 id="mariadb">')
        ->toMatch('/<a href="#mariadb" class="heading-permalink" aria-hidden="true" tabindex="-1"/')
        ->not->toMatch('/<a id=/')
        // The sign itself is drawn by app.css, so that nobody copies it with the heading.
        ->not->toContain('>#</a>');
});

test("a heading never takes an ID of the page's own", function (): void {
    $html = (new MarkdownRenderer)->render("## Comments\n\n## Top\n\n## Comments");

    expect($html)->toContain('<h2 id="comments-1">')
        ->toContain('<h2 id="top-1">')
        ->toContain('<h2 id="comments-2">')
        ->not->toContain('id="comments"');
});

test('a heading never takes the ID of a comment', function (): void {
    $html = (new MarkdownRenderer)->render("## Comment 12\n\n## Comment\n\n## Comment\n\n## Commenting");

    expect($html)->not->toMatch('/id="comment-?\d*"/')
        ->toContain('<h2 id="heading-comment-12">')
        ->toContain('<h2 id="commenting">');
});

test('a top heading is one step lower, as the title is the only h1', function (): void {
    $html = (new MarkdownRenderer)->render("# Kurulum\n\n## Adımlar\n\nAlt başlık\n===");

    expect($html)->toContain('<h2 id="kurulum">')
        ->toContain('<h2 id="adımlar">')
        ->toContain('<h2 id="alt-başlık">')
        ->toContain('href="#kurulum" class="heading-permalink"')
        ->not->toContain('<h1');
});

test("the link on a heading is named in the post's language", function (): void {
    $renderer = new MarkdownRenderer;

    expect($renderer->render('## A', Locale::Turkish))->toContain('title="Bu bölümün bağlantısı"')
        ->and($renderer->render('## A'))->toContain('title="Link to this section"');
});
