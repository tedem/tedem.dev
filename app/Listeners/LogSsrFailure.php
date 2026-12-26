<?php

declare(strict_types=1);

namespace App\Listeners;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Inertia\Ssr\SsrRenderFailed;

/**
 * A page that couldn't be rendered on the server still goes out, only empty until its scripts
 * run, so nobody would notice. Once an hour for each cause, since every visit repeats it.
 */
final class LogSsrFailure
{
    public function handle(SsrRenderFailed $event): void
    {
        $down = $event->type->value === 'connection';
        $cause = $down ? 'connection' : $event->component();

        // The error page comes through here too, also when it's the database, and the cache in
        // it, that is down.
        if (! rescue(fn (): bool => Cache::add('ssr-failed|'.$cause, true, 3600), true, report: false)) {
            return;
        }

        Log::error($down ? "The SSR server doesn't answer: Pages go out without their content." : "A page couldn't be rendered on the server.", [
            'component' => $event->component(),
            'error' => $event->error,
        ]);
    }
}
