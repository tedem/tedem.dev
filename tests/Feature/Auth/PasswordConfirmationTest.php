<?php

declare(strict_types=1);

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('confirm password screen can be rendered', function (): void {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->get(route('password.confirm'));

    $response->assertOk();

    $response->assertInertia(fn (Assert $page): Assert => $page
        ->component('auth/confirm-password'),
    );
});

test('password confirmation requires authentication', function (): void {
    $response = $this->get(route('password.confirm'));

    $response->assertRedirect(route('login'));
});

test('a passkey is offered only to an account that has one', function (): void {
    $user = User::factory()->create();
    $offered = fn () => $this->actingAs($user)->get(route('password.confirm'))->inertiaProps('hasPasskeys');

    expect($offered())->toBeFalse();

    $user->passkeys()->forceCreate(['user_id' => $user->id, 'name' => 'Mac', 'credential_id' => 'abc', 'credential' => '{}']);
    expect($offered())->toBeTrue();
});
