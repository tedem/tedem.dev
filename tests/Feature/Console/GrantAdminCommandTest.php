<?php

declare(strict_types=1);

use App\Models\User;

test('it grants and revokes admin rights', function (): void {
    $user = User::factory()->create(['email' => 'owner@example.com']);

    $this->artisan('admin:grant', ['email' => 'owner@example.com'])->assertSuccessful();
    expect($user->refresh()->is_admin)->toBeTrue();

    $this->artisan('admin:grant', ['email' => 'owner@example.com', '--revoke' => true])->assertSuccessful();
    expect($user->refresh()->is_admin)->toBeFalse();
});

test('granting verifies the email address, and revoking leaves it verified', function (): void {
    $user = User::factory()->unverified()->create(['email' => 'owner@example.com']);

    $this->artisan('admin:grant', ['email' => 'owner@example.com'])
        ->expectsOutputToContain('Marked owner@example.com as verified.')
        ->assertSuccessful();
    expect($user->refresh()->hasVerifiedEmail())->toBeTrue();

    $this->artisan('admin:grant', ['email' => 'owner@example.com', '--revoke' => true])->assertSuccessful();
    expect($user->refresh()->hasVerifiedEmail())->toBeTrue();
});

test("revoking doesn't verify an unverified email address", function (): void {
    $user = User::factory()->unverified()->create(['email' => 'reader@example.com', 'is_admin' => true]);

    $this->artisan('admin:grant', ['email' => 'reader@example.com', '--revoke' => true])->assertSuccessful();
    expect($user->refresh()->hasVerifiedEmail())->toBeFalse();
});

test('it fails for an unknown email', function (): void {
    $this->artisan('admin:grant', ['email' => 'nobody@example.com'])->assertFailed();
});

test("new accounts aren't admins", function (): void {
    expect(User::factory()->create()->is_admin)->toBeFalse();
});

test('it finds an address whatever its case', function (): void {
    $user = User::factory()->create(['email' => 'Owner@example.com']);

    $this->artisan('admin:grant', ['email' => 'owner@Example.com'])->assertSuccessful();
    expect($user->refresh()->is_admin)->toBeTrue();
});

test('of two addresses that differ in case it takes the one that can sign in', function (): void {
    $old = User::factory()->create(['email' => 'Owner@example.com']);
    $used = User::factory()->create(['email' => 'owner@example.com']);

    $this->artisan('admin:grant', ['email' => 'Owner@example.com'])->assertSuccessful();

    expect($old->refresh()->is_admin)->toBeFalse()
        ->and($used->refresh()->is_admin)->toBeTrue();
});
