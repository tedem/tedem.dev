<?php

declare(strict_types=1);

namespace App\Providers;

use App\Markdown\MarkdownRenderer;
use App\Models\User;
use App\Support\ClientNetwork;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

final class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(
            MarkdownRenderer::class,
            fn (): MarkdownRenderer => new MarkdownRenderer($this->siteHosts()),
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        // Each with a count of its own, by the reader's network: `throttle:10,1` would share one.
        RateLimiter::for('whatsapp', fn (Request $request): Limit => Limit::perMinute(10)->by(ClientNetwork::of($request)));
        RateLimiter::for('reads', fn (Request $request): Limit => Limit::perMinute(30)->by(ClientNetwork::of($request)));

        // Only admins write and publish posts; an account can lose that right (`admin:grant --revoke`).
        Gate::define('manage-posts', fn (User $user): bool => $user->is_admin);
    }

    /**
     * The site's own hosts, with and without "www.", from APP_URL.
     *
     * @return list<non-empty-string>
     */
    private function siteHosts(): array
    {
        $host = parse_url(Config::string('app.url'), PHP_URL_HOST);

        if (! is_string($host) || $host === '') {
            return [];
        }

        $host = Str::chopStart(mb_strtolower($host), 'www.');

        return $host === '' ? [] : [$host, 'www.'.$host];
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    private function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
