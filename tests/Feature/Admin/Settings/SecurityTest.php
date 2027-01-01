<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

test('security page is displayed', function (): void {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);
    Features::passkeys([
        'confirmPassword' => true,
    ]);

    $user = User::factory()->create();

    $this->actingAs($user)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->get(route('admin.security.edit'))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/settings/security')
            ->where('canManagePasskeys', true)
            ->where('passkeys', [])
            ->where('canManageTwoFactor', true)
            ->where('twoFactorEnabled', false),
        );
});

test('security page requires password confirmation when enabled', function (): void {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    $user = User::factory()->create();

    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $response = $this->actingAs($user)
        ->get(route('admin.security.edit'));

    $response->assertRedirect(route('password.confirm'));
});

test('security page renders without two factor when feature is disabled', function (): void {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    config(['fortify.features' => []]);

    $user = User::factory()->create();

    $this->actingAs($user)
        ->withSession(['auth.password_confirmed_at' => time()])
        ->get(route('admin.security.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/settings/security')
            ->where('canManagePasskeys', false)
            ->where('passkeys', [])
            ->where('canManageTwoFactor', false)
            ->missing('twoFactorEnabled')
            ->missing('requiresConfirmation'),
        );
});

test('password can be updated', function (): void {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('admin.security.edit'))
        ->put(route('admin.user-password.update'), [
            'current_password' => 'password',
            'password' => 'new-password',
            'password_confirmation' => 'new-password',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('admin.security.edit'));

    expect(Hash::check('new-password', $user->refresh()->password))->toBeTrue();
});

test('correct password must be provided to update password', function (): void {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('admin.security.edit'))
        ->put(route('admin.user-password.update'), [
            'current_password' => 'wrong-password',
            'password' => 'new-password',
            'password_confirmation' => 'new-password',
        ]);

    $response
        ->assertSessionHasErrors('current_password')
        ->assertRedirect(route('admin.security.edit'));
});

/**
 * The hash a session keeps of the password it began with (AuthenticateSession).
 *
 * @return array<string, mixed>
 */
function sessionOf(User $user): array
{
    return ['password_hash_web' => Auth::guard('web')->hashPasswordForCookie($user->password)];
}

test('a new password signs out every other session, and not this one', function (): void {
    $user = User::factory()->admin()->create();
    $elsewhere = sessionOf($user);

    $this->actingAs($user)->get(route('admin.profile.edit'))->assertOk();
    $this->put(route('admin.user-password.update'), [
        'current_password' => 'password',
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertSessionHasNoErrors();

    $this->get(route('admin.profile.edit'))->assertOk();

    $this->flushSession();
    $this->actingAs($user->fresh())
        ->withSession($elsewhere)
        ->get(route('admin.profile.edit'))
        ->assertRedirect(route('login'));
    $this->assertGuest();

    // On the site, it's just a visitor again.
    $this->actingAs($user->fresh())->withSession($elsewhere)->get(route('contact'))->assertRedirect(route('contact'));
    $this->get(route('contact'))->assertOk();
    $this->assertGuest();
});

test('a new password gives this session another ID, so a copy of its cookie ends too', function (): void {
    $this->actingAs(User::factory()->admin()->create())->get(route('admin.profile.edit'))->assertOk();

    // Sent back as a browser does, or every request would get a new one.
    $id = session()->getId();
    $this->withCookie(config('session.cookie'), $id)->get(route('admin.profile.edit'))->assertOk();
    expect(session()->getId())->toBe($id);

    $this->put(route('admin.user-password.update'), [
        'current_password' => 'password',
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertSessionHasNoErrors();

    expect(session()->getId())->not->toBe($id)
        ->and(session()->getHandler()->read($id))->toBe('');
});
