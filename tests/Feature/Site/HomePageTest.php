<?php

declare(strict_types=1);

use App\Models\Status;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('the home page can be rendered', function (): void {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->component('site/home'));
});

test('site pages share only statuses that have not expired, oldest first', function (): void {
    Status::factory()->expired()->create(['body' => 'Gone']);
    Status::factory()->create(['body' => 'Second', 'created_at' => now()->subHour()]);
    Status::factory()->create(['body' => 'First', 'created_at' => now()->subHours(3)]);

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->has('statuses', 2)
            ->where('statuses.0.body', 'First')
            ->where('statuses.1.body', 'Second'));
});

test('admin pages do not load statuses', function (): void {
    Status::factory()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.dashboard'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('statuses', []));
});

test('statuses are shared on inner pages too', function (): void {
    Status::factory()->create(['body' => 'Hello']);

    $this->get(route('about'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('statuses.0.body', 'Hello'));
});
