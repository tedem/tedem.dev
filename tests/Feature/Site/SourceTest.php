<?php

declare(strict_types=1);

/*
| The footer links parts of Laravel to the files that use them, and names the versions the
| site is built with (resources/js/content/source.ts). Both must stay true as the code moves.
*/

it('links each Laravel part in the footer to a file that uses it', function (): void {
    $source = (string) file_get_contents(resource_path('js/content/source.ts'));

    preg_match_all("/name: '([^']+)', file: '([^']+)'/", $source, $parts, PREG_SET_ORDER);

    expect($parts)->not->toBeEmpty();

    foreach ($parts as [, $name, $file]) {
        expect(base_path($file))->toBeFile()
            ->and(str_contains(mb_strtolower((string) file_get_contents(base_path($file))), mb_strtolower($name)))
            ->toBeTrue("{$file} does not mention {$name}.");
    }
});

it('names the versions the site is built with', function (): void {
    $source = (string) file_get_contents(resource_path('js/content/source.ts'));
    $composer = json_decode((string) file_get_contents(base_path('composer.json')), true);
    $package = json_decode((string) file_get_contents(base_path('package.json')), true);
    $npm = [...$package['dependencies'] ?? [], ...$package['devDependencies'] ?? []];
    $major = fn (string $constraint): string => (string) preg_replace('/^\D*(\d+).*$/', '$1', $constraint);

    expect($source)
        ->toContain("'Laravel {$major($composer['require']['laravel/framework'])}'")
        ->toContain("'Inertia {$major($composer['require']['inertiajs/inertia-laravel'])}'")
        ->toContain("'React {$major($npm['react'])}'")
        ->toContain("'Tailwind CSS {$major($npm['tailwindcss'])}'");
});
