<?php

declare(strict_types=1);

namespace App\Providers;

use App\Actions\Fortify\ResetUserPassword;
use App\Http\Responses\FailedPasswordReset;
use App\Http\Responses\LogoutResponse;
use App\Http\Responses\PasswordResetLinkAnswer;
use App\Support\ClientNetwork;
use App\Support\LoginAttempts;
use App\Support\PendingSignIn;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;
use Laravel\Fortify\Contracts\FailedPasswordResetResponse;
use Laravel\Fortify\Contracts\LogoutResponse as LogoutResponseContract;
use Laravel\Fortify\Contracts\SuccessfulPasswordResetLinkRequestResponse;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;
use Laravel\Fortify\LoginRateLimiter;

final class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(SuccessfulPasswordResetLinkRequestResponse::class, PasswordResetLinkAnswer::class);
        $this->app->bind(FailedPasswordResetLinkRequestResponse::class, PasswordResetLinkAnswer::class);
        $this->app->bind(FailedPasswordResetResponse::class, FailedPasswordReset::class);
        $this->app->singleton(LogoutResponseContract::class, LogoutResponse::class);
        $this->app->bind(LoginRateLimiter::class, LoginAttempts::class);

        // As in routes/admin.php, for the one route with an ID that a package registers.
        Route::pattern('passkey', '[0-9]{1,18}');
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::loginView(function (Request $request): Response {
            // Whoever gets here is signed out, also when the session just ran out.
            Inertia::clearHistory();

            return Inertia::render('auth/login', [
                'canResetPassword' => Features::enabled(Features::resetPasswords()),
                'status' => $request->session()->get('status'),
            ]);
        });

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => is_string($request->query('email')) ? $request->query('email') : null,
            'token' => $request->route('token'),
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::verifyEmailView(fn (Request $request) => Inertia::render('auth/verify-email', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));

        Fortify::confirmPasswordView(fn (Request $request) => Inertia::render('auth/confirm-password', [
            'hasPasskeys' => Features::canManagePasskeys() && $request->user()?->passkeys()->exists() === true,
        ]));
    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        // By account. The limit of a day is what keeps someone who knows the password from guessing
        // a code: Five a minute alone would get them there within weeks. It counts for one password,
        // so a new one lets the owner in at once, whoever used up the tries of the old one.
        RateLimiter::for('two-factor', function (Request $request): array {
            $account = $request->session()->get('login.id');

            return [Limit::perMinute(5)->by('minute|'.$account), Limit::perDay(50)->by('day|'.$account.'|'.PendingSignIn::password($request->session()))];
        });

        RateLimiter::for('login', function (Request $request): array {
            // Anything but a text is refused later, by the form's validation.
            $username = is_string($request->input(Fortify::username())) ? $request->input(Fortify::username()) : '';
            $account = Str::transliterate(Str::lower($username));

            return [
                Limit::perMinute(5)->by($account.'|'.ClientNetwork::of($request)),
                // Whoever has many IPv6 networks doesn't get five tries from each.
                Limit::perMinute(25)->by('wider|'.$account.'|'.ClientNetwork::wider($request)),
            ];
        });

        // The password broker already waits between links for one address. This caps how many
        // addresses one network can try, and how many links one address gets in a day: Each new
        // one ends the one before. It counts every address, so it doesn't tell who has an account.
        // Someone else can use up the links of an address, which then gets none until the next day:
        // Signing in still works, and deploy/README.md ("Troubleshooting") says how to lift it.
        RateLimiter::for('password-reset', function (Request $request): array {
            $network = ClientNetwork::of($request);
            $email = is_string($request->input('email')) ? Str::lower($request->input('email')) : '';

            return [
                Limit::perMinute(5)->by('minute|'.$network),
                Limit::perDay(10)->by('day|'.$network),
                Limit::perDay(20)->by('address|'.hash('xxh128', $email)),
            ];
        });
        RateLimiter::for('new-password', fn (Request $request): Limit => Limit::perMinute(5)->by(ClientNetwork::of($request)));

        // By account: A stolen session can try from anywhere.
        RateLimiter::for('password-confirmation', fn (Request $request): Limit => Limit::perMinute(6)->by((string) $request->user()?->id));

        RateLimiter::for('passkeys', function (Request $request) {
            $credential = $request->input('credential.id');

            return Limit::perMinute(10)->by(
                (is_string($credential) && $credential !== '' ? $credential : $request->session()->getId()).'|'.ClientNetwork::of($request),
            );
        });
    }
}
