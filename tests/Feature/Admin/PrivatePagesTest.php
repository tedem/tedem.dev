<?php

declare(strict_types=1);

use App\Models\User;

/*
 * Admin pages hold readers' email addresses, so the browser's Back button mustn't show them
 * once someone signed out (App\Http\Middleware\KeepAdminPrivate).
 */

test('admin pages are encrypted in the history and kept by no cache', function (): void {
    $response = $this->actingAs(User::factory()->admin()->create())->get(route('admin.comments.index'));

    expect($response->inertiaPage())->toHaveKey('encryptHistory', true)
        ->and($response->headers->get('Cache-Control'))->toContain('no-store');
});

test('pages of the site stay as they are', function (): void {
    $response = $this->get(route('home'));

    expect($response->inertiaPage())->not->toHaveKey('encryptHistory')
        ->and($response->headers->get('Cache-Control'))->not->toContain('no-store');
});

test('signing out throws the key of the history away', function (): void {
    $this->actingAs(User::factory()->admin()->create())->post(route('logout'))->assertRedirect('/');

    expect($this->get('/')->inertiaPage())->toHaveKey('clearHistory', true)
        ->and($this->get('/')->inertiaPage())->not->toHaveKey('clearHistory');
});

test('so does the login page, where a session that ran out leads', function (): void {
    expect($this->get(route('login'))->inertiaPage())->toHaveKey('clearHistory', true);
});

test('and deleting the account', function (): void {
    $this->actingAs(User::factory()->create())
        ->delete(route('admin.profile.destroy'), ['password' => 'password'])
        ->assertRedirect('/');

    expect($this->get('/')->inertiaPage())->toHaveKey('clearHistory', true);
});
