<?php

declare(strict_types=1);

use Illuminate\Process\Exceptions\ProcessTimedOutException;
use Illuminate\Process\PendingProcess;
use Illuminate\Process\ProcessResult;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Sleep;
use Symfony\Component\Process\Exception\ProcessTimedOutException as SymfonyTimeout;
use Symfony\Component\Process\Process as SymfonyProcess;

/*
 * The deploy commands only run other programs, so the tests fake them and
 * check what runs, in which order, and what happens when one fails.
 *
 * Stray processes are blocked: These commands run `git reset --hard` and
 * `composer install --no-dev`, which must never reach the real working copy.
 */

beforeEach(function (): void {
    Process::preventStrayProcesses();
    Sleep::fake(syncWithCarbon: true);
    useEnvironmentFile("APP_KEY=base64:abc=\n");
});

afterEach(function (): void {
    File::deleteDirectory(storage_path('framework/testing/deploy'));
});

/** Has the app read its .env from a folder of the tests, and returns the file's path. */
function useEnvironmentFile(string $content): string
{
    $folder = storage_path('framework/testing/deploy');
    File::ensureDirectoryExists($folder);
    File::put($folder.'/.env', $content);
    app()->useEnvironmentPath($folder)->loadEnvironmentFrom('.env');

    return $folder.'/.env';
}

/**
 * Fakes every process and records each command line ("npm run build:ssr") in order. The
 * listed commands fail with exit code 1; everything else succeeds. Matched on the joined
 * arguments, since Laravel's own patterns see the shell-escaped command line.
 *
 * @param  list<string>  $failing
 */
function fakeProcesses(array $failing = []): void
{
    ranCommands(reset: true);

    Process::fake(function (PendingProcess $process) use ($failing) {
        $command = is_array($process->command) ? implode(' ', $process->command) : (string) $process->command;
        ranCommands($command);

        return Process::result(exitCode: in_array($command, $failing, true) ? 1 : 0);
    });
}

/**
 * The commands the fake has run so far; with an argument, records one more.
 *
 * @return list<string>
 */
function ranCommands(?string $command = null, bool $reset = false): array
{
    static $commands = [];

    if ($reset) {
        $commands = [];
    }

    if ($command !== null) {
        $commands[] = $command;
    }

    return $commands;
}

test('an update fetches, goes down, builds, and comes back up', function (): void {
    fakeProcesses();

    $this->artisan('deploy:update')->assertSuccessful();

    expect(array_slice(ranCommands(), 0, 6))->toBe([
        'git fetch --prune origin main',
        'php artisan down --render=maintenance --retry=60 --refresh=15',
        'git reset --hard origin/main',
        'composer install --no-dev --optimize-autoloader --no-interaction --no-progress',
        'php artisan deploy:build',
        'php artisan up',
    ]);
});

test('the build prepares the version on disk and restarts the SSR server', function (): void {
    fakeProcesses();

    $this->artisan('deploy:build')->assertSuccessful();

    expect(ranCommands())->toBe([
        'npm ci --no-audit --no-fund',
        'php artisan config:clear',
        'php artisan migrate --force',
        'php artisan optimize:clear --except=cache',
        'php artisan cache:prune-expired',
        'npm run build:ssr',
        'php artisan optimize',
        'php artisan inertia:stop-ssr',
        'php artisan inertia:check-ssr',
    ]);
});

test('a failed fetch leaves the site up and untouched', function (): void {
    fakeProcesses(['git fetch --prune origin main']);

    $this->artisan('deploy:update')->assertFailed();

    expect(ranCommands())->toBe(['git fetch --prune origin main']);
});

test('a failed step after going down keeps the site in maintenance mode', function (): void {
    fakeProcesses(['php artisan deploy:build', 'npm run build:ssr']);

    $this->artisan('deploy:update')
        ->expectsOutputToContain('still in maintenance mode')
        ->assertFailed();

    expect(ranCommands())->not->toContain('php artisan up');

    $this->artisan('deploy:build')->assertFailed();

    expect(ranCommands())->not->toContain('php artisan optimize');
});

test('no running SSR server does not fail the deploy', function (): void {
    fakeProcesses(['php artisan inertia:stop-ssr']);

    $this->artisan('deploy:build')->expectsOutputToContain('No SSR server was stopped')->assertSuccessful();

    expect(ranCommands())->not->toContain('php artisan inertia:check-ssr');
});

test('an SSR server that hangs does not stop the deploy', function (): void {
    Process::fake(function (PendingProcess $process) {
        if (in_array('inertia:stop-ssr', (array) $process->command, true)) {
            expect($process->timeout)->toBe(10);

            $hung = new SymfonyProcess(['php']);

            throw new ProcessTimedOutException(new SymfonyTimeout($hung, SymfonyTimeout::TYPE_GENERAL), new ProcessResult($hung));
        }

        return Process::result();
    });

    $this->artisan('deploy:build')->expectsOutputToContain('it is down or hangs')->assertSuccessful();
});

test('the build waits for the SSR server, but not forever', function (): void {
    fakeProcesses(['php artisan inertia:check-ssr']);

    $this->artisan('deploy:build')->expectsOutputToContain("didn't come back")->assertSuccessful();

    expect(array_count_values(ranCommands())['php artisan inertia:check-ssr'])->toBe(30);
    Sleep::assertSleptTimes(30);
});

test('another branch can be deployed', function (): void {
    fakeProcesses();

    $this->artisan('deploy:update', ['--branch' => 'release'])->assertSuccessful();

    expect(ranCommands())->toContain('git fetch --prune origin release')
        ->toContain('git reset --hard origin/release');
});

test('install builds without generating a key that exists', function (): void {
    fakeProcesses();
    // What an earlier try cached doesn't count.
    config(['app.key' => '']);
    useEnvironmentFile("APP_NAME=tedem\nAPP_KEY=base64:abc=\n");

    $this->artisan('deploy:install')->assertSuccessful();

    expect(ranCommands())->toBe([
        'php artisan config:clear',
        'composer install --no-dev --optimize-autoloader --no-interaction --no-progress',
        'php artisan deploy:build',
    ]);
});

test("a deploy leaves the app's own cache alone", function (): void {
    fakeProcesses();

    $this->artisan('deploy:update')->assertSuccessful();

    expect(ranCommands())->not->toContain('php artisan optimize:clear')
        ->not->toContain('php artisan cache:clear');

    // The real command, so a change of its options in the framework shows.
    Cache::put('kept', 'yes');
    $this->artisan('optimize:clear', ['--except' => 'cache'])->assertSuccessful();
    expect(Cache::get('kept'))->toBe('yes');
});

test('install generates the app key when there is none', function (): void {
    $file = useEnvironmentFile("APP_KEY=\n");
    $inherited = [];
    Process::fake(function (PendingProcess $process) use ($file, &$inherited) {
        $inherited[] = $process->environment['APP_KEY'] ?? 'inherited';

        if (in_array('key:generate', (array) $process->command, true)) {
            File::put($file, "APP_KEY=base64:abc=\n");
        }

        return Process::result();
    });

    $this->artisan('deploy:install')->assertSuccessful();

    // None of them gets the empty key this process started with.
    expect($inherited)->toBe([false, false, false, false]);
});

test('install stops when .env has no line for the key', function (): void {
    fakeProcesses();
    useEnvironmentFile("APP_NAME=tedem\n");

    $this->artisan('deploy:install')->expectsOutputToContain('No APP_KEY line in .env')->assertFailed();

    expect(ranCommands())->not->toContain('php artisan deploy:build');
});

test('deploy commands refuse to run on a development machine', function (string $command): void {
    fakeProcesses();
    app()->detectEnvironment(fn (): string => 'local');

    $this->artisan($command)->expectsOutputToContain('only run on the server')->assertFailed();

    Process::assertNothingRan();
})->with(['deploy:update', 'deploy:install', 'deploy:build']);

test('expired cache entries are deleted, and the others stay', function (): void {
    config(['cache.default' => 'database']);
    Cache::put('contact|day|203.0.113.7', 1, 60);
    Cache::put('github.repositories', 'list', 86400);
    Cache::forever('kept', 'yes');

    $this->travel(5)->minutes();
    $this->artisan('cache:prune-expired')->assertSuccessful();

    expect(DB::table('cache')->pluck('key')->implode(' '))
        ->not->toContain('contact|day')
        ->toContain('github.repositories')
        ->toContain('kept');
});
