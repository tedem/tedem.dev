<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Settings\ProfileDeleteRequest;
use App\Http\Requests\Admin\Settings\ProfileUpdateRequest;
use App\Mail\EmailAddressChanged;
use App\Models\User;
use Illuminate\Container\Attributes\CurrentUser;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

final class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('admin/settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
            // Without another one, nobody can manage the site: Deleting the account says so first.
            'isOnlyAdmin' => $request->user()?->is_admin === true && User::query()->where('is_admin', true)->count() === 1,
        ]);
    }

    /**
     * Update the user's profile information. Another email address is another way into the
     * account (password resets go there), so it takes the password (ProfileUpdateRequest), and
     * the old address is told. The new one gets a link to verify it: Until then, only this page
     * of the admin opens.
     */
    public function update(ProfileUpdateRequest $request, #[CurrentUser] User $user): RedirectResponse
    {
        $previous = $user->email;

        $user->fill($request->safe()->only(['name', 'email']));

        if ($emailChanged = $user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();

        $toast = ['type' => 'success', 'message' => __('Profile updated.')];

        if ($emailChanged) {
            // The address is saved by now, whether these get through or not. The page waits only for
            // the one it tells about.
            defer(fn () => Mail::to($previous)->send(new EmailAddressChanged($user->email)));

            try {
                $user->sendEmailVerificationNotification();
                $toast['message'] = __('Profile updated. Open the link in the email to your new address to verify it.');
            } catch (ValidationException) {
                $toast = ['type' => 'warning', 'message' => __("Profile updated, but the email to verify your new address couldn't be sent. Send it again from this page.")];
            }
        }

        Inertia::flash('toast', $toast);

        return to_route('admin.profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request, #[CurrentUser] User $user): RedirectResponse
    {
        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        Inertia::clearHistory();
        Inertia::flash('signedOut', true);

        return redirect('/');
    }
}
