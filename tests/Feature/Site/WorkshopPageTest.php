<?php

declare(strict_types=1);

use App\Enums\Locale;
use App\Enums\Project;
use App\Enums\Stage;
use App\Models\ProjectStage;
use App\Models\ReleaseSubscriber;
use App\Models\WorkshopNote;
use Illuminate\Support\Facades\Log;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * /workshop: where each project stands, the journal, and a list for those who want one email
 * when a project is out.
 */

test('the page can be rendered in both languages', function (string $route): void {
    $this->get(route($route))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('site/workshop')
            ->has('stages', count(Project::cases()))
            ->where('stages.verim', 'build')
            ->where('stages.settiny', 'live')
            ->has('notes', 0));
})->with(['workshop', 'en.workshop']);

test('the server knows the same projects as the site', function (): void {
    preg_match_all("/^    key: '(\w+)',$/m", (string) file_get_contents(resource_path('js/content/projects.ts')), $keys);

    expect(array_column(Project::cases(), 'value'))->toEqualCanonicalizing($keys[1]);
});

test('a project stands where the admin moved it', function (): void {
    ProjectStage::query()->create(['project' => Project::Zipure, 'stage' => Stage::Polish]);

    $this->get(route('workshop'))
        ->assertInertia(fn (Assert $page): Assert => $page->where('stages.zipure', 'polish')->where('stages.verim', 'build'));
});

test('the journal shows the newest notes first, in the language of the page', function (): void {
    WorkshopNote::factory()->create(['noted_on' => '2026-12-01']);
    WorkshopNote::factory()->create(['project' => Project::Solo, 'body_tr' => 'Yeni', 'body_en' => 'New', 'noted_on' => '2026-12-20']);

    $this->get(route('workshop'))->assertInertia(fn (Assert $page): Assert => $page
        ->has('notes', 2)
        ->where('notes.0.body', 'Yeni')
        ->where('notes.0.project', 'solo')
        ->where('notes.0.date', '2026-12-20')
        ->where('notes.1.project', null));

    $this->get(route('en.workshop'))->assertInertia(fn (Assert $page): Assert => $page->where('notes.0.body', 'New'));
});

test('an address can be left for a project that is not out yet', function (): void {
    $this->from(route('en.workshop'))
        ->post(route('en.workshop.store'), ['project' => 'verim', 'email' => 'Ada@Example.com'])
        ->assertRedirect(route('en.workshop'))
        ->assertSessionHasNoErrors();

    expect(ReleaseSubscriber::query()->sole())
        ->project->toBe(Project::Verim)
        ->email->toBe('ada@example.com')
        ->locale->toBe(Locale::English);
});

test('an address already on the list gets the same answer and is kept once', function (): void {
    foreach (range(1, 2) as $ignored) {
        $this->post(route('workshop.store'), ['project' => 'verim', 'email' => 'ada@example.com'])->assertSessionHasNoErrors();
    }

    $this->post(route('workshop.store'), ['project' => 'zipure', 'email' => 'ada@example.com'])->assertSessionHasNoErrors();

    expect(ReleaseSubscriber::query()->count())->toBe(2);
});

test('a wrong address or project is refused', function (array $data, string $field): void {
    $this->post(route('workshop.store'), $data)->assertSessionHasErrors($field);

    expect(ReleaseSubscriber::query()->count())->toBe(0);
})->with([
    'no address' => [['project' => 'verim', 'email' => ''], 'email'],
    'not an address' => [['project' => 'verim', 'email' => 'ada@example'], 'email'],
    'unknown project' => [['project' => 'nothing', 'email' => 'ada@example.com'], 'project'],
    'a project that is out' => [['project' => 'settiny', 'email' => 'ada@example.com'], 'project'],
]);

test('a filled honeypot is dropped without saying so', function (): void {
    Log::shouldReceive('warning')->once();

    $this->post(route('workshop.store'), ['project' => 'verim', 'email' => 'bot@example.com', 'hp_field' => 'x'])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect(ReleaseSubscriber::query()->count())->toBe(0);
});

test('too many tries in a minute are refused', function (): void {
    foreach (range(1, 3) as $number) {
        $this->post(route('workshop.store'), ['project' => 'verim', 'email' => "ada{$number}@example.com"])->assertSessionHasNoErrors();
    }

    $this->post(route('workshop.store'), ['project' => 'verim', 'email' => 'ada4@example.com'])
        ->assertSessionHasErrors(['form' => 'throttled']);

    expect(ReleaseSubscriber::query()->count())->toBe(3);
});
