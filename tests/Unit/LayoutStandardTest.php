<?php

declare(strict_types=1);

use Symfony\Component\Finder\Finder;

/**
 * The measures of the interface come from docs/layout.md. This reads the class names of every
 * component and refuses a distance, text size, or corner that isn't on that page.
 */

/** Pictures and playthings, measured by what they show ("What stands outside" in docs/layout.md). */
const LAYOUT_EXCEPTIONS = [
    'components/site/analog-clock.tsx',
    'components/site/ask/jar.tsx',
    'components/site/contact-letter.tsx',
    'components/site/draggable-mark.tsx',
    'components/site/hole-game.tsx',
    'components/site/home/day-scenes.tsx',
    'components/site/home/every-screen.tsx',
    'components/site/projects/alpine-split.tsx',
    'components/site/projects/drawings.tsx',
    'components/site/projects/fiber-cable.tsx',
    'components/site/projects/solo-check.tsx',
    'components/site/sky.tsx',
    'components/site/status-story.tsx',
    'components/site/terminal.tsx',
];

const LAYOUT_STEPS = ['0', 'px', '0.5', '1', '1.5', '2', '3', '4', '6', '8', '10', '12', '16', '20', '24', '32', 'auto', 'gutter'];

/** Steps only one file may use: the sides of the large button. */
const LAYOUT_OWN_STEPS = ['ui/button.tsx' => ['5']];

/** A drawing in a file with other parts: The days of the GitHub calendar are 10px squares. */
const LAYOUT_DRAWN = ['components/site/github-activity.tsx' => ['rounded-[2px]']];

/** The large text sizes, each also as `min(<size>, ...vw)` for narrow phones. */
const LAYOUT_LARGE_TEXT = ['2rem', '2.5rem', '3.5rem', '4.5rem'];

/** @return array<string, string> What is wrong in a line, by class name. */
function layoutMistakes(string $code, string $file): array
{
    $steps = [...LAYOUT_STEPS, ...(LAYOUT_OWN_STEPS[$file] ?? [])];
    $mistakes = [];

    // A class name starts after a quote, a space, a variant's colon, or a minus.
    preg_match_all('/(?<![\w\-])-?(gap|gap-x|gap-y|p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml)-(\[[^\]\s]+\]|[a-z]+|\d+(?:\.\d+)?)(?![\w.\-(])/', $code, $spacing, PREG_SET_ORDER);

    foreach ($spacing as [$class, , $step]) {
        // calc() ties a distance to another one, so it's measured where that one is.
        if (! in_array($step, $steps, true) && ! str_starts_with($step, '[calc(') && ! str_starts_with($step, '[var(')) {
            $mistakes[$class] = 'is not a step of the scale';
        }
    }

    preg_match_all('/(?<![\w\-])space-[xy]-\S+?(?=[\s\'"`])/', $code, $spaces);

    foreach ($spaces[0] as $class) {
        $mistakes[$class] = 'is a margin: Use gap';
    }

    preg_match_all('/(?<![\w\-])text-\[((?:min\()?[\d.]+(?:rem|px|em)[^\]\s]*)\]/', $code, $sizes, PREG_SET_ORDER);

    foreach ($sizes as [$class, $size]) {
        if (! in_array(preg_replace('/^min\(([\d.]+rem),[\d.]+vw\)$/', '$1', $size), LAYOUT_LARGE_TEXT, true)) {
            $mistakes[$class] = 'is not a text size';
        }
    }

    preg_match_all('/(?<![\w\-])rounded(?:-(?:[trbl]|tl|tr|bl|br))?-(3xl|4xl|xs|\[(?!calc\(|inherit)[^\]\s]+\])/', $code, $corners, PREG_SET_ORDER);

    foreach ($corners as [$class]) {
        $mistakes[$class] = 'is not a corner';
    }

    if (preg_match('/(?<![\w\-])size-3\.5(?![\w.])/', $code)) {
        $mistakes['size-3.5'] = 'is not an icon size';
    }

    return array_diff_key($mistakes, array_flip(LAYOUT_DRAWN[$file] ?? []));
}

test('every measure is one of the layout standard', function (): void {
    $root = dirname(__DIR__, 2).'/resources/js';
    $found = [];

    foreach (Finder::create()->files()->in($root)->name(['*.tsx', '*.ts'])->exclude(['actions', 'routes', 'wayfinder', 'i18n']) as $file) {
        $path = str_replace('\\', '/', $file->getRelativePathname());

        if (in_array($path, LAYOUT_EXCEPTIONS, true)) {
            continue;
        }

        foreach (explode("\n", $file->getContents()) as $number => $line) {
            foreach (layoutMistakes($line, $path) as $class => $why) {
                $found[] = sprintf('%s:%d  %s %s', $path, $number + 1, $class, $why);
            }
        }
    }

    expect($found)->toBeEmpty();
});

test('the layout check sees what is off the standard', function (string $code): void {
    expect(layoutMistakes($code, 'x.tsx'))->not->toBeEmpty();
})->with(['"gap-5"', '"md:p-9"', '"-mt-[7px]"', '"space-y-4"', '"text-[13px]"', '"text-[min(1.9rem,5vw)]"', '"rounded-3xl"', '"[&_svg]:size-3.5"']);

test('the layout check lets the standard pass', function (string $code): void {
    expect(layoutMistakes($code, 'x.tsx'))->toBeEmpty();
})->with(['"gap-4 md:p-8 -mx-gutter"', '"text-[min(2.5rem,11.5vw)]/[1.05]"', '"rounded-[calc(1.75rem-9px)]"', '"opacity-5 map-5"', '"mt-auto size-4"']);

test('the exceptions of the layout check exist', function (): void {
    foreach (LAYOUT_EXCEPTIONS as $file) {
        expect(dirname(__DIR__, 2).'/resources/js/'.$file)->toBeFile();
    }
});
