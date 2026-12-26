<?php

declare(strict_types=1);

use App\Models\CurrentWork;
use App\Models\User;
use App\Support\EditVersion;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * "Now" on the statuses page (Admin\CurrentWorkController): what the welcome pages show.
 */

test('only admins can change "Now"', function (): void {
    $this->put(route('admin.current-work.update'), ['title' => 'talep.app'])->assertRedirect(route('login'));

    $this->actingAs(User::factory()->create());

    $this->put(route('admin.current-work.update'), ['title' => 'talep.app'])->assertForbidden();
    $this->delete(route('admin.current-work.destroy'))->assertForbidden();

    expect(CurrentWork::query()->count())->toBe(0);
});

test('the statuses page carries "Now"', function (): void {
    CurrentWork::query()->create(['title' => 'talep.app', 'description_en' => 'Requests']);

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.statuses.index'))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->where('currentWork.title', 'talep.app')
            ->where('currentWork.descriptionTr', null)
            ->where('currentWork.descriptionEn', 'Requests')
            ->where('currentWorkLimits.title', CurrentWork::TITLE_LENGTH));
});

test('saving replaces "Now" and trims it', function (): void {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->put(route('admin.current-work.update'), [
            'version' => CurrentWork::version(CurrentWork::current()),
            'title' => '  talep.app  ',
            'description_tr' => '  Talep yönetimi ',
            'description_en' => '',
            'url' => 'https://talep.app',
        ])
        ->assertRedirect();

    $this->actingAs($admin)
        ->put(route('admin.current-work.update'), ['title' => 'Settiny', 'version' => CurrentWork::version(CurrentWork::current())])
        ->assertRedirect();

    $work = CurrentWork::query()->sole();

    expect($work->title)->toBe('Settiny')
        ->and($work->description_tr)->toBeNull()
        ->and($work->url)->toBeNull();
});

test('the first save trims and keeps empty fields empty', function (): void {
    $this->actingAs(User::factory()->admin()->create())
        ->put(route('admin.current-work.update'), [
            'version' => CurrentWork::version(CurrentWork::current()),
            'title' => '  talep.app  ',
            'description_tr' => '  Talep yönetimi ',
            'description_en' => '',
        ]);

    $work = CurrentWork::query()->sole();

    expect($work->title)->toBe('talep.app')
        ->and($work->description_tr)->toBe('Talep yönetimi')
        ->and($work->description_en)->toBeNull();
});

test('"Now" saved over a newer version is refused, unless it\'s meant', function (): void {
    $this->actingAs(User::factory()->admin()->create());
    $save = fn (string $title, array $extra = []) => $this->put(route('admin.current-work.update'), ['title' => $title, 'version' => EditVersion::NONE, ...$extra]);

    $save('From the phone')->assertSessionHasNoErrors()->assertInertiaFlash('toast.type', 'success');
    // Sent again, it changes nothing, and says so.
    $save('From the phone')->assertSessionHasNoErrors()->assertInertiaFlash('toast.type', 'info');
    $save('From the desk')->assertSessionHasErrors('version');
    expect(CurrentWork::current()?->title)->toBe('From the phone');

    $save('From the desk', ['overwrite' => '1'])->assertSessionHasNoErrors();
    expect(CurrentWork::current()?->title)->toBe('From the desk');
});

test('"Now" needs a title and an HTTPS link', function (array $data, string $field): void {
    $this->actingAs(User::factory()->admin()->create())
        ->put(route('admin.current-work.update'), $data)
        ->assertSessionHasErrors($field);

    expect(CurrentWork::query()->count())->toBe(0);
})->with([
    'no title' => [['title' => ''], 'title'],
    'title too long' => [['title' => str_repeat('a', CurrentWork::TITLE_LENGTH + 1)], 'title'],
    'not a link' => [['title' => 'talep.app', 'url' => 'talep'], 'url'],
    'plain HTTP' => [['title' => 'talep.app', 'url' => 'http://talep.app'], 'url'],
    'description too long' => [['title' => 'talep.app', 'description_en' => str_repeat('a', CurrentWork::DESCRIPTION_LENGTH + 1)], 'description_en'],
]);

test('clearing takes "Now" off the site', function (): void {
    CurrentWork::query()->create(['title' => 'talep.app']);

    $this->actingAs(User::factory()->admin()->create())
        ->delete(route('admin.current-work.destroy'))
        ->assertRedirect();

    expect(CurrentWork::query()->count())->toBe(0);

    $this->get('/x')->assertInertia(fn (Assert $page): Assert => $page->where('now', null));
});
