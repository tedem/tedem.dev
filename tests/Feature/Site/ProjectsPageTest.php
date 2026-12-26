<?php

declare(strict_types=1);

use App\Enums\Project;
use App\Enums\Stage;
use App\Models\ProjectStage;
use App\Support\GitHubContributions;
use App\Support\GitHubRepositories;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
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

/** A repository's page on GitHub, with the og:image it names. */
function githubPage(string $image): string
{
    return '<head><meta property="og:image" content="'.$image.'" /></head>';
}

/** Another request's worth of the list: The cached one is dropped. */
function forgetRepositories(): void
{
    Cache::forget(GitHubRepositories::CACHE_KEY);
}

/** The smallest PNG there is, one transparent pixel. */
function onePixelPng(): string
{
    return base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', true);
}

// Social images are kept in storage: a temporary one, so no test writes into the real one.
beforeEach(function (): void {
    $this->storage = sys_get_temp_dir().'/tedem-projects-'.uniqid();
    $this->app->useStoragePath($this->storage);
    config(['services.github.username' => 'tedem', 'services.github.token' => null]);
});

afterEach(function (): void {
    File::deleteDirectory($this->storage);
});

test('the projects page lists public repositories, newest push first', function (): void {
    Http::fake(['https://github.com/*' => Http::response(''), 'api.github.com/*' => Http::response([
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
                'image' => null,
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
    Http::fake([
        'https://github.com/*' => Http::response(''),
        'api.github.com/*' => Http::response([githubRepository('cached')]),
    ]);

    $this->get(route('projects'))->assertOk();
    $this->get(route('en.projects'))->assertOk();
    $this->get(route('home'))->assertOk();

    Http::assertSentCount(2); // The list and the repository's page.
});

test('an uploaded social image is copied once and served from this site', function (): void {
    $uploaded = 'https://repository-images.githubusercontent.com/123/first-upload';
    Http::fake([
        'api.github.com/*' => Http::response([githubRepository('with-image')]),
        'https://github.com/tedem/with-image' => Http::response(githubPage($uploaded)),
        'repository-images.githubusercontent.com/*' => Http::response(onePixelPng()),
    ]);

    $image = $this->get(route('projects'))->inertiaProps('repositories.0.image');
    forgetRepositories();
    $again = $this->get(route('projects'))->inertiaProps('repositories.0.image');

    expect($image)->toMatch('~^/og/repositories/with-image-[0-9a-f]{12}\.png$~')->and($again)->toBe($image);
    Http::assertSentCount(5); // Twice the list and the page, once the image.

    $this->get($image)
        ->assertOk()
        ->assertHeader('Content-Type', 'image/png')
        ->assertHeader('Cache-Control', 'immutable, max-age=31536000, public');
});

test("a new upload replaces the image, and another repository's is left alone", function (): void {
    $images = storage_path('app/og/repositories');
    File::ensureDirectoryExists($images);
    File::put("{$images}/alpine-000000000000.png", onePixelPng());
    File::put("{$images}/alpine-docs-000000000000.png", onePixelPng());
    Http::fake([
        'api.github.com/*' => Http::response([githubRepository('alpine')]),
        'https://github.com/tedem/alpine' => Http::response(githubPage('https://repository-images.githubusercontent.com/1/new')),
        'repository-images.githubusercontent.com/*' => Http::response(onePixelPng()),
    ]);

    $image = $this->get(route('projects'))->inertiaProps('repositories.0.image');

    expect($image)->not->toContain('000000000000')
        ->and(array_map(basename(...), File::glob("{$images}/*")))->toEqualCanonicalizing([basename((string) $image), 'alpine-docs-000000000000.png']);
});

test('a repository without an uploaded image has none', function (string $image): void {
    Http::fake([
        'api.github.com/*' => Http::response([githubRepository('plain')]),
        'https://github.com/tedem/plain' => Http::response(githubPage($image)),
    ]);

    $this->get(route('projects'))->assertInertia(fn (Assert $page): Assert => $page
        ->where('repositories.0.name', 'plain')
        ->where('repositories.0.image', null));
})->with([
    'drawn by GitHub' => 'https://opengraph.githubassets.com/abc/tedem/plain',
    'on another host' => 'https://example.com/image.png',
]);

test("a file that isn't an image isn't kept", function (): void {
    Http::fake([
        'api.github.com/*' => Http::response([githubRepository('odd')]),
        'https://github.com/tedem/odd' => Http::response(githubPage('https://repository-images.githubusercontent.com/1/odd')),
        'repository-images.githubusercontent.com/*' => Http::response('<html>Not an image</html>'),
    ]);

    $this->get(route('projects'))->assertInertia(fn (Assert $page): Assert => $page->where('repositories.0.image', null));
    expect(File::exists(storage_path('app/og/repositories')))->toBeFalse();
});

test("when a repository's page doesn't answer, the image it had stays", function (): void {
    File::ensureDirectoryExists(storage_path('app/og/repositories'));
    File::put(storage_path('app/og/repositories/kept-0123456789ab.png'), onePixelPng());
    Http::fake([
        'api.github.com/*' => Http::response([githubRepository('kept')]),
        'https://github.com/tedem/kept' => Http::response('Too many requests', 429),
    ]);

    $this->get(route('projects'))->assertInertia(fn (Assert $page): Assert => $page
        ->where('repositories.0.image', '/og/repositories/kept-0123456789ab.png'));
});

test('an image that another request is saving stays', function (): void {
    $directory = storage_path('app/og/repositories');
    File::ensureDirectoryExists($directory);
    // What File::replace() writes to before the image gets its name.
    File::put($unfinished = "{$directory}/fresh-0123456789ab.pngX1y2Z3", 'half');
    Http::fake([
        'api.github.com/*' => Http::response([githubRepository('fresh')]),
        'https://github.com/tedem/fresh' => Http::response(githubPage('https://repository-images.githubusercontent.com/1/fresh')),
        'repository-images.githubusercontent.com/*' => Http::response(onePixelPng()),
    ]);

    $this->get(route('projects'))->assertInertia(fn (Assert $page): Assert => $page
        ->where('repositories.0.image', fn (string $image): bool => str_ends_with($image, '.png')));
    expect(File::exists($unfinished))->toBeTrue();
});

test("an image that isn't there isn't found", function (): void {
    $this->get('/og/repositories/missing-0123456789ab.png')->assertNotFound();
});

test('a token is sent when one is set', function (): void {
    config(['services.github.token' => 'secret-token']);
    Http::fake(['api.github.com/*' => Http::response([])]);

    $this->get(route('projects'))->assertOk();

    Http::assertSent(fn (Request $request): bool => $request->hasHeader('Authorization', 'Bearer secret-token'));
});

test('when GitHub is down, the last list it returned is shown', function (): void {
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

test('the last list GitHub returned is kept for when it is down', function (): void {
    Http::fake([
        'https://github.com/*' => Http::response(''),
        'api.github.com/*' => Http::sequence([Http::response([githubRepository('limon')])])->whenEmpty(Http::response(status: 503)),
    ]);
    $first = fn () => $this->get(route('projects'))->inertiaProps('repositories.0.name');

    expect($first())->toBe('limon');

    forgetRepositories();
    expect($first())->toBe('limon');
});

test('the page still opens when GitHub has never answered', function (): void {
    Http::fake(['api.github.com/*' => Http::failedConnection()]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->where('repositories', []));
});

test('the home page shows the two newest repositories', function (): void {
    Http::fake(['https://github.com/*' => Http::response(''), 'api.github.com/*' => Http::response([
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

test("when GitHub can't give the calendar, the last one fetched is shown", function (): void {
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

test('when GitHub has never given a calendar, there is none', function (): void {
    config(['services.github.token' => 'test-token']);
    Http::fake([
        'api.github.com/graphql' => Http::response('Server error', 502),
        'api.github.com/*' => Http::response([]),
    ]);

    $this->get(route('projects'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->where('contributions', null));
});

test("a contribution calendar that can't be fetched isn't asked for at every visit", function (): void {
    config(['services.github.token' => 'secret-token']);
    Http::fake(['api.github.com/graphql' => Http::response(status: 500), 'api.github.com/*' => Http::response([])]);
    $asked = fn (): int => Http::recorded(fn (Request $request): bool => str_ends_with($request->url(), '/graphql'))->count();

    foreach (range(1, 3) as $ignored) {
        $this->get(route('projects'))->assertInertia(fn (Assert $page): Assert => $page->where('contributions', null));
    }

    expect($asked())->toBe(1);

    $this->travel(6)->minutes();
    $this->get(route('projects'))->assertOk();

    expect($asked())->toBe(2);
});

test('a project is coming soon until the admin moves it to live', function (): void {
    $this->get(route('projects'))->assertInertia(fn (Assert $page): Assert => $page->where('upcoming', ['verim', 'zipure']));

    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);

    $this->get(route('projects'))->assertInertia(fn (Assert $page): Assert => $page->where('upcoming', ['zipure']));
    $this->get(route('home'))->assertInertia(fn (Assert $page): Assert => $page->where('upcoming', ['zipure']));
});
