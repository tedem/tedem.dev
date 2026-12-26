<?php

declare(strict_types=1);

use App\Http\Middleware\NormalizeInput;
use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Laravel\Fortify\LoginRateLimiter;

/*
 * Input that no form of the site sends, but anyone can: It's refused or cleaned, never a server
 * error. PostgreSQL is stricter than the tests' SQLite, so what reaches it is checked here.
 */

test('a list where a text belongs is refused', function (string $route, array $fields): void {
    $response = $this->post(route($route), array_fill_keys($fields, ['a' => 'x']));

    expect($response->status())->toBeLessThan(500);
})->with([
    ['login.store', ['email', 'password', 'remember']],
    ['login.store', ['email']],
    ['password.email', ['email']],
    ['password.update', ['email', 'password', 'password_confirmation', 'token']],
    ['register.store', ['name', 'email', 'password']],
    ['two-factor.login.store', ['code', 'recovery_code']],
    ['passkey.login', ['credential', 'credential.id']],
    ['contact.store', ['name', 'email', 'topic', 'source', 'message', 'hp_field']],
    ['ask.store', ['name', 'email', 'body', 'color', 'is_private']],
    ['workshop.store', ['project', 'email']],
]);

test('a passkey with a list for its ID is refused', function (): void {
    expect($this->post(route('passkey.login'), ['credential' => ['id' => ['x']]])->status())->toBeLessThan(500);
});

test('a failed sign-in with a very long address is counted under a key that fits', function (): void {
    $limiter = resolve(LoginRateLimiter::class);
    $request = Request::create('/', 'POST', ['email' => str_repeat('a', 5000)]);

    expect(new ReflectionMethod($limiter, 'throttleKey')->invoke($limiter, $request))->toHaveLength(32);
});

test('a comment made of lists is refused', function (): void {
    $post = Post::factory()->create();

    $this->post(route('posts.comments.store', [$post->slug, $post->public_id]), array_fill_keys(['author_name', 'author_email', 'body', 'parent_id'], ['x']))
        ->assertSessionHasErrors(['author_name', 'body']);
});

test('admin lists ignore a filter that is a list', function (string $route): void {
    $this->actingAs(User::factory()->admin()->create())
        ->get(route($route, ['locale' => ['x'], 'status' => ['x'], 'page' => ['x']]))
        ->assertOk();
})->with(['admin.posts.index', 'admin.comments.index', 'admin.questions.index']);

test('a page number past any list leads to the last page', function (): void {
    Comment::factory()->create(['approved_at' => null]);

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.comments.index', ['page' => PHP_INT_MAX]))
        ->assertRedirect();
});

test('a passkey without a real ID is a 404', function (): void {
    $this->actingAs(User::factory()->create())->delete('/admin/user/passkeys/abc')->assertNotFound();
});

test('an address of the admin without a real ID is a 404', function (string $id): void {
    $this->actingAs(User::factory()->admin()->create())->get("/admin/posts/{$id}/edit")->assertNotFound();
})->with(['abc', '99999999999999999999']);

test('broken characters are cleaned from a comment', function (): void {
    $post = Post::factory()->create();

    $this->post(route('posts.comments.store', [$post->slug, $post->public_id]), [
        'author_name' => "Ada\xFF", 'author_email' => 'ada@example.com', 'body' => "Hello\0 there \xC3\x28",
    ])->assertSessionHasNoErrors();

    $comment = Comment::query()->sole();
    expect(mb_check_encoding($comment->author_name.$comment->body, 'UTF-8'))->toBeTrue()
        ->and($comment->body)->toStartWith('Hello there')
        ->and($comment->author_name)->toStartWith('Ada');
});

test('good texts pass as they are', function (): void {
    $request = Request::create('/', 'POST', ['text' => "Ğüzel 👩‍👩‍👧 \t yazı\nson", 'list' => ['İ', 1, null]]);

    (new NormalizeInput)->handle($request, fn (): Response => new Response);

    expect($request->input('text'))->toBe("Ğüzel 👩‍👩‍👧 \t yazı\nson")
        ->and($request->input('list'))->toBe(['İ', 1, null]);
});

test('a failed query is logged without its values', function (): void {
    expect(config('database.connections.pgsql'))->toHaveKey('mask_bindings_in_exception_messages');
});
