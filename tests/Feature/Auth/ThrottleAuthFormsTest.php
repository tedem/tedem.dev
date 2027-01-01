<?php

declare(strict_types=1);

use App\Models\User;

/*
 * Password reset links and new passwords are rate limited per IP, asking for the password again
 * by account (ThrottleAuthForms and the limiters in FortifyServiceProvider). The requests carry
 * invalid input or unknown addresses, so nothing changes and no mails are sent.
 */

test('password reset links allow five requests a minute per IP', function (): void {
    foreach (range(1, 5) as $attempt) {
        $this->post(route('password.email'), ['email' => "nobody{$attempt}@example.com"])->assertRedirect();
    }

    $this->post(route('password.email'), ['email' => 'nobody6@example.com'])->assertTooManyRequests();

    // Another IP has its own budget.
    $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])
        ->post(route('password.email'), ['email' => 'nobody6@example.com'])
        ->assertRedirect();
    $this->withServerVariables([]);

    $this->travel(1)->minutes();

    $this->post(route('password.email'), ['email' => 'nobody7@example.com'])->assertRedirect();
});

test("other auth forms aren't throttled by it", function (): void {
    foreach (range(1, 8) as $attempt) {
        $this->get(route('password.request'))->assertOk();
    }
});

test('new passwords allow five attempts a minute per IP', function (): void {
    foreach (range(1, 5) as $attempt) {
        $this->post(route('password.update'))->assertRedirect();
    }

    $this->post(route('password.update'))->assertTooManyRequests();
});

test('a passkey allows 10 attempts a minute per IP', function (): void {
    $try = fn (string $id, string $address = '203.0.113.8') => $this->withServerVariables(['REMOTE_ADDR' => $address])
        ->postJson(route('passkey.login'), ['credential' => ['id' => $id]]);

    foreach (range(1, 10) as $attempt) {
        expect($try('one')->status())->not->toBe(429);
    }

    $try('one')->assertTooManyRequests();
    expect($try('another')->status())->not->toBe(429)
        ->and($try('one', '203.0.113.9')->status())->not->toBe(429);
});

test('asking for the password again allows six attempts a minute by account', function (): void {
    $this->actingAs(User::factory()->create());

    foreach (range(1, 6) as $attempt) {
        $this->withServerVariables(['REMOTE_ADDR' => "203.0.113.{$attempt}"])
            ->post(route('password.confirm.store'), ['password' => 'wrong'])
            ->assertSessionHasErrors('password');
    }

    $this->post(route('password.confirm.store'), ['password' => 'password'])->assertTooManyRequests();
});

test('deleting the account allows six attempts a minute', function (): void {
    $this->actingAs($user = User::factory()->create());

    foreach (range(1, 6) as $attempt) {
        $this->delete(route('admin.profile.destroy'), ['password' => 'wrong'])->assertSessionHasErrors('password');
    }

    $this->delete(route('admin.profile.destroy'), ['password' => 'password'])->assertTooManyRequests();
    expect($user->fresh())->not->toBeNull();
});

test('a form that was sent too often stays and says how long to wait', function (): void {
    $form = fn () => $this->from(route('login'))->post(
        route('login.store'),
        ['email' => 'someone@example.com', 'password' => 'wrong-password'],
        ['X-Inertia' => 'true'],
    );

    foreach (range(1, 5) as $ignored) {
        $form();
    }

    $form()->assertRedirect(route('login'))->assertSessionHasErrors('email');
    expect(session('errors')->first('email'))->toMatch('/^Too many attempts\. Please try again in \d+ seconds?\.$/');
});

test("a profile saved too often says so at a field that's always there", function (): void {
    $user = User::factory()->create();
    $save = fn () => $this->actingAs($user)->from(route('admin.profile.edit'))
        ->patch(route('admin.profile.update'), ['name' => 'Ada', 'email' => $user->email], ['X-Inertia' => 'true']);

    foreach (range(1, 6) as $ignored) {
        $save();
    }

    $save()->assertRedirect(route('admin.profile.edit'))->assertSessionHasErrors('email');
});

test('the page with the verification link stays when the link is asked for too often', function (): void {
    $this->actingAs(User::factory()->unverified()->create());
    $send = fn () => $this->from(route('admin.profile.edit'))->post(route('verification.send'), [], ['X-Inertia' => 'true']);

    foreach (range(1, 6) as $ignored) {
        $send();
    }

    $send()->assertRedirect(route('admin.profile.edit'))->assertSessionHasErrors('verification');
});

test('password reset links allow 10 requests a day per network, and 20 per address', function (): void {
    $ask = fn (string $email, string $ip) => $this->withServerVariables(['REMOTE_ADDR' => $ip])
        ->post(route('password.email'), ['email' => $email]);

    foreach (['203.0.113.1', '203.0.113.2'] as $ip) {
        foreach (range(1, 10) as $ignored) {
            $ask('Ada@example.com', $ip)->assertRedirect();
            $this->travel(1)->minutes();
        }

        $ask('joe@example.com', $ip)->assertTooManyRequests();
    }

    $ask('ada@example.com', '203.0.113.3')->assertTooManyRequests();
    $ask('joe@example.com', '203.0.113.3')->assertRedirect();
});

test('many IPv6 networks of one sender share the tries to sign in', function (): void {
    $try = fn (string $ip) => $this->withServerVariables(['REMOTE_ADDR' => $ip])
        ->post(route('login.store'), ['email' => 'ada@example.com', 'password' => 'wrong-password']);

    foreach (range(1, 25) as $network) {
        $try("2001:db8:1:{$network}::1")->assertSessionHasErrors('email');
    }

    $try('2001:db8:1:ffff::1')->assertTooManyRequests();
    $try('2001:db8:2:1::1')->assertSessionHasErrors('email');
});
