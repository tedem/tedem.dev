<?php

declare(strict_types=1);

use App\Enums\Locale;
use App\Enums\Project;
use App\Enums\Stage;
use App\Enums\WelcomePlatform;
use App\Models\Comment;
use App\Models\CurrentWork;
use App\Models\Post;
use App\Models\ProjectStage;
use App\Models\Question;
use App\Models\ReleaseSubscriber;
use App\Models\Status;
use App\Models\User;
use App\Models\WorkshopNote;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Process;
use Illuminate\Testing\TestResponse;

/*
 * The other tests stop at what Laravel hands to a page. This one draws every page from it, as the
 * server does for a visit (tests/Support/draw-pages.mjs), so one that throws is noticed. What only
 * happens in a browser, such as effects and clicks, stays unchecked.
 */

/**
 * Draws what the responses hand to their pages.
 *
 * @param  array<string, TestResponse>  $responses
 * @return list<array{name: string, body: string, errors: list<string>}>
 */
function drawnPages(array $responses): array
{
    $pages = collect($responses)->map(fn (TestResponse $response, string $name): array => [
        'name' => $name,
        'page' => $response->viewData('page'),
    ])->values();

    $output = Process::path(base_path())
        ->input($pages->toJson(JSON_THROW_ON_ERROR))
        ->run(['node', 'tests/Support/draw-pages.mjs'])
        ->throw()
        ->output();

    return json_decode($output, true, flags: JSON_THROW_ON_ERROR);
}

/**
 * @param  array<string, TestResponse>  $responses
 * @return list<string> what went wrong, each with its page's name
 */
function drawingErrors(array $responses): array
{
    return collect(drawnPages($responses))
        ->flatMap(fn (array $drawn): array => array_map(
            fn (string $error): string => "{$drawn['name']}: {$error}",
            str_contains((string) $drawn['body'], '<h1') ? $drawn['errors'] : [...$drawn['errors'], 'No heading.'],
        ))
        ->values()
        ->all();
}

/** The site's pages and the error page, in both languages. */
function sitePages(string $state): array
{
    $responses = [];

    foreach (Locale::cases() as $locale) {
        $responses["error {$locale->value} {$state}"] = test()->get($locale->prefix().'/no-such-page');

        foreach (['home', 'about', 'projects', 'projects.settiny', 'projects.alpine', 'posts', 'workshop', 'ask', 'contact', 'terms', 'privacy'] as $name) {
            $responses["{$name} {$locale->value} {$state}"] = test()->get(route($locale->route($name)));
        }

        foreach (WelcomePlatform::cases() as $platform) {
            $responses["{$platform->value} {$locale->value} {$state}"] = test()->get(route($locale->route('welcome'), $platform->value));
        }
    }

    return $responses;
}

/** The admin's pages, without the form of a post, which needs one. */
function adminPages(string $state): array
{
    return collect([
        'dashboard', 'posts.index', 'posts.create', 'statuses.index', 'comments.index', 'questions.index', 'workshop.index',
        'profile.edit', 'security.edit', 'appearance.edit',
    ])->mapWithKeys(fn (string $name): array => ["admin.{$name} {$state}" => test()->get(route("admin.{$name}"))])->all();
}

/** What GitHub answers: nothing at first, then a few repositories and a calendar. */
function fakeGitHub(): void
{
    $repository = fn (string $name): array => [
        'name' => $name, 'description' => 'Rules for commits.', 'html_url' => "https://github.com/tedem/{$name}",
        'language' => 'JavaScript', 'stargazers_count' => 3, 'pushed_at' => '2026-12-01T00:00:00Z', 'fork' => false, 'archived' => false, 'private' => false,
    ];
    $days = [
        ['date' => '2026-12-01', 'contributionCount' => 0, 'contributionLevel' => 'NONE'],
        ['date' => '2026-12-02', 'contributionCount' => 4, 'contributionLevel' => 'SECOND_QUARTILE'],
    ];

    Http::fake([
        'https://github.com/*' => Http::response(''),
        'api.github.com/graphql' => Http::response(['data' => ['user' => ['contributionsCollection' => ['contributionCalendar' => [
            'totalContributions' => 4, 'weeks' => [['contributionDays' => $days]],
        ]]]]]),
        'api.github.com/*' => Http::sequence([Http::response([])])
            ->whenEmpty(Http::response(array_map($repository, ['one', 'two', 'three', 'four']))),
    ]);
}

test('every page can be drawn, with and without content', function (): void {
    fakeGitHub();
    config(['services.github.token' => null, 'contact.whatsapp' => null]);
    $admin = User::factory()->admin()->create();
    $confirmed = ['auth.password_confirmed_at' => time()];

    $responses = sitePages('empty');
    $this->actingAs($admin)->withSession($confirmed);
    $responses += adminPages('empty');

    Cache::flush();
    config(['services.github.token' => 'token', 'contact.whatsapp' => '905551234567']);
    $admin->forceFill(User::factory()->withTwoFactor()->raw(['name' => $admin->name, 'email' => $admin->email]))->save();
    $admin->passkeys()->forceCreate(['user_id' => $admin->id, 'name' => 'Mac', 'credential_id' => 'abc', 'credential' => []]);
    Post::factory()->create(['published_at' => now()->subDays(2)]);
    $post = Post::factory()->create(['body' => "## One\n\nText with `code`.\n\n```php\necho 1;\n```\n\n### Two\n\n- a\n- b"]);
    Post::factory()->create(['published_at' => now()->subHour()]);
    $english = Post::factory()->english()->create();
    $draft = Post::factory()->draft()->create();
    Comment::factory()->replyTo(Comment::factory()->for($post)->create())->create();
    Comment::factory()->for($post)->pending()->create();
    Question::factory()->create();
    Question::factory()->private()->create();
    Question::factory()->answered()->create();
    Question::factory()->answered()->inEnglish()->create();
    Status::factory()->create();
    CurrentWork::query()->create(['title' => 'A new site', 'description_tr' => 'Yeni site', 'url' => 'https://example.com']);
    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);
    ReleaseSubscriber::factory()->create();
    WorkshopNote::factory()->create();

    $responses += adminPages('full');
    $responses += [
        'edit a post' => $this->get(route('admin.posts.edit', $post)),
        'edit a draft' => $this->get(route('admin.posts.edit', $draft)),
        'confirm-password' => $this->get(route('password.confirm')),
        'verify-email' => $this->actingAs(User::factory()->unverified()->create())->get(route('verification.notice')),
    ];

    auth()->logout();
    $this->flushSession();

    $responses += sitePages('full');
    $responses += [
        'post' => $this->get($post->url()),
        'post in English' => $this->get($english->url()),
        'login' => $this->get(route('login')),
        'forgot-password' => $this->get(route('password.request')),
        'reset-password' => $this->get(route('password.reset', ['token' => 'token', 'email' => 'ada@example.com'])),
    ];
    $withCode = User::factory()->withTwoFactor()->create();
    $this->post(route('login.store'), ['email' => $withCode->email, 'password' => 'password']);
    $responses['two-factor-challenge'] = $this->get(route('two-factor.login'));

    // A new page has to be added here too.
    $components = collect(File::allFiles(resource_path('js/pages')))
        ->map(fn (SplFileInfo $file): string => str_replace([resource_path('js/pages/'), '.tsx'], '', $file->getPathname()));

    expect(collect($responses)->map(fn (TestResponse $response): string => $response->viewData('page')['component'])->unique()->sort()->values()->all())
        ->toBe($components->sort()->values()->all());

    $errors = drawingErrors($responses);

    expect($errors)->toBeEmpty(implode("\n", $errors));
});

test('the list of posts has page controls only when there is more than one page', function (): void {
    Post::factory()->english()->count(10)->create();
    $one = $this->get(route('en.posts'));
    Post::factory()->english()->create();
    $two = $this->get(route('en.posts'));

    [$onePage, $twoPages] = array_column(drawnPages(['one page' => $one, 'two pages' => $two]), 'body');

    expect($onePage)->toContain('<h1')->not->toContain('aria-label="Pages of posts"')
        ->and($twoPages)->toContain('aria-label="Pages of posts"');
});

test('the products come right after the opening of the home page, and its menu follows the page', function (): void {
    fakeGitHub();
    $body = drawnPages(['home' => $this->get(route('en.home'))])[0]['body'];
    $order = ['projects', 'about', 'posts', 'approach', 'contact'];

    preg_match_all('/<section id="([a-z]+)"/', $body, $sections);
    preg_match_all('/<a href="#([a-z]+)"[^>]*rounded-xl/', $body, $menu);

    expect($sections[1])->toBe(['hero', ...$order])
        ->and($menu[1])->toBe($order);
});

test('the home page shows the quotes, the clock, the status, and the working hours right before the products', function (): void {
    fakeGitHub();
    $body = drawnPages(['home' => $this->get(route('en.home'))])[0]['body'];

    preg_match_all('/<section aria-labelledby="day-([a-z]+)-title"|<section id="(projects)"/', $body, $sections, PREG_SET_ORDER);

    expect(array_map(array_last(...), $sections))->toBe(['time', 'status', 'hours', 'projects'])
        ->and(mb_strpos($body, 'aria-label="Quotes"'))->toBeGreaterThan(mb_strpos($body, 'id="hero"'))->toBeLessThan(mb_strpos($body, 'aria-labelledby="day-time-title"'))
        ->and($body)->toContain('Time in Istanbul', 'aria-label="Show my own time"', 'I usually work 9:00 AM to 6:00 PM Istanbul time');
});

test('the menu has the same five pages in both bars and marks the one a page belongs to', function (string $route, ?string $marked): void {
    fakeGitHub();
    $post = Post::factory()->english()->create();
    $url = $route === 'post' ? $post->url() : route($route);
    $body = drawnPages(['page' => $this->get($url)])[0]['body'];

    preg_match_all('/<nav aria-label="Main".*?<\/nav>/s', $body, $bars);
    expect($bars[0])->toHaveCount(2);

    foreach ($bars[0] as $bar) {
        preg_match_all('/<a [^>]*href="([^"]+)"[^>]*>/', $bar, $links);
        $current = collect($links[0])
            ->filter(fn (string $link): bool => str_contains($link, 'aria-current'))
            ->map(fn (string $link): string => str($link)->match('/aria-current="([^"]+)"/').' '.str($link)->match('/href="([^"]+)"/'))
            ->values();

        expect(array_map(url(...), $links[1]))
            ->toBe(array_map(route(...), ['en.home', 'en.about', 'en.projects', 'en.posts', 'en.contact']))
            ->and($current->all())->toBe($marked === null ? [] : [$marked]);
    }
})->with([
    'its own page' => ['en.projects', 'page /en/projects'],
    'the workshop' => ['en.workshop', 'true /en/projects'],
    'the question page' => ['en.ask', 'true /en/contact'],
    'a post' => ['post', 'true /en/posts'],
    'a page outside the menu' => ['en.terms', null],
]);

test('the workshop has its journal once there is a note, and its form as long as a project is on its way', function (): void {
    $pages = ['alone' => $this->get(route('en.workshop'))];
    WorkshopNote::factory()->create();
    $pages['written'] = $this->get(route('en.workshop'));
    foreach (Project::cases() as $project) {
        ProjectStage::query()->updateOrCreate(['project' => $project], ['stage' => Stage::Live]);
    }
    $pages['all out'] = $this->get(route('en.workshop'));
    WorkshopNote::query()->delete();
    $pages['quiet'] = $this->get(route('en.workshop'));

    [$alone, $written, $allOut, $quiet] = array_column(drawnPages($pages), 'body');

    expect($alone)->not->toContain('journal-title')->toContain('Want to hear when it')
        ->and($written)->toContain('journal-title')->toContain('Want to hear when it')
        ->and($allOut)->toContain('journal-title')->not->toContain('Want to hear when it')
        ->and($quiet)->not->toContain('journal-title')->not->toContain('Want to hear when it');
});

test('a product in beta says so wherever the others say they are live', function (): void {
    fakeGitHub();
    foreach ([Project::Settiny, Project::Defter] as $project) {
        ProjectStage::query()->updateOrCreate(['project' => $project], ['stage' => Stage::Live]);
    }

    [$projects, $home, $workshop] = array_column(drawnPages([
        'projects' => $this->get(route('en.projects')),
        'home' => $this->get(route('en.home')),
        'workshop' => $this->get(route('en.workshop')),
    ]), 'body');

    $part = fn (string $body, string $pattern): string => preg_match($pattern, $body, $match) === 1 ? strip_tags($match[0]) : '';

    expect($part($projects, '/<article id="defter".*?<\/h3>/s'))->toBe('BetaDefter')
        ->and($part($projects, '/<article id="settiny".*?<\/h3>/s'))->toBe('LiveSettiny')
        ->and($part($home, '/<a href="https:\/\/usedefter\.com.*?<\/a>/s'))->toContain('Beta')->not->toContain('Live')
        ->and($part($workshop, '/<a [^>]*#defter".*?<\/a>/s'))->toBe('Beta')
        ->and($part($workshop, '/<a [^>]*#settiny".*?<\/a>/s'))->toBeEmpty();

    // Until it opens, it's on its way like any other.
    ProjectStage::query()->where('project', Project::Defter)->update(['stage' => Stage::Build]);
    $soon = drawnPages(['projects' => $this->get(route('en.projects'))])[0]['body'];

    expect($part($soon, '/<article id="defter".*?<\/h3>/s'))->toBe('Coming soonDefter');
});
