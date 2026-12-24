<?php

declare(strict_types=1);

use App\Models\Comment;
use App\Models\Post;
use App\Models\Question;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function (): void {
    $response = $this->get(route('admin.dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function (): void {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->get(route('admin.dashboard'));
    $response->assertOk();
});

test('admins see an overview of posts, comments, and questions', function (): void {
    Post::factory()->count(2)->create(['reads' => 3]);
    Post::factory()->create(['reads' => 0]);
    Post::factory()->draft()->create(['reads' => 0]);
    Post::factory()->scheduled()->create(['reads' => 0]);
    $top = Post::factory()->create(['reads' => 10]);
    Comment::factory()->for($top)->pending()->count(2)->create();
    Comment::factory()->for($top)->create();
    Question::factory()->count(3)->create();
    Question::factory()->answered()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/dashboard')
            ->where('overview.published', 4)
            ->where('overview.scheduled', 1)
            ->where('overview.drafts', 1)
            ->where('overview.pendingComments', 2)
            ->where('overview.pendingQuestions', 3)
            ->where('overview.reads', 16)
            ->has('overview.topPosts', 3)
            ->where('overview.topPosts.0.id', $top->id)
            ->where('pendingComments', 2)
            ->where('pendingQuestions', 3));
});

test('users who may not manage posts only get the account shortcuts', function (): void {
    Comment::factory()->for(Post::factory())->pending()->create();

    $this->actingAs(User::factory()->create())
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('overview', null)
            ->where('pendingComments', null)
            ->where('pendingQuestions', null));
});

test("the pending counts aren't shared outside the admin", function (): void {
    Comment::factory()->for(Post::factory())->pending()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('home'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('pendingComments', null)->where('pendingQuestions', null));
});
