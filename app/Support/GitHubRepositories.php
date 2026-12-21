<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * The owner's public GitHub repositories, for the projects page and the home page.
 *
 * They come from GitHub's REST API (config/services.php: github.username, and an optional
 * token for a higher rate limit) and are cached: fresh for an hour, then served while a new
 * copy is fetched after the response, so visitors never wait on GitHub once the cache is
 * warm. If GitHub cannot be reached, the last list that could be fetched is shown instead.
 *
 * Each comes with the address of its social preview image, when one was uploaded
 * (GitHubSocialImages).
 *
 * Forks, archived repositories and the profile repository (the one named after the account,
 * which only holds the profile README) are left out. Newest push first.
 *
 * @phpstan-type Repository array{name: string, description: string|null, url: string, homepage: string|null, language: string|null, stars: int, pushedAt: string|null, image: string|null}
 */
final readonly class GitHubRepositories
{
    public const string CACHE_KEY = 'github.repositories';

    /** The last list GitHub returned, kept with no expiry for when GitHub is down. */
    public const string LAST_KNOWN_KEY = 'github.repositories.last';

    /** Seconds a list counts as fresh, and after which it is no longer served at all. */
    private const array LIFETIME = [3600, 86400];

    public function __construct(private GitHubSocialImages $images) {}

    /**
     * @return list<Repository>
     */
    public function all(): array
    {
        /** @var list<Repository> */
        return Cache::flexible(self::CACHE_KEY, self::LIFETIME, $this->fetch(...));
    }

    /**
     * The newest few, for the home page.
     *
     * @return list<Repository>
     */
    public function latest(int $count): array
    {
        return array_slice($this->all(), 0, $count);
    }

    public function profileUrl(): string
    {
        return 'https://github.com/'.$this->username();
    }

    /**
     * @return list<Repository>
     */
    private function fetch(): array
    {
        try {
            $response = Http::acceptJson()
                ->withHeaders(['X-GitHub-Api-Version' => '2022-11-28'])
                ->when(config('services.github.token'), fn ($request, string $token) => $request->withToken($token))
                ->timeout(5)
                ->get("https://api.github.com/users/{$this->username()}/repos", [
                    'type' => 'owner',
                    'sort' => 'pushed',
                    'per_page' => 100,
                ])
                ->throw();

            /** @var list<array<string, mixed>> $items */
            $items = $response->json();
            $repositories = $this->withImages($this->normalize($items));

            Cache::forever(self::LAST_KNOWN_KEY, $repositories);

            return $repositories;
        } catch (Throwable $throwable) {
            Log::warning('GitHub repositories could not be fetched.', ['exception' => $throwable->getMessage()]);

            /** @var list<Repository> */
            return Cache::get(self::LAST_KNOWN_KEY, []);
        }
    }

    /**
     * @param  list<array<string, mixed>>  $items
     * @return list<Repository>
     */
    private function normalize(array $items): array
    {
        $repositories = [];

        foreach ($items as $item) {
            $name = (string) Arr::get($item, 'name', '');

            if ($name === '' || Arr::get($item, 'fork') || Arr::get($item, 'archived') || Arr::get($item, 'private')
                || strcasecmp($name, $this->username()) === 0) {
                continue;
            }

            $pushedAt = Arr::get($item, 'pushed_at');

            $repositories[] = [
                'name' => $name,
                'description' => $this->text(Arr::get($item, 'description')),
                'url' => (string) Arr::get($item, 'html_url'),
                'homepage' => $this->text(Arr::get($item, 'homepage')),
                'language' => $this->text(Arr::get($item, 'language')),
                'stars' => (int) Arr::get($item, 'stargazers_count', 0),
                'pushedAt' => is_string($pushedAt) ? mb_substr($pushedAt, 0, 10) : null,
                'image' => null,
            ];
        }

        // GitHub sorts by push already; sort again so the order never depends on it.
        usort($repositories, fn (array $a, array $b): int => strcmp((string) $b['pushedAt'], (string) $a['pushedAt']));

        return $repositories;
    }

    /**
     * @param  list<Repository>  $repositories
     * @return list<Repository>
     */
    private function withImages(array $repositories): array
    {
        $files = $this->images->sync($this->username(), array_column($repositories, 'name'));

        return array_map(fn (array $repository): array => [
            ...$repository,
            'image' => isset($files[$repository['name']])
                ? route('repositories.image', ['file' => $files[$repository['name']]], absolute: false)
                : null,
        ], $repositories);
    }

    /** A trimmed string, or null when it is empty or not a string. */
    private function text(mixed $value): ?string
    {
        return is_string($value) && mb_trim($value) !== '' ? mb_trim($value) : null;
    }

    private function username(): string
    {
        return (string) config('services.github.username');
    }
}
