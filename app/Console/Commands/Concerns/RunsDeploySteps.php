<?php

declare(strict_types=1);

namespace App\Console\Commands\Concerns;

use Illuminate\Process\Exceptions\ProcessTimedOutException;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\Process;
use RuntimeException;

/**
 * Shell steps shared by the deploy commands. Each step runs in the project
 * root as its own process, so Artisan steps load the code on disk at that moment (the
 * freshly pulled code during an update), not the code the deploy command started with.
 */
trait RunsDeploySteps
{
    /** Seconds one step may take; the slow ones are Composer, npm, and the asset build. */
    private const int STEP_TIMEOUT = 900;

    /**
     * The deploy commands rewrite the working copy (`git reset --hard`, `composer install
     * --no-dev`), so they refuse to run on a development machine.
     */
    private function refusesLocally(): bool
    {
        if (! app()->isLocal()) {
            return false;
        }

        $this->components->error('APP_ENV is local: Deploy commands only run on the server.');

        return true;
    }

    private function installPhpDependencies(): void
    {
        $this->step('Installing PHP dependencies', ['composer', 'install', '--no-dev', '--optimize-autoloader', '--no-interaction', '--no-progress']);
    }

    /** The rest, by the code that is on disk now (DeployBuildCommand). Each of its steps has its own limit. */
    private function buildInNewProcess(): void
    {
        $this->step('Preparing the new version', ['php', 'artisan', 'deploy:build'], timeout: null);
    }

    /**
     * Runs one step, streams its output, and says whether it worked. Throws when it fails or
     * takes too long, unless `mayFail`.
     *
     * @param  list<string>  $command
     */
    private function step(string $title, array $command, bool $mayFail = false, ?int $timeout = self::STEP_TIMEOUT): bool
    {
        $this->components->info($title);

        try {
            $result = $this->process($timeout)->run($command, function (string $type, string $output): void {
                $this->output->write($output);
            });
        } catch (ProcessTimedOutException $processTimedOutException) {
            return $mayFail ? false : throw $processTimedOutException;
        }

        if ($result->failed() && ! $mayFail) {
            throw new RuntimeException(sprintf('[%s] failed with exit code %d.', implode(' ', $command), $result->exitCode()));
        }

        return $result->successful();
    }

    /**
     * Runs a command without showing what it prints.
     *
     * @param  list<string>  $command
     */
    private function succeeds(array $command): bool
    {
        return $this->process(self::STEP_TIMEOUT)->run($command)->successful();
    }

    private function process(?int $timeout): PendingProcess
    {
        $process = Process::path(base_path())
            // A process inherits what this one read from .env, and that wins over the file. Before
            // the first key is made that's an empty one, which `optimize` would then cache.
            ->env(['APP_KEY' => false]);

        return $timeout === null ? $process->forever() : $process->timeout($timeout);
    }
}
