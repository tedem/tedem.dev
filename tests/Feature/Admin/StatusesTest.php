<?php

declare(strict_types=1);

use App\Models\Status;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('only admins can manage statuses', function (): void {
    $status = Status::factory()->create();

    $this->get(route('admin.statuses.index'))->assertRedirect(route('login'));

    $this->actingAs(User::factory()->create());

    $this->get(route('admin.statuses.index'))->assertForbidden();
    $this->post(route('admin.statuses.store'), ['body' => 'Hello'])->assertForbidden();
    $this->delete(route('admin.statuses.destroy', $status))->assertForbidden();

    expect(Status::query()->count())->toBe(1);
});

test('the list shows active and expired statuses, newest first', function (): void {
    Status::factory()->expired()->create(['created_at' => now()->subDays(2)]);
    Status::factory()->create(['body' => 'Newest']);

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.statuses.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/statuses/index')
            ->has('statuses', 2)
            ->where('statuses.0.body', 'Newest')
            ->where('statuses.0.isActive', true)
            ->where('statuses.1.isActive', false)
            ->where('maxLength', Status::MAX_LENGTH));
});

test('an admin can post a status that stays up for a day', function (): void {
    $this->freezeTime();

    $this->actingAs(User::factory()->admin()->create())
        ->post(route('admin.statuses.store'), ['body' => '  Learning Rust today.  '])
        ->assertRedirect();

    $status = Status::query()->sole();

    expect($status->body)->toBe('Learning Rust today.')
        ->and($status->expires_at->toIso8601String())->toBe(now()->addHours(Status::LIFETIME_HOURS)->toIso8601String());
});

test('a status needs text and has a length limit', function (string $body): void {
    $this->actingAs(User::factory()->admin()->create())
        ->post(route('admin.statuses.store'), ['body' => $body])
        ->assertSessionHasErrors('body');

    expect(Status::query()->count())->toBe(0);
})->with([
    'empty' => [''],
    'too long' => [str_repeat('a', Status::MAX_LENGTH + 1)],
]);

test('an admin can delete a status', function (): void {
    $status = Status::factory()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->delete(route('admin.statuses.destroy', $status))
        ->assertRedirect();

    expect(Status::query()->count())->toBe(0);
});

test('older statuses are on further pages, and can be deleted there', function (): void {
    $oldest = Status::factory()->expired()->create(['created_at' => now()->subYear()]);
    Status::factory()->count(50)->create();
    $this->actingAs(User::factory()->admin()->create());

    $this->get(route('admin.statuses.index'))->assertInertia(fn (Assert $page): Assert => $page
        ->has('statuses', 50)
        ->where('pagination.total', 51));
    $this->get(route('admin.statuses.index', ['page' => 2]))->assertInertia(fn (Assert $page): Assert => $page
        ->has('statuses', 1)
        ->where('statuses.0.id', $oldest->id));

    $oldest->delete();

    $this->get(route('admin.statuses.index', ['page' => 2]))->assertRedirect(route('admin.statuses.index'));
});

test('a status speaks the language of the page when it has a text for it', function (): void {
    $this->actingAs(User::factory()->admin()->create());
    $this->post(route('admin.statuses.store'), ['body' => 'Merhaba', 'body_en' => ' Hello '])->assertSessionHasNoErrors();
    $this->post(route('admin.statuses.store'), ['body' => 'Yalnızca Türkçe', 'body_en' => ''])->assertSessionHasNoErrors();

    $this->get(route('home'))->assertInertia(fn (Assert $page): Assert => $page
        ->where('statuses.0.body', 'Merhaba')
        ->where('statuses.0.language', 'tr'));
    $this->get(route('en.home'))->assertInertia(fn (Assert $page): Assert => $page
        ->where('statuses.0.body', 'Hello')
        ->where('statuses.0.language', 'en')
        ->where('statuses.1.body', 'Yalnızca Türkçe')
        ->where('statuses.1.language', 'tr'));
});
