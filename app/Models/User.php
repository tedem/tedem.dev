<?php

declare(strict_types=1);

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Override;
use SensitiveParameter;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property bool $is_admin
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
final class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory;

    use Notifiable;
    use PasskeyAuthenticatable;
    use TwoFactorAuthenticatable;

    /**
     * A new account manages nothing until it's made an admin, which `php artisan admin:create`
     * does, even before the model is reloaded with the database default.
     *
     * @var array<string, mixed>
     */
    #[Override]
    protected $attributes = [
        'is_admin' => false,
    ];

    /**
     * Sent once the answer is out: Waiting for the mail server would show, by the time it
     * takes, that the address has an account.
     */
    #[Override]
    public function sendPasswordResetNotification(#[SensitiveParameter] $token): void
    {
        defer(fn () => parent::sendPasswordResetNotification($token));
    }

    /**
     * A new account's goes out after the answer: The account is there, whether it gets through or
     * not. Asked for by whoever is signed in, it says when it couldn't be sent.
     *
     * @throws ValidationException
     */
    #[Override]
    public function sendEmailVerificationNotification(): void
    {
        if (! Auth::check()) {
            defer(fn () => parent::sendEmailVerificationNotification());

            return;
        }

        try {
            parent::sendEmailVerificationNotification();
        } catch (TransportExceptionInterface $transportException) {
            report($transportException);

            throw ValidationException::withMessages(['verification' => "The verification email couldn't be sent. Try again later."]);
        }
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }
}
