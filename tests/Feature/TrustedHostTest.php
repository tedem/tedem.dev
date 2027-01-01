<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Middleware\TrustHosts;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;

/*
 * The site answers under the host of APP_URL alone, as links in emails take theirs from the
 * request. Laravel leaves the check out in tests, so they set the hosts themselves.
 */

beforeEach(function (): void {
    config(['app.url' => 'https://tedem.dev']);
    Request::setTrustedHosts(resolve(TrustHosts::class)->hosts());
});

afterEach(fn () => Request::setTrustedHosts([]));

test('the check is on', function (): void {
    expect(resolve(Kernel::class)->hasMiddleware(TrustHosts::class))->toBeTrue();
});

test('a request for another host is refused, and nothing is sent', function (string $host): void {
    Notification::fake();
    $user = User::factory()->create();

    $this->post("https://{$host}/admin/forgot-password", ['email' => $user->email])->assertBadRequest();

    Notification::assertNothingSent();
})->with(['evil.example', 'tedem.dev.evil.example', 'x.tedem.dev', 'tedemxdev']);

test("the site's own host is answered", function (): void {
    Notification::fake();
    $user = User::factory()->create();

    $this->get('https://tedem.dev/up')->assertOk();
    $this->post('https://tedem.dev/admin/forgot-password', ['email' => $user->email])->assertRedirect();

    Notification::assertSentTo($user, ResetPassword::class, fn (ResetPassword $notification): bool => str_starts_with(
        $notification->toMail($user)->actionUrl,
        'https://tedem.dev/admin/reset-password/',
    ));
});

test('nginx passes on the host that picked the site', function (): void {
    expect((string) file_get_contents(base_path('deploy/nginx.conf')))->toContain('fastcgi_param HTTP_HOST $host;');
});
