<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Enums\Locale;
use App\Enums\WelcomePlatform;
use App\Http\Controllers\Controller;
use App\Models\CurrentWork;
use App\Models\Post;
use App\Support\GitHubContributions;
use App\Support\GitHubRepositories;
use Inertia\Inertia;
use Inertia\Response;

/**
 * tedem.dev/x, /threads, /bluesky, /instagram, /github: the page a platform's bio links to.
 * It greets the visitor by where they came from, says what the owner is working on, then
 * shows what that platform's people come for first (posts, products, or code) and the way to
 * write. Everything on it already exists on the site; only the greeting is the platform's.
 *
 * Kept out of search results (AddRobotsTag: It isn't an indexable page), as it repeats the
 * home page; each address is still counted on its own by the site's analytics.
 */
final class WelcomeController extends Controller
{
    private const int LATEST_POSTS = 3;

    /** As on the home page: Beside the strip's text, two repositories fill a row of three. */
    private const int LATEST_REPOSITORIES = 2;

    public function __invoke(
        string $platform,
        GitHubRepositories $repositories,
        GitHubContributions $contributions,
    ): Response {
        $platform = WelcomePlatform::from($platform);

        return Inertia::render('site/welcome', [
            'platform' => $platform->value,
            // What the owner is working on, as written in the admin; no card when cleared.
            'now' => CurrentWork::current()?->toPublic(Locale::current()),
            'latestPosts' => Post::query()
                ->summarized()
                ->published()
                ->inLocale(Locale::current())
                ->latest('published_at')
                ->limit(self::LATEST_POSTS)
                ->get()
                ->map(fn (Post $post): array => $post->toSummary()),
            'repositories' => $repositories->latest(self::LATEST_REPOSITORIES),
            'contributions' => $platform === WelcomePlatform::GitHub ? $contributions->calendar() : null,
            'whatsapp' => filled(config('contact.whatsapp')),
        ]);
    }
}
