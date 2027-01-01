<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

/**
 * How often one sender (ClientNetwork) may send a form of the site. Going over is a validation
 * error on the `form` key, not a 429 response, so the visitor stays on the page.
 *
 * Each try is counted first and judged by the number it got: Looked up before it's counted, many
 * tries at the same moment would all still find room.
 */
final class SenderLimit
{
    /** How many times as much a wider IPv6 network may send, as many people can share one. */
    private const int WIDER = 5;

    /**
     * @param  array<string, array{0: int, 1: int}>  $limits  window => [max attempts, seconds], the shortest first
     */
    public static function check(string $form, Request $request, array $limits): void
    {
        $network = ClientNetwork::of($request);
        $wider = ClientNetwork::wider($request);

        foreach ($limits as $window => [$max, $seconds]) {
            if (! self::take("{$form}|{$window}|{$network}", $max, $seconds)
                || ($wider !== $network && ! self::take("{$form}|{$window}|{$wider}", $max * self::WIDER, $seconds))) {
                throw ValidationException::withMessages(['form' => 'throttled']);
            }
        }
    }

    /**
     * Counts one try against what the form takes in a day from everyone together, and returns whether
     * it's still within the limit. The first one over it is logged: Until the day is over, the form
     * is closed to everyone.
     */
    public static function everyone(string $form, int $max): bool
    {
        $count = RateLimiter::hit("{$form}|everyone", 86400);

        if ($count === $max + 1) {
            Log::warning('A form reached its limit for the day.', ['form' => $form, 'limit' => $max]);
        }

        return $count <= $max;
    }

    /** Counts one try, and returns whether it's still within the limit. */
    public static function take(string $key, int $max, int $seconds): bool
    {
        return RateLimiter::hit($key, $seconds) <= $max;
    }
}
