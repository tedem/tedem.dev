<?php

declare(strict_types=1);

use App\Models\User;

/*
 * Registration, password reset links, and new passwords are rate limited per IP, asking for the
 * password again by account (ThrottleAuthForms and the
 * limiters in FortifyServiceProvider). The requests carry invalid input: Validation fails
 * after the throttle has counted them, so no users or mails are created.
 */

test('registration allows five attempts a minute per IP', function (): void {
    foreach (range(1, 5) as $attempt) {
        $this->post(route('register.store'))->assertRedirect();
    }

    $this->post(route('register.store'))->assertTooManyRequests();

    // Another IP has its own budget.
    $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])
        ->post(route('register.store'))
        ->assertRedirect();
});

test('registration allows 20 attempts an hour per IP', function (): void {
    foreach (range(1, 4) as $minute) {
        foreach (range(1, 5) as $attempt) {
            $this->post(route('register.store'))->assertRedirect();
        }

        $this->travel(1)->minutes();
    }

    $this->post(route('register.store'))->assertTooManyRequests();

    $this->travel(1)->hours();

    $this->post(route('register.store'))->assertRedirect();
});

test('password reset links allow five requests a minute per IP', function (): void {
    foreach (range(1, 5) as $attempt) {
        $this->post(route('password.email'), ['email' => "nobody{$attempt}@example.com"])->assertRedirect();
    }

    $this->post(route('password.email'), ['email' => 'nobody6@example.com'])->assertTooManyRequests();

    $this->travel(1)->minutes();

    $this->post(route('password.email'), ['email' => 'nobody7@example.com'])->assertRedirect();
});

test("other auth forms aren't throttled by it", function (): void {
    foreach (range(1, 8) as $attempt) {
        $this->get(route('register'))->assertOk();
    }
});

test('new passwords allow five attempts a minute per IP', function (): void {
    foreach (range(1, 5) as $attempt) {
        $this->post(route('password.update'))->assertRedirect();
    }

    $this->post(route('password.update'))->assertTooManyRequests();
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
