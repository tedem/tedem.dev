<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Console\Commands\Concerns\RunsDeploySteps;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Hidden;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use RuntimeException;

/**
 * Assets (client and SSR bundles), database, and caches: everything a new version needs before it
 * can serve requests, once its PHP dependencies are there. deploy:install and deploy:update start
 * it as a process of its own, so an update takes the steps of the version it brings and not of
 * the one it replaces. Not meant to be run by hand.
 */
#[Description('Prepare the code on disk to serve requests (part of deploy:install and deploy:update)')]
#[Hidden]
#[Signature('deploy:build')]
final class DeployBuildCommand extends Command
{
    use RunsDeploySteps;

    public function handle(): int
    {
        if ($this->refusesLocally()) {
            return self::FAILURE;
        }

        try {
            $this->build();
            $this->restartSsr();
        } catch (RuntimeException $runtimeException) {
            $this->components->error($runtimeException->getMessage());

            return self::FAILURE;
        }

        return self::SUCCESS;
    }

    private function build(): void
    {
        $this->step('Installing Node dependencies', ['npm', 'ci', '--no-audit', '--no-fund']);
        // Migrations read the new code's config, not the previous version's cached one.
        $this->step('Clearing cached config', ['php', 'artisan', 'config:clear']);
        $this->step('Running migrations', ['php', 'artisan', 'migrate', '--force']);
        // Before the build: Wayfinder reads the routes during it and must not see a stale route cache.
        // What the app itself cached stays (GitHub's lists, form limits), or the
        // first visitors would wait on GitHub after every deploy. So a release that changes the
        // shape of a cached value also changes its key.
        $this->step('Clearing cached routes, views, and events', ['php', 'artisan', 'optimize:clear', '--except=cache']);
        $this->step('Deleting expired cache entries', ['php', 'artisan', 'cache:prune-expired']);
        $this->step('Building assets', ['npm', 'run', 'build:ssr']);
        $this->step('Caching config, routes, and views', ['php', 'artisan', 'optimize']);
    }

    /**
     * Stops the SSR server so systemd starts it again with the new bundle. Not an error
     * when none is running (inertia:stop-ssr exits 1 then).
     */
    private function restartSsr(): void
    {
        $this->step('Restarting the SSR server', ['php', 'artisan', 'inertia:stop-ssr'], mayFail: true);
    }
}
