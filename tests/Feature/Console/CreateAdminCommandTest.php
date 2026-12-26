<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('it creates a verified admin account', function (): void {
    $this->artisan('admin:create')
        ->expectsQuestion('Name', 'Owner')
        ->expectsQuestion('Email address', 'owner@example.com')
        ->expectsQuestion('Password', 'a-long-password')
        ->expectsQuestion('Password again', 'a-long-password')
        ->expectsOutputToContain('Created the admin account owner@example.com')
        ->assertSuccessful();

    $user = User::query()->where('email', 'owner@example.com')->sole();

    expect($user->name)->toBe('Owner')
        ->and($user->is_admin)->toBeTrue()
        ->and($user->hasVerifiedEmail())->toBeTrue()
        ->and(Hash::check('a-long-password', $user->password))->toBeTrue();
});

test('name and email can be given as options', function (): void {
    $this->artisan('admin:create', ['--name' => 'Owner', '--email' => 'owner@example.com'])
        ->expectsQuestion('Password', 'a-long-password')
        ->expectsQuestion('Password again', 'a-long-password')
        ->assertSuccessful();

    expect(User::query()->where('email', 'owner@example.com')->exists())->toBeTrue();
});

test("it refuses passwords that don't match", function (): void {
    $this->artisan('admin:create', ['--name' => 'Owner', '--email' => 'owner@example.com'])
        ->expectsQuestion('Password', 'a-long-password')
        ->expectsQuestion('Password again', 'another-password')
        ->assertFailed();

    expect(User::query()->count())->toBe(0);
});

test('it refuses an email that already has an account', function (): void {
    User::factory()->create(['email' => 'owner@example.com']);

    $this->artisan('admin:create', ['--name' => 'Owner', '--email' => 'owner@example.com'])
        ->expectsQuestion('Password', 'a-long-password')
        ->expectsQuestion('Password again', 'a-long-password')
        ->assertFailed();

    expect(User::query()->count())->toBe(1);
});

test('an address in capitals can sign in', function (): void {
    $this->artisan('admin:create', ['--name' => 'Owner', '--email' => 'Owner@Example.com'])
        ->expectsQuestion('Password', 'a-long-password')
        ->expectsQuestion('Password again', 'a-long-password')
        ->assertSuccessful();

    $this->post(route('login.store'), ['email' => 'Owner@Example.com', 'password' => 'a-long-password']);
    $this->assertAuthenticated();
});
