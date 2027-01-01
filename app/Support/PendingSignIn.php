<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\User;
use Illuminate\Contracts\Session\Session;
use Illuminate\Support\Facades\Auth;

/**
 * A sign-in whose password was right and whose two-factor code is still to come. Nobody is signed
 * in yet, so AuthenticateSession (bootstrap/app.php) doesn't see when the password is changed
 * meanwhile. So the session keeps which password it was, beside Fortify's own `login.id`.
 */
final class PendingSignIn
{
    private const string PASSWORD = 'login.password';

    public static function bind(Session $session, User $user): void
    {
        $session->put(self::PASSWORD, self::mark($user));
    }

    /** Which password it began with, for a limit that starts anew with a new one. */
    public static function password(Session $session): string
    {
        $mark = $session->get(self::PASSWORD);

        return is_string($mark) ? $mark : '';
    }

    /** Ends it, so that the password is asked for again, when it began with another one. */
    public static function endIfOutdated(Session $session): void
    {
        if (! $session->has('login.id')) {
            return;
        }

        $user = User::query()->whereKey($session->get('login.id'))->first();
        $mark = $session->get(self::PASSWORD);

        if ($user === null || ! is_string($mark) || ! hash_equals(self::mark($user), $mark)) {
            $session->forget('login');
        }
    }

    /** Stands for the password's hash, without being it. */
    private static function mark(User $user): string
    {
        return Auth::guard('web')->hashPasswordForCookie($user->password);
    }
}
