<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

/**
 * The owner's GitHub contribution calendar for the last year, the squares on their GitHub
 * profile, for the projects page.
 *
 * It comes from GitHub's GraphQL API, which answers only with a token (config/services.php:
 * github.token; a fine-grained token with no permissions is enough for public data). Without
 * one there is no calendar, and the page leaves it out. Cached like the repositories
 * (GitHubRepositories): fresh for an hour, and the last calendar fetched is kept for when
 * GitHub can't be reached.
 *
 * The days are consecutive, so only the first date is sent, with a count and a level (0 for
 * none, then GitHub's quartiles 1 to 4) for each day: about 2 KB in the page.
 *
 * @phpstan-type Calendar array{total: int, start: string, counts: list<int>, levels: list<int>}
 */
final class GitHubContributions
{
    public const string CACHE_KEY = 'github.contributions';

    /** The last calendar GitHub returned, kept with no expiry for when GitHub is down. */
    public const string LAST_KNOWN_KEY = 'github.contributions.last';

    /** Set after a failed fetch that no earlier calendar stands in for. */
    public const string FAILED_KEY = 'github.contributions.failed';

    /** Seconds before GitHub is asked again after that; visitors don't wait for it until then. */
    private const int RETRY_AFTER = 300;

    /** Seconds a calendar counts as fresh, and after which it's no longer served at all. */
    private const array LIFETIME = [3600, 86400];

    /** GitHub's names for the levels, in order. */
    private const array LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];

    private const string QUERY = <<<'GRAPHQL'
        query ($login: String!) {
          user(login: $login) {
            contributionsCollection {
              contributionCalendar {
                totalContributions
                weeks { contributionDays { date contributionCount contributionLevel } }
              }
            }
          }
        }
        GRAPHQL;

    /**
     * @return Calendar|null
     */
    public function calendar(): ?array
    {
        if (blank(config('services.github.token')) || Cache::has(self::FAILED_KEY)) {
            return null;
        }

        /** @var Calendar|null */
        return Cache::flexible(self::CACHE_KEY, self::LIFETIME, $this->fetch(...));
    }

    /**
     * @return Calendar|null
     */
    private function fetch(): ?array
    {
        try {
            $response = Http::acceptJson()
                ->withToken((string) config('services.github.token'))
                ->timeout(5)
                ->post('https://api.github.com/graphql', [
                    'query' => self::QUERY,
                    'variables' => ['login' => (string) config('services.github.username')],
                ])
                ->throw();

            // GraphQL reports its errors with a 200, so a calendar that isn't there is one too.
            $calendar = $this->normalize($response->json('data.user.contributionsCollection.contributionCalendar'));

            if ($calendar === null) {
                throw new RuntimeException((string) json_encode($response->json('errors')));
            }

            Cache::forever(self::LAST_KNOWN_KEY, $calendar);

            return $calendar;
        } catch (Throwable $throwable) {
            Log::warning("GitHub contributions couldn't be fetched.", ['exception' => $throwable->getMessage()]);

            /** @var Calendar|null $last */
            $last = Cache::get(self::LAST_KNOWN_KEY);

            // The cache takes no calendar for nothing cached, so it has to be told.
            if ($last === null) {
                Cache::put(self::FAILED_KEY, true, self::RETRY_AFTER);
            }

            return $last;
        }
    }

    /**
     * @return Calendar|null
     */
    private function normalize(mixed $calendar): ?array
    {
        if (! is_array($calendar) || ! is_array($weeks = Arr::get($calendar, 'weeks'))) {
            return null;
        }

        $days = Arr::flatten(array_map(fn (mixed $week): array => (array) Arr::get((array) $week, 'contributionDays', []), $weeks), 1);
        $start = Arr::get($days, '0.date');

        if (! is_string($start)) {
            return null;
        }

        $levels = array_flip(self::LEVELS);

        return [
            'total' => (int) Arr::get($calendar, 'totalContributions', 0),
            'start' => $start,
            'counts' => array_values(array_map(fn (mixed $day): int => (int) Arr::get((array) $day, 'contributionCount', 0), $days)),
            'levels' => array_values(array_map(fn (mixed $day): int => $levels[Arr::get((array) $day, 'contributionLevel')] ?? 0, $days)),
        ];
    }
}
