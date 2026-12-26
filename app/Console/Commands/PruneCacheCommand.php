<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Laravel deletes an expired entry of the database cache only when the same key is read again.
 * The form limits are kept there under visitors' IP addresses, and the privacy policy promises
 * that expired ones are gone within a day, so this runs daily (App\Support\DailyCleanup) and on
 * every deploy.
 */
#[Description('Delete expired entries from the database cache')]
#[Signature('cache:prune-expired')]
final class PruneCacheCommand extends Command
{
    public function handle(): int
    {
        /** @var array{driver: string, connection?: string|null, table?: string} $store */
        $store = config('cache.stores.'.config('cache.default'));

        if ($store['driver'] !== 'database') {
            $this->components->info('The cache is not in the database: nothing to delete.');

            return self::SUCCESS;
        }

        $deleted = DB::connection($store['connection'] ?? null)
            ->table($store['table'] ?? 'cache')
            ->where('expiration', '<=', now()->getTimestamp())
            ->delete();

        $this->components->info("Expired entries deleted: {$deleted}.");

        return self::SUCCESS;
    }
}
