<?php

declare(strict_types=1);

use App\Mail\EmailAddressChanged;
use App\Models\Comment;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;

test('profile page is displayed', function (): void {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->get(route('admin.profile.edit'));

    $response->assertOk();
});

test('profile information can be updated', function (): void {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('admin.profile.update'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'current_password' => 'password',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('admin.profile.edit'));

    $user->refresh();

    expect($user->name)->toBe('Test User')
        ->and($user->email)->toBe('test@example.com')
        ->and($user->email_verified_at)->toBeNull();
});

test('email is stored in lowercase so the user can still log in', function (): void {
    $user = User::factory()->create();

    $this
        ->actingAs($user)
        ->patch(route('admin.profile.update'), [
            'name' => 'Test User',
            'email' => 'Test@Example.com',
            'current_password' => 'password',
        ])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->email)->toBe('test@example.com');

    $this->post(route('logout'));

    $this->post(route('login.store'), [
        'email' => 'Test@Example.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($user);
});

test('another email address takes the password', function (?string $password): void {
    Mail::fake();
    $user = User::factory()->create();

    $this->actingAs($user)
        ->patch(route('admin.profile.update'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'current_password' => $password,
        ])
        ->assertSessionHasErrors('current_password');

    expect($user->fresh()->email)->toBe($user->email);
    Mail::assertNothingOutgoing();
})->with([null, 'wrong-password']);

test('the old address is told about the new one', function (): void {
    Mail::fake();
    $user = User::factory()->create(['email' => 'old@example.com']);

    $this->actingAs($user)->patch(route('admin.profile.update'), [
        'name' => $user->name,
        'email' => 'new@example.com',
        'current_password' => 'password',
    ]);

    Mail::assertQueued(EmailAddressChanged::class, fn (EmailAddressChanged $mail): bool => $mail->hasTo('old@example.com')
        && str_contains($mail->render(), 'new@example.com'));
});

test("a mail that can't be sent doesn't undo the new address", function (): void {
    config([
        'queue.default' => 'sync',
        'mail.default' => 'smtp',
        'mail.mailers.smtp.host' => '127.0.0.1',
        'mail.mailers.smtp.port' => 1,
        'mail.mailers.smtp.timeout' => 1,
    ]);
    $user = User::factory()->create();

    $this->actingAs($user)
        ->patch(route('admin.profile.update'), [
            'name' => $user->name,
            'email' => 'new@example.com',
            'current_password' => 'password',
        ])
        ->assertRedirect(route('admin.profile.edit'))
        ->assertInertiaFlash('toast.type', 'warning');

    expect($user->fresh()->email)->toBe('new@example.com');
});

test('email must be unique regardless of case', function (): void {
    User::factory()->create(['email' => 'taken@example.com']);

    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('admin.profile.edit'))
        ->patch(route('admin.profile.update'), [
            'name' => 'Test User',
            'email' => 'Taken@Example.com',
        ]);

    $response
        ->assertSessionHasErrors('email')
        ->assertRedirect(route('admin.profile.edit'));
});

test('email verification status is unchanged when the email address is unchanged', function (): void {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('admin.profile.update'), [
            'name' => 'Test User',
            'email' => $user->email,
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('admin.profile.edit'));

    expect($user->refresh()->email_verified_at)->not->toBeNull();
});

test('user can delete their account', function (): void {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->delete(route('admin.profile.destroy'), [
            'password' => 'password',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('home'))
        ->assertInertiaFlash('signedOut', true);

    $this->assertGuest();
    expect($user->fresh())->toBeNull();
});

test('deleting the account ends the session', function (): void {
    $this->actingAs(User::factory()->create())->withSession(['left' => 'behind'])->get(route('admin.profile.edit'));
    [$id, $token] = [session()->getId(), session()->token()];

    $this->delete(route('admin.profile.destroy'), ['password' => 'password'])->assertSessionMissing('left');

    expect(session()->getId())->not->toBe($id)
        ->and(session()->token())->not->toBe($token);
});

test('correct password must be provided to delete account', function (): void {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('admin.profile.edit'))
        ->delete(route('admin.profile.destroy'), [
            'password' => 'wrong-password',
        ]);

    $response
        ->assertSessionHasErrors('password')
        ->assertRedirect(route('admin.profile.edit'));

    expect($user->fresh())->not->toBeNull();
});

test('the new address gets a link to verify it', function (): void {
    Notification::fake();
    $user = User::factory()->create();
    $save = fn (string $email) => $this->actingAs($user)->patch(route('admin.profile.update'), ['name' => 'Ada', 'email' => $email, 'current_password' => 'password']);

    $save($user->email);
    Notification::assertNothingSent();

    $save('new@example.com')->assertInertiaFlash('toast.type', 'success');
    Notification::assertSentTo($user, VerifyEmail::class);
});

test('the last admin is told before deleting the account', function (): void {
    $admin = User::factory()->admin()->create();
    $only = fn (User $user) => $this->actingAs($user)->get(route('admin.profile.edit'))->inertiaProps('isOnlyAdmin');

    expect($only($admin))->toBeTrue()
        ->and($only(User::factory()->create()))->toBeFalse();

    User::factory()->admin()->create();
    expect($only($admin))->toBeFalse();
});

test("replies stay the owner's when the account is deleted", function (): void {
    $admin = User::factory()->admin()->create();
    $comment = Comment::factory()->create();
    $this->actingAs($admin)->post(route('admin.comments.reply', $comment), ['body' => 'Thanks!']);

    $this->delete(route('admin.profile.destroy'), ['password' => 'password'])->assertSessionHasNoErrors();

    expect($comment->replies()->sole())->user_id->toBeNull()->isFromOwner()->toBeTrue();
});
