<?php

declare(strict_types=1);

namespace App\Listeners;

use App\Support\PendingSignIn;
use Illuminate\Contracts\Session\Session;
use Laravel\Fortify\Events\TwoFactorAuthenticationChallenged;

/** Notes the password that led to the two-factor code (PendingSignIn). */
final readonly class BindTwoFactorChallenge
{
    public function __construct(private Session $session) {}

    public function handle(TwoFactorAuthenticationChallenged $event): void
    {
        PendingSignIn::bind($this->session, $event->user);
    }
}
