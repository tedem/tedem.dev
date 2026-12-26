<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Session;
use Throwable;

/**
 * Deletes what the privacy policy (resources/js/i18n/legal) says is gone after a time: expired
 * sessions, form limits, and links to reset a password, the hashes of post readers, and old logs.
 * Laravel deletes most of them only when something like them comes along again, which on a quiet
 * site can take weeks.
 *
 * The server has no scheduler, so the first request of a day sets this off once it's answered
 * (App\Http\Middleware\CleanUpDaily); the uptime monitor asks for /up, so there always is one.
 */
final readonly class DailyCleanup
{
    /** Days a log is kept, today included. */
    private const int LOG_DAYS = 14;

    private const string DONE = 'daily-cleanup';

    public function __construct(private PostReads $reads) {}

    public function runOnceToday(): void
    {
        // `has` first: It only reads, and this is asked on every request.
        if (Cache::has(self::DONE) || ! Cache::add(self::DONE, true, now()->endOfDay())) {
            return;
        }

        foreach ([
            fn () => Artisan::call('cache:prune-expired'),
            fn () => Artisan::call('auth:clear-resets'),
            fn () => Session::getHandler()->gc((int) config('session.lifetime') * 60),
            $this->reads->prune(...),
            $this->deleteOldLogs(...),
        ] as $task) {
            try {
                $task();
            } catch (Throwable $throwable) {
                // The others still have their turn.
                report($throwable);
            }
        }
    }

    /** The `daily` log channel keeps 14 files, and a day without a warning has none. */
    private function deleteOldLogs(): void
    {
        $oldest = today()->subDays(self::LOG_DAYS - 1);

        foreach (File::glob(storage_path('logs/laravel-*.log')) as $file) {
            if (preg_match('/-(\d{4}-\d{2}-\d{2})\.log$/', (string) $file, $date) === 1 && Date::parse($date[1])->lt($oldest)) {
                File::delete($file);
            }
        }
    }
}
