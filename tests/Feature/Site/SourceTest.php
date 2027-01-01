<?php

declare(strict_types=1);

/*
| The footer names the versions the site is built with (resources/js/content/source.ts). They
| must stay true as the packages move on.
*/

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
