<?php

declare(strict_types=1);

namespace App\Providers;

use App\Markdown\MarkdownRenderer;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Events\DiagnosingHealth;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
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

        // /up, which the uptime monitor asks, says "down" when the database is.
        Event::listen(fn (DiagnosingHealth $event): array => DB::select('select 1'));

        // Only admins write and publish posts; registration can be open, so this isn't every user.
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
