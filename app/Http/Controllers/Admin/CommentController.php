<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Rules\ReachableEmail;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Moderation: Readers' comments wait here until approved, and can be corrected or deleted
 * at any time. Approving and replying have their own controllers (ApproveCommentController,
 * CommentReplyController).
 */
final class CommentController extends Controller
{
    private const array FILTERS = ['pending', 'approved', 'all'];

    /** Comments per page; the filter's count says how many there are in all. */
    private const int PER_PAGE = 50;

    public function index(Request $request): Response|RedirectResponse
    {
        $filter = in_array($request->query('status'), self::FILTERS, true) ? $request->query('status') : 'pending';

        $comments = Comment::query()
            ->with(['post', 'parent'])
            ->when($filter === 'pending', fn ($query) => $query->pending())
            ->when($filter === 'approved', fn ($query) => $query->approved())
            ->latest()
            ->paginate(self::PER_PAGE, page: min(Paginator::resolveCurrentPage(), 1_000_000))
            ->withQueryString();

        // Past the last page (the last comments there were approved or deleted): Go to the
        // last page that has any, rather than showing an empty list.
        if ($comments->isEmpty() && $comments->currentPage() > 1) {
            return to_route('admin.comments.index', array_filter([
                'status' => $request->query('status'),
                'page' => $comments->lastPage() > 1 ? $comments->lastPage() : null,
            ]));
        }

        $items = $comments->getCollection()
            ->map(fn (Comment $comment): array => [
                'id' => $comment->id,
                'name' => $comment->author_name,
                'email' => $comment->author_email,
                'body' => $comment->body,
                'isOwner' => $comment->isFromOwner(),
                'createdAt' => $comment->created_at?->toIso8601String(),
                'approvedAt' => $comment->approved_at?->toIso8601String(),
                'post' => [
                    'title' => $comment->post->title,
                    // Off the site, a post has no page to show: It's taken down, or waits for its date.
                    'url' => $comment->post->isPublished()
                        ? $comment->post->url().'#comment-'.$comment->id
                        : route('admin.posts.edit', $comment->post),
                    'isPublished' => $comment->post->isPublished(),
                ],
                'parent' => $comment->parent === null ? null : [
                    'name' => $comment->parent->author_name,
                    'excerpt' => Str::limit($comment->parent->body, 120),
                ],
            ]);

        return Inertia::render('admin/comments/index', [
            'comments' => $items,
            'pagination' => $this->pagination($comments),
            'filter' => $filter,
            'counts' => [
                'pending' => Comment::query()->pending()->count(),
                'approved' => Comment::query()->approved()->count(),
                'all' => Comment::query()->count(),
            ],
            'maxLength' => Comment::MAX_LENGTH,
        ]);
    }

    /**
     * Corrects a comment: A reader asks for their name to be shortened, or for a typo or a
     * line to be changed. The comment keeps its date and its approval.
     */
    public function update(Request $request, Comment $comment): RedirectResponse
    {
        $comment->update($request->validate([
            'author_name' => ['required', 'string', 'max:80'],
            'author_email' => [
                'required',
                'string',
                'email',
                // An older comment may have an address that isn't taken anymore; the rest of it can still be corrected.
                Rule::when($request->input('author_email') !== $comment->author_email, [new ReachableEmail]),
                'max:255',
            ],
            'body' => ['required', 'string', 'min:2', 'max:'.Comment::MAX_LENGTH],
        ], [], ['body' => 'comment']));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Comment updated.')]);

        return back();
    }

    public function destroy(Comment $comment): RedirectResponse
    {
        $comment->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Comment deleted.')]);

        return back();
    }

    /**
     * Where the list stands, for the pager under it.
     *
     * @param  LengthAwarePaginator<int, Comment>  $paginator
     * @return array{page: int, lastPage: int, from: int|null, to: int|null, total: int, previous: string|null, next: string|null}
     */
    private function pagination(LengthAwarePaginator $paginator): array
    {
        return [
            'page' => $paginator->currentPage(),
            'lastPage' => $paginator->lastPage(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
            'total' => $paginator->total(),
            'previous' => $paginator->previousPageUrl(),
            'next' => $paginator->nextPageUrl(),
        ];
    }
}
