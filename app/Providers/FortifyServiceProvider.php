<?php

declare(strict_types=1);

namespace App\Providers;

use App\Actions\Fortify\ResetUserPassword;
use App\Http\Responses\FailedPasswordReset;
use App\Http\Responses\LogoutResponse;
use App\Http\Responses\PasswordResetLinkAnswer;
use App\Support\ClientNetwork;
use App\Support\LoginAttempts;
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
        RateLimiter::for('two-factor', fn (Request $request) => Limit::perMinute(5)->by($request->session()->get('login.id')));

        RateLimiter::for('login', function (Request $request) {
            // Anything but a text is refused later, by the form's validation.
            $username = is_string($request->input(Fortify::username())) ? $request->input(Fortify::username()) : '';
            $throttleKey = Str::transliterate(Str::lower($username).'|'.ClientNetwork::of($request));

            return Limit::perMinute(5)->by($throttleKey);
        });

        // The password broker already waits between links for one address; this caps how
        // many addresses one IP can try.
        RateLimiter::for('password-reset', fn (Request $request): Limit => Limit::perMinute(5)->by(ClientNetwork::of($request)));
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
