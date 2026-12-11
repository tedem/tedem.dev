<?php

declare(strict_types=1);

use App\Support\GitHubContributions;
use App\Support\GitHubRepositories;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;

/**
 * A repository as GitHub's API returns it, with only the fields the site reads.
 *
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function githubRepository(string $name, array $overrides = []): array
{
    return [
        'name' => $name,
        'description' => "About {$name}",
        'html_url' => "https://github.com/tedem/{$name}",
        'homepage' => '',
        'language' => 'PHP',
        'stargazers_count' => 3,
        'pushed_at' => '2026-11-20T10:00:00Z',
        'fork' => false,
        'archived' => false,
        'private' => false,
        ...$overrides,
    ];
}

beforeEach(function (): void {
    config(['services.github.username' => 'tedem', 'services.github.token' => null]);
});

test('the projects page lists public repositories, newest push first', function (): void {
    Http::fake(['api.github.com/*' => Http::response([
        githubRepository('older', ['pushed_at' => '2026-10-01T00:00:00Z', 'description' => '  ', 'language' => null]),
        githubRepository('forked', ['fork' => true]),
        githubRepository('archived', ['archived' => true]),
        githubRepository('tedem'),
        githubRepository('newer', ['pushed_at' => '2026-12-01T08:00:00Z', 'homepage' => 'https://example.com']),
    ])]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('site/projects')
            ->where('githubUrl', 'https://github.com/tedem')
            ->has('repositories', 2)
            ->where('repositories.0', [
                'name' => 'newer',
                'description' => 'About newer',
                'url' => 'https://github.com/tedem/newer',
                'homepage' => 'https://example.com',
                'language' => 'PHP',
                'stars' => 3,
                'pushedAt' => '2026-12-01',
            ])
            ->where('repositories.1.name', 'older')
            ->where('repositories.1.description', null)
            ->where('repositories.1.language', null)
            ->where('repositories.1.homepage', null));

    Http::assertSent(fn (Request $request): bool => str_starts_with($request->url(), 'https://api.github.com/users/tedem/repos')
        && $request['type'] === 'owner'
        && ! $request->hasHeader('Authorization'));
});

test('GitHub is asked once, then the cached list is served', function (): void {
    Http::fake(['api.github.com/*' => Http::response([githubRepository('cached')])]);

    $this->get(route('projects'))->assertOk();
    $this->get(route('en.projects'))->assertOk();
    $this->get(route('home'))->assertOk();

    Http::assertSentCount(1);
});

test('a token is sent when one is set', function (): void {
    config(['services.github.token' => 'secret-token']);
    Http::fake(['api.github.com/*' => Http::response([])]);

    $this->get(route('projects'))->assertOk();

    Http::assertSent(fn (Request $request): bool => $request->hasHeader('Authorization', 'Bearer secret-token'));
});

test('when GitHub is down the last list it returned is shown', function (): void {
    Cache::forever(GitHubRepositories::LAST_KNOWN_KEY, [[
        'name' => 'remembered',
        'description' => null,
        'url' => 'https://github.com/tedem/remembered',
        'homepage' => null,
        'language' => 'Go',
        'stars' => 0,
        'pushedAt' => '2026-11-01',
    ]]);
    Http::fake(['api.github.com/*' => Http::response(['message' => 'API rate limit exceeded'], 403)]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->where('repositories.0.name', 'remembered'));
});

test('the page still opens when GitHub has never answered', function (): void {
    Http::fake(['api.github.com/*' => Http::failedConnection()]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->where('repositories', []));
});

test('the home page shows the two newest repositories', function (): void {
    Http::fake(['api.github.com/*' => Http::response([
        githubRepository('first', ['pushed_at' => '2026-12-03T00:00:00Z']),
        githubRepository('second', ['pushed_at' => '2026-12-02T00:00:00Z']),
        githubRepository('third', ['pushed_at' => '2026-12-01T00:00:00Z']),
        githubRepository('fourth', ['pushed_at' => '2026-11-30T00:00:00Z']),
    ])]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->has('repositories', 2)
            ->where('repositories.0.name', 'first')
            ->where('repositories.1.name', 'second'));
});

/**
 * A contribution calendar as GitHub's GraphQL API returns it: two weeks, the first starting
 * on a Wednesday.
 *
 * @return array<string, mixed>
 */
function githubCalendar(): array
{
    $day = fn (string $date, int $count, string $level): array => ['date' => $date, 'contributionCount' => $count, 'contributionLevel' => $level];

    return ['data' => ['user' => ['contributionsCollection' => ['contributionCalendar' => [
        'totalContributions' => 12,
        'weeks' => [
            ['contributionDays' => [
                $day('2025-12-10', 0, 'NONE'),
                $day('2025-12-11', 1, 'FIRST_QUARTILE'),
                $day('2025-12-12', 2, 'SECOND_QUARTILE'),
                $day('2025-12-13', 0, 'NONE'),
            ]],
            ['contributionDays' => [
                $day('2025-12-14', 9, 'FOURTH_QUARTILE'),
                $day('2025-12-15', 0, 'NONE'),
            ]],
        ],
    ]]]]];
}

test('without a GitHub token there is no contribution calendar', function (): void {
    Http::fake(['api.github.com/*' => Http::response([])]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->where('contributions', null));

    Http::assertNotSent(fn (Request $request): bool => str_contains($request->url(), 'graphql'));
});

test('with a token the contribution calendar is fetched once and sent as counts and levels', function (): void {
    config(['services.github.token' => 'test-token']);
    Http::fake([
        'api.github.com/graphql' => Http::response(githubCalendar()),
        'api.github.com/*' => Http::response([]),
    ]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->where('contributions', [
            'total' => 12,
            'start' => '2025-12-10',
            'counts' => [0, 1, 2, 0, 9, 0],
            'levels' => [0, 1, 2, 0, 4, 0],
        ]));
    $this->get(route('en.projects'))->assertOk();

    Http::assertSent(fn (Request $request): bool => $request->url() === 'https://api.github.com/graphql'
        && $request->hasHeader('Authorization', 'Bearer test-token')
        && $request['variables'] === ['login' => 'tedem']);
    Http::assertSentCount(2);
});

test('when GitHub cannot give the calendar the last one fetched is shown', function (): void {
    config(['services.github.token' => 'test-token']);
    $last = ['total' => 3, 'start' => '2025-12-07', 'counts' => [3], 'levels' => [4]];
    Cache::forever(GitHubContributions::LAST_KNOWN_KEY, $last);
    Http::fake([
        'api.github.com/graphql' => Http::response(['errors' => [['message' => 'Bad credentials']]]),
        'api.github.com/*' => Http::response([]),
    ]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->where('contributions', $last));
});

test('when GitHub has never given a calendar there is none', function (): void {
    config(['services.github.token' => 'test-token']);
    Http::fake([
        'api.github.com/graphql' => Http::response('Server error', 502),
        'api.github.com/*' => Http::response([]),
    ]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->where('contributions', null));
});
