<?php

declare(strict_types=1);

use App\Models\Post;
use App\Models\User;

test('public pages can be indexed', function (string $route): void {
    $this->get(route($route))
        ->assertOk()
        ->assertHeaderMissing('X-Robots-Tag');
})->with(['home', 'about', 'projects', 'projects.settiny', 'projects.alpine', 'posts', 'contact', 'terms', 'privacy']);

test("a post's share image can be indexed", function (): void {
    $this->get(route('posts.image', Post::factory()->create()->public_id))
        ->assertOk()
        ->assertHeaderMissing('X-Robots-Tag');
});

test('auth pages are kept out of search results', function (string $route): void {
    $this->get(route($route))
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow');
})->with(['login', 'password.request']);

test('the dashboard is kept out of search results', function (): void {
    $this->actingAs(User::factory()->create())
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow');
});
