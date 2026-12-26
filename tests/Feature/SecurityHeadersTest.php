<?php

declare(strict_types=1);

use Illuminate\Support\Str;

dataset('security headers', [
    ['X-Content-Type-Options', 'nosniff'],
    ['Referrer-Policy', 'strict-origin-when-cross-origin'],
    ['X-Frame-Options', 'DENY'],
    ['Content-Security-Policy', "frame-ancestors 'none'"],
    ['Cross-Origin-Opener-Policy', 'same-origin'],
]);

test('pages send the security headers', function (string $header, string $value): void {
    $this->get(route('home'))->assertHeader($header, $value);
})->with('security headers');

test('404s for unknown URLs send the security headers', function (string $header, string $value): void {
    $this->get('/this-page-does-not-exist')->assertNotFound()->assertHeader($header, $value);
})->with('security headers');

test('the permissions policy leaves passkeys and the clipboard allowed', function (): void {
    $policy = $this->get(route('home'))->headers->get('Permissions-Policy');

    expect($policy)
        ->toContain('camera=()')
        ->not->toContain('publickey-credentials')
        // Browsers that don't know a feature warn about it on every page.
        ->not->toContain('browsing-topics')
        ->not->toContain('clipboard');
});

test('HSTS is sent over HTTPS in production', function (): void {
    app()->detectEnvironment(fn (): string => 'production');

    $this->get('https://localhost/')->assertHeader('Strict-Transport-Security', 'max-age=31536000');
});

test("HSTS isn't sent over plain HTTP", function (): void {
    app()->detectEnvironment(fn (): string => 'production');

    $this->get('http://localhost/')->assertHeaderMissing('Strict-Transport-Security');
});

test("HSTS isn't sent outside production", function (): void {
    $this->get('https://localhost/')->assertHeaderMissing('Strict-Transport-Security');
});

test('nginx sends the same headers with the pages it serves itself', function (string $header, string $value): void {
    $nginx = (string) file_get_contents(base_path('deploy/nginx.conf'));
    $showcase = Str::before(Str::after($nginx, 'location /showcase/ {'), '}');

    expect(str_replace('"', '', $showcase))->toContain("add_header {$header} {$value} always;");
})->with('security headers');
