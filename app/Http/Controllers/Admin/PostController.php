<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\Locale;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PostRequest;
use App\Models\Post;
use App\Support\EditVersion;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class PostController extends Controller
{
    /** The status tabs over the list; "all" first, as the default. */
    private const array STATUSES = ['all', 'draft', 'scheduled', 'published'];

    /**
     * Every post, newest change first, narrowed by status (?status=) and language
     * (?locale=). Each tab's count follows the chosen language, so the numbers always
     * add up to what the tabs show.
     */
    public function index(Request $request): Response
    {
        $status = in_array($request->query('status'), self::STATUSES, true) ? (string) $request->query('status') : 'all';
        $locale = is_string($request->query('locale')) ? Locale::tryFrom($request->query('locale')) : null;

        $inLocale = fn (): Builder => Post::query()->when($locale, fn (Builder $query, Locale $locale) => $query->inLocale($locale));

        $posts = $this->withStatus($inLocale(), $status)
            ->latest('updated_at')
            ->get()
            ->map(fn (Post $post): array => [
                'id' => $post->id,
                'title' => $post->title,
                'slug' => $post->slug,
                'publicId' => $post->public_id,
                'locale' => $post->locale->value,
                // Where the post lives (or will live) on the site: "/en/posts/{slug}/{publicId}".
                'path' => (string) parse_url($post->url(), PHP_URL_PATH),
                'status' => $this->status($post),
                'publishedAt' => $post->published_at?->toIso8601String(),
                'updatedAt' => $post->updated_at?->toIso8601String(),
            ]);

        return Inertia::render('admin/posts/index', [
            'posts' => $posts,
            'filter' => ['status' => $status, 'locale' => $locale?->value],
            'counts' => collect(self::STATUSES)
                ->mapWithKeys(fn (string $tab): array => [$tab => $this->withStatus($inLocale(), $tab)->count()])
                ->all(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/posts/create');
    }

    public function store(PostRequest $request): RedirectResponse
    {
        $post = Post::query()->create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Post created.')]);

        return to_route('admin.posts.edit', $post);
    }

    public function edit(Post $post): Response
    {
        return Inertia::render('admin/posts/edit', [
            'post' => [
                'id' => $post->id,
                'locale' => $post->locale->value,
                'title' => $post->title,
                'slug' => $post->slug,
                'description' => $post->description,
                'body' => $post->body,
                // The value a datetime-local input expects, in the app's time zone.
                'publishedAt' => $post->published_at?->setTimezone(config('app.timezone'))->format('Y-m-d\TH:i'),
                'status' => $this->status($post),
                'version' => $post->editVersion(),
                'url' => $post->isPublished() ? $post->url() : null,
            ],
        ]);
    }

    public function update(PostRequest $request, Post $post): RedirectResponse
    {
        DB::transaction(function () use ($request, $post): void {
            // Locked, so the second of two saves at the same moment sees the first.
            $current = Post::query()->lockForUpdate()->findOrFail($post->id);

            $current->fill($request->validated());

            if ($current->isDirty()) {
                EditVersion::check($request, $current->editVersion());
            }

            $current->save();
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Post saved.')]);

        return back();
    }

    public function destroy(Post $post): RedirectResponse
    {
        $post->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Post deleted.')]);

        return to_route('admin.posts.index');
    }

    /**
     * Narrows a post query to one status, as status() names them.
     *
     * @param  Builder<Post>  $query
     * @return Builder<Post>
     */
    private function withStatus(Builder $query, string $status): Builder
    {
        return match ($status) {
            'draft' => $query->whereNull('published_at'),
            'scheduled' => $query->where('published_at', '>', Date::now()),
            'published' => $query->published(),
            default => $query,
        };
    }

    /**
     * @return 'draft'|'scheduled'|'published'
     */
    private function status(Post $post): string
    {
        return match (true) {
            $post->published_at === null => 'draft',
            $post->isPublished() => 'published',
            default => 'scheduled',
        };
    }
}
