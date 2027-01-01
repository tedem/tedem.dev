<?php

declare(strict_types=1);

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

beforeEach(function (): void {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());
});

test('two factor challenge redirects to login when not authenticated', function (): void {
    $response = $this->get(route('two-factor.login'));

    $response->assertRedirect(route('login'));
});

test('two factor challenge can be rendered', function (): void {
    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $user = User::factory()->withTwoFactor()->create();

    $this->post(route('login'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->get(route('two-factor.login'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('auth/two-factor-challenge'),
        );
});

test('a wrong code is refused in the words of the page', function (string $field, string $message): void {
    $user = User::factory()->withTwoFactor()->create(['two_factor_secret' => encrypt('JBSWY3DPEHPK3PXP')]);
    $this->post(route('login'), ['email' => $user->email, 'password' => 'password']);

    $this->post(route('two-factor.login.store'), [$field => 'wrong'])->assertSessionHasErrors([$field => $message]);
})->with([
    ['code', "This authentication code isn't valid. Enter the one your app shows now."],
    ['recovery_code', "This recovery code isn't valid, or it was used before."],
]);

test('a new password ends a sign-in that waits for its code', function (): void {
    $user = User::factory()->withTwoFactor()->create();
    $this->post(route('login'), ['email' => $user->email, 'password' => 'password']);
    $this->get(route('two-factor.login'))->assertOk();

    $user->update(['password' => 'new-password']);

    $this->post(route('two-factor.login.store'), ['recovery_code' => 'recovery-code-1'])->assertRedirect(route('two-factor.login'));
    $this->get(route('two-factor.login'))->assertRedirect(route('login'));
    $this->assertGuest();
});

test('a sign-in with its code goes through', function (): void {
    $user = User::factory()->withTwoFactor()->create();
    $this->post(route('login'), ['email' => $user->email, 'password' => 'password']);

    $this->post(route('two-factor.login.store'), ['recovery_code' => $user->recoveryCodes()[0]])->assertRedirect(route('admin.dashboard', absolute: false));
    $this->assertAuthenticatedAs($user);
});
