<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Support\DailyCleanup;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Sets off DailyCleanup, once the visitor has their answer. */
final readonly class CleanUpDaily
{
    public function __construct(private DailyCleanup $cleanup) {}

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        return $next($request);
    }

    public function terminate(Request $request, Response $response): void
    {
        // During maintenance the tables may be missing, and a failed page may mean that the
        // database is: The next request tries again.
        if (app()->isDownForMaintenance() || $response->isServerError()) {
            return;
        }

        rescue(fn () => $this->cleanup->runOnceToday(), report: false);
    }
}
