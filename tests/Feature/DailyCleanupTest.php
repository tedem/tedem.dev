<?php

declare(strict_types=1);

use App\Support\DailyCleanup;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\File;

/*
 * What the privacy policy says is deleted after a time is deleted, also when nothing else
 * happens on the site (App\Support\DailyCleanup).
 */

beforeEach(function (): void {
    config(['cache.default' => 'database', 'session.driver' => 'database']);
    $this->storage = storage_path();
    $this->folder = sys_get_temp_dir().'/daily-cleanup-'.bin2hex(random_bytes(4));
    File::ensureDirectoryExists($this->folder.'/logs');
    app()->useStoragePath($this->folder);
});

afterEach(function (): void {
    app()->useStoragePath($this->storage);
    File::deleteDirectory($this->folder);
});

test('the first request of a day deletes what is out of date', function (): void {
    $session = fn (string $id, int $minutes): array => ['id' => $id, 'ip_address' => '203.0.113.7', 'payload' => '', 'last_activity' => now()->subMinutes($minutes)->getTimestamp()];
    DB::table('sessions')->insert([$session('old', 121), $session('open', 5)]);
    DB::table('password_reset_tokens')->insert(['email' => 'ada@example.com', 'token' => 'x', 'created_at' => now()->subDay()]);
    Cache::put('contact|day|203.0.113.7', 1, now()->subMinute());
    DB::table('cache')->insert(['key' => 'left-over', 'value' => 'x', 'expiration' => now()->subMinute()->getTimestamp()]);

    foreach ([13, 14] as $days) {
        File::put(storage_path('logs/laravel-'.today()->subDays($days)->toDateString().'.log'), 'x');
    }

    File::put(storage_path('logs/laravel.log'), 'x');

    $this->get('/up')->assertOk();

    expect(DB::table('sessions')->pluck('id')->all())->toBe(['open'])
        ->and(DB::table('password_reset_tokens')->count())->toBe(0)
        ->and(DB::table('cache')->where('key', 'like', '%left-over')->count())->toBe(0)
        ->and(array_map(basename(...), File::glob(storage_path('logs/*'))))
        ->toBe(['laravel-'.today()->subDays(13)->toDateString().'.log', 'laravel.log']);
});

test('it runs once a day', function (): void {
    $old = fn () => DB::table('sessions')->insert(['id' => 'old', 'payload' => '', 'last_activity' => 0]);

    $this->get('/up');
    $old();
    $this->get('/up');
    expect(DB::table('sessions')->where('id', 'old')->exists())->toBeTrue();

    $this->travelTo(today()->addDay()->addMinute());
    $this->get('/up');
    expect(DB::table('sessions')->where('id', 'old')->exists())->toBeFalse();
});

test('one failed task leaves the others their turn', function (): void {
    Exceptions::fake();
    File::put(storage_path('logs/laravel-2020-01-01.log'), 'x');
    DB::statement('drop table password_reset_tokens');

    resolve(DailyCleanup::class)->runOnceToday();

    Exceptions::assertReported(QueryException::class);
    expect(File::exists(storage_path('logs/laravel-2020-01-01.log')))->toBeFalse();
});
