<?php

declare(strict_types=1);

use App\Markdown\MarkdownRenderer;

test('tables are wrapped so they can scroll on narrow screens', function (): void {
    $html = new MarkdownRenderer()->render("| A | B |\n| - | - |\n| 1 | 2 |");

    expect($html)->toContain('<div class="table-wrap"><table>')
        ->and($html)->toContain('</table></div>');
});
