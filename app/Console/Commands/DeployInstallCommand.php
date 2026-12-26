<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Console\Commands\Concerns\RunsDeploySteps;
use Dotenv\Dotenv;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use RuntimeException;

/**
 * First-time setup on the server, after cloning the repository, writing .env, and running
 * `composer install` once (Artisan needs vendor/ to start). Safe to run again: It only
 * generates an app key when there is none. See deploy/README.md.
 */
#[Description('Set the application up on the server for the first time')]
#[Signature('deploy:install')]
final class DeployInstallCommand extends Command
{
    use RunsDeploySteps;

    public function handle(): int
    {
        if ($this->refusesLocally()) {
            return self::FAILURE;
        }

        if (! file_exists(app()->environmentFilePath())) {
            $this->components->error('No .env file. Copy deploy/.env.production.example to .env and fill it in first.');

            return self::FAILURE;
        }

        try {
            // First: A config cached earlier may hold another key than .env, or none.
            $this->step('Clearing cached config', ['php', 'artisan', 'config:clear']);

            if (! $this->hasAppKey()) {
                $this->step('Generating the application key', ['php', 'artisan', 'key:generate', '--force']);

                // It ends without an error when it finds no line to fill in.
                if (! $this->hasAppKey()) {
                    throw new RuntimeException('No APP_KEY line in .env: Add "APP_KEY=" to it and run this again.');
                }
            }

            $this->step('Linking public storage', ['php', 'artisan', 'storage:link']);
            $this->build();
            $this->restartSsr();
        } catch (RuntimeException $runtimeException) {
            $this->components->error($runtimeException->getMessage());

            return self::FAILURE;
        }

        $this->components->success('Installed. Later versions go out with deploy:update.');

        return self::SUCCESS;
    }

    /**
     * Asks the file and not the config, which has what was in it when this command started.
     *
     * @phpstan-impure A step may have written the key since the last call.
     */
    private function hasAppKey(): bool
    {
        return filled(Dotenv::parse((string) file_get_contents(app()->environmentFilePath()))['APP_KEY'] ?? null);
    }
}
