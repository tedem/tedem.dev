<?php

declare(strict_types=1);

use App\Models\Comment;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('only admins can moderate comments', function (): void {
    $comment = Comment::factory()->pending()->create();

    $this->get(route('admin.comments.index'))->assertRedirect(route('login'));

    $this->actingAs(User::factory()->create());

    $this->get(route('admin.comments.index'))->assertForbidden();
    $this->patch(route('admin.comments.approve', $comment))->assertForbidden();
    $this->post(route('admin.comments.reply', $comment), ['body' => 'Hi'])->assertForbidden();
    $this->patch(route('admin.comments.update', $comment), ['author_name' => 'X', 'author_email' => 'x@example.com', 'body' => 'Changed'])->assertForbidden();
    $this->delete(route('admin.comments.destroy', $comment))->assertForbidden();

    expect($comment->fresh()->isApproved())->toBeFalse()
        ->and($comment->fresh()->body)->not->toBe('Changed');
});

test('the list shows pending comments first, with counts for each filter', function (): void {
    Comment::factory()->pending()->count(2)->create();
    Comment::factory()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.comments.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/comments/index')
            ->where('filter', 'pending')
            ->has('comments', 2)
            ->where('counts', ['pending' => 2, 'approved' => 1, 'all' => 3]));
});

test('the list can show approved or all comments', function (string $filter, int $count): void {
    Comment::factory()->pending()->create();
    Comment::factory()->count(2)->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.comments.index', ['status' => $filter]))
        ->assertInertia(fn (Assert $page): Assert => $page->where('filter', $filter)->has('comments', $count));
})->with([
    'approved' => ['approved', 2],
    'all' => ['all', 3],
]);

test('admins can approve a comment', function (): void {
    $comment = Comment::factory()->pending()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->patch(route('admin.comments.approve', $comment))
        ->assertRedirect();

    expect($comment->fresh()->isApproved())->toBeTrue();
});

test('an admin reply is published as the author and approves the comment', function (): void {
    $admin = User::factory()->admin()->create(['name' => 'Medet']);
    $comment = Comment::factory()->pending()->create();

    $this->actingAs($admin)
        ->post(route('admin.comments.reply', $comment), ['body' => 'Thanks for reading!'])
        ->assertRedirect();

    $reply = Comment::query()->whereNotNull('parent_id')->sole();

    expect($comment->fresh()->isApproved())->toBeTrue()
        ->and($reply->parent_id)->toBe($comment->id)
        ->and($reply->post_id)->toBe($comment->post_id)
        ->and($reply->author_name)->toBe('Medet')
        ->and($reply->isFromOwner())->toBeTrue()
        ->and($reply->isApproved())->toBeTrue();
});

test('replying to a reply answers its top-level comment', function (): void {
    $parent = Comment::factory()->create();
    $reply = Comment::factory()->replyTo($parent)->create();

    $this->actingAs(User::factory()->admin()->create())
        ->post(route('admin.comments.reply', $reply), ['body' => 'Same thread.']);

    expect(Comment::query()->latest('id')->first()->parent_id)->toBe($parent->id);
});

test('admins can delete a comment and its replies', function (): void {
    $comment = Comment::factory()->create();
    Comment::factory()->replyTo($comment)->create();

    $this->actingAs(User::factory()->admin()->create())
        ->delete(route('admin.comments.destroy', $comment))
        ->assertRedirect();

    expect(Comment::query()->count())->toBe(0);
});

test('admins can correct a comment without changing its date or approval', function (): void {
    $comment = Comment::factory()->create(['author_name' => 'Ahulansema', 'created_at' => '2026-11-20 09:00:00']);
    $approvedAt = $comment->approved_at;

    $this->actingAs(User::factory()->admin()->create())
        ->patch(route('admin.comments.update', $comment), [
            'author_name' => 'Sema Ç.',
            'author_email' => 'sema@example.com',
            'body' => 'Bi ihtimal, hâlim yani.',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $comment->refresh();

    expect($comment->author_name)->toBe('Sema Ç.')
        ->and($comment->author_email)->toBe('sema@example.com')
        ->and($comment->body)->toBe('Bi ihtimal, hâlim yani.')
        ->and($comment->approved_at?->equalTo($approvedAt))->toBeTrue()
        ->and($comment->created_at?->toDateTimeString())->toBe('2026-11-20 09:00:00');
});

test('a corrected comment still needs a name, an email, and some text', function (): void {
    $comment = Comment::factory()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->patch(route('admin.comments.update', $comment), ['author_name' => '', 'author_email' => 'not-an-email', 'body' => 'x'])
        ->assertSessionHasErrors(['author_name', 'author_email', 'body']);
});

test('an unreachable address stays with an older comment but is not taken anew', function (): void {
    $comment = Comment::factory()->create(['author_email' => 'ada@example']);
    $correct = fn (string $email) => $this->actingAs(User::factory()->admin()->create())
        ->patch(route('admin.comments.update', $comment), ['author_name' => 'Ada', 'author_email' => $email, 'body' => 'Corrected.']);

    $correct('ada@example')->assertSessionHasNoErrors();
    expect($comment->refresh()->body)->toBe('Corrected.');

    $correct('ayşe@example.com')->assertSessionHasErrors('author_email');
});

test('the list is paged, 50 to a page, and says where it stands', function (): void {
    Comment::factory()->count(51)->create();

    $this->actingAs(User::factory()->admin()->create());

    $this->get(route('admin.comments.index', ['status' => 'all']))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->has('comments', 50)
            ->where('pagination.page', 1)
            ->where('pagination.lastPage', 2)
            ->where('pagination.from', 1)
            ->where('pagination.to', 50)
            ->where('pagination.total', 51)
            ->where('pagination.previous', null)
            ->where('pagination.next', fn (string $next): bool => str_contains($next, 'status=all') && str_contains($next, 'page=2')));

    $this->get(route('admin.comments.index', ['status' => 'all', 'page' => 2]))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->has('comments', 1)
            ->where('pagination.from', 51)
            ->where('pagination.next', null));
});

test('a page past the end goes to the last page that has comments', function (): void {
    Comment::factory()->count(3)->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.comments.index', ['status' => 'approved', 'page' => 4]))
        ->assertRedirect(route('admin.comments.index', ['status' => 'approved']));
});

test('a comment links to its post, or to the editor while the post is off the site', function (): void {
    $comment = Comment::factory()->create();
    $this->actingAs(User::factory()->admin()->create());
    $seen = fn () => $this->get(route('admin.comments.index', ['status' => 'all']))->inertiaProps('comments.0.post');

    expect($seen())->url->toBe($comment->post->url().'#comment-'.$comment->id)->isPublished->toBeTrue();

    $comment->post->update(['published_at' => null]);
    expect($seen())->url->toBe(route('admin.posts.edit', $comment->post))->isPublished->toBeFalse();
});
