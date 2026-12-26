<?php

declare(strict_types=1);

namespace App\Http\Controllers\Site;

use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Post;
use App\Support\PostImage;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The public side of the blog. Drafts and scheduled posts aren't found here;
 * they are written and previewed in the admin area. Each post is written in one language and
 * listed only on that language's pages. Its URL is /posts/{slug}/{publicId} (/en/posts/... for
 * English): The public ID finds it, so renaming the slug never breaks a link.
 */
final class PostController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('site/posts', [
            'posts' => Post::query()
                ->summarized()
                ->published()
                ->inLocale(Locale::current())
                ->withCount(['comments' => fn ($query) => $query->approved()])
                ->latest('published_at')
                ->get()
                ->map(fn (Post $post): array => [...$post->toSummary(), 'commentCount' => (int) $post->comments_count]),
        ]);
    }

    public function show(string $slug, string $publicId, PostImage $images): Response|RedirectResponse
    {
        $post = Post::query()->published()->where('public_id', $publicId)->firstOrFail();

        // An old or mistyped slug, or the other language's prefix: Send it on, permanently,
        // to the post's current address. Browsers must ask again each time: One that kept the
        // answer would run in circles once a post takes back an address it had before.
        if ($slug !== $post->slug || $post->locale !== Locale::current()) {
            return redirect()->to($post->url(), 301, ['Cache-Control' => 'no-cache']);
        }

        // Neighbors in the same language, so "older post" never switches language.
        $newer = Post::query()->summarized()->published()->inLocale($post->locale)
            ->where('published_at', '>', $post->published_at)
            ->oldest('published_at')
            ->first();

        $older = Post::query()->summarized()->published()->inLocale($post->locale)
            ->where('published_at', '<', $post->published_at)
            ->latest('published_at')
            ->first();

        // Approved comments, oldest first, each with its approved replies.
        $comments = $post->comments()
            ->approved()
            ->whereNull('parent_id')
            ->with(['replies' => fn ($query) => $query->approved()->oldest()])
            ->oldest()
            ->get()
            ->map(fn (Comment $comment): array => $comment->toPublic());

        return Inertia::render('site/post', [
            'post' => [
                ...$post->toSummary(),
                'publishedTime' => $post->published_at?->toAtomString(),
                'updatedTime' => $post->revisedOn() === null ? null : $post->revised_at?->toAtomString(),
                'html' => $post->html(),
                'outline' => $post->outline(),
                'stats' => $post->stats(),
                // The version in the query string makes an edited post's image a new URL.
                'image' => route('posts.image', ['publicId' => $post->public_id, 'v' => $images->version($post)]),
            ],
            'comments' => $comments,
            'newer' => $newer?->toSummary(),
            'older' => $older?->toSummary(),
        ]);
    }
}
