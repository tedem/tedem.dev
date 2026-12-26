<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Support\ServerCertificate;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Date;
use Inertia\Ssr\HttpGateway;

/**
 * /up/server, for a second uptime monitor beside /up: a server error when something is wrong that
 * visitors don't see yet, or don't report. Each line of the answer names one thing.
 */
final class ServerHealthController extends Controller
{
    /** certbot renews well before this, so fewer days mean that it has been failing for a while. */
    public const int CERTIFICATE_DAYS = 10;

    public function __construct(
        private readonly HttpGateway $ssr,
        private readonly ServerCertificate $certificate,
    ) {}

    public function __invoke(): Response
    {
        // A deploy restarts the SSR server, and says itself when that fails.
        $problems = app()->isDownForMaintenance() ? [] : $this->recentProblems();

        return response(
            $problems === [] ? 'OK' : implode("\n", $problems),
            $problems === [] ? 200 : 503,
            ['Content-Type' => 'text/plain'],
        );
    }

    /**
     * Anyone may ask, and the checks can take a few seconds, so an answer is kept: a good one for
     * a minute, a bad one only briefly, or a monitor's second look would find the first one's.
     *
     * @return list<string>
     */
    private function recentProblems(): array
    {
        $kept = Cache::get('server-health');

        if (is_array($kept)) {
            /** @var list<string> $kept */
            return $kept;
        }

        $problems = $this->problems();
        Cache::put('server-health', $problems, $problems === [] ? 60 : 10);

        return $problems;
    }

    /**
     * @return list<string>
     */
    private function problems(): array
    {
        $problems = [];

        if (Config::boolean('inertia.ssr.enabled') && ! $this->ssr->isHealthy()) {
            $problems[] = "The SSR server doesn't answer.";
        }

        $url = Config::string('app.url');
        $host = parse_url($url, PHP_URL_HOST);

        if (is_string($host) && parse_url($url, PHP_URL_SCHEME) === 'https') {
            $expires = $this->certificate->expiresAt($host);

            if (! $expires instanceof \Carbon\CarbonImmutable) {
                $problems[] = "The server's own certificate can't be read.";
            } elseif ($expires->lt(Date::now()->addDays(self::CERTIFICATE_DAYS))) {
                $problems[] = "The server's own certificate expires on ".$expires->format('F j, Y').'.';
            }
        }

        return $problems;
    }
}
