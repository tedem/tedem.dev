<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Post;
use App\Models\Question;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The admin home: what needs attention (comments waiting for approval, questions waiting for
 * an answer or its email, drafts) and how the posts are doing. Users who may not manage posts only get the
 * account shortcuts.
 */
final class DashboardController extends Controller
{
    private const int TOP_POSTS = 5;

    public function __invoke(Request $request): Response
    {
        if (! $request->user()?->can('manage-posts')) {
            return Inertia::render('admin/dashboard', ['overview' => null]);
        }

        $now = Date::now();

        return Inertia::render('admin/dashboard', [
            'overview' => [
                'published' => Post::query()->published()->count(),
                'scheduled' => Post::query()->where('published_at', '>', $now)->count(),
                'drafts' => Post::query()->whereNull('published_at')->count(),
                'pendingComments' => Comment::query()->pending()->count(),
                'pendingQuestions' => Question::query()->pending()->count(),
                'reads' => (int) Post::query()->sum('reads'),
                'topPosts' => Post::query()
                    ->published()
                    ->where('reads', '>', 0)
                    ->orderByDesc('reads')
                    ->limit(self::TOP_POSTS)
                    ->get()
                    ->map(fn (Post $post): array => [
                        'id' => $post->id,
                        'title' => $post->title,
                        'url' => $post->url(),
                        'reads' => $post->reads,
                    ]),
            ],
        ]);
    }
}
