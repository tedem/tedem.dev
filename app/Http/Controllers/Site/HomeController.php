<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Models\Post;
use App\Support\GitHubRepositories;
use Inertia\Inertia;
use Inertia\Response;

final class HomeController extends Controller
{
    private const int LATEST_POSTS = 3;

    /**
     * Repositories on a strip of their own under the featured projects. Beside the strip's
     * text, two of them fill a row of three.
     */
    private const int LATEST_REPOSITORIES = 2;

    public function __invoke(GitHubRepositories $repositories): Response
    {
        return Inertia::render('site/home', [
            'latestPosts' => Post::query()
                ->summarized()
                ->published()
                ->inLocale(Locale::current())
                ->latest('published_at')
                ->limit(self::LATEST_POSTS)
                ->get()
                ->map(fn (Post $post): array => $post->toSummary()),
            'repositories' => $repositories->latest(self::LATEST_REPOSITORIES),
        ]);
    }
}
