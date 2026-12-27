<?php

declare(strict_types=1);

use App\Enums\Project;
use App\Enums\Stage;
use App\Http\Controllers\Admin\AnnounceReleaseController;
use App\Mail\ProjectReleased;
use App\Models\ProjectStage;
use App\Models\ReleaseSubscriber;
use App\Models\User;
use App\Models\WorkshopNote;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\Exception\UnexpectedResponseException;

test('only admins can see and change the workshop', function (): void {
    $note = WorkshopNote::factory()->create();
    $subscriber = ReleaseSubscriber::factory()->create();

    $this->get(route('admin.workshop.index'))->assertRedirect(route('login'));

    $this->actingAs(User::factory()->create());

    $this->get(route('admin.workshop.index'))->assertForbidden();
    $this->put(route('admin.workshop.update', 'verim'), ['stage' => 'live'])->assertForbidden();
    $this->post(route('admin.workshop.announce', 'verim'))->assertForbidden();
    $this->delete(route('admin.workshop.subscribers.destroy', $subscriber))->assertForbidden();
    $this->post(route('admin.workshop.notes.store'))->assertForbidden();
    $this->delete(route('admin.workshop.notes.destroy', $note))->assertForbidden();

    expect(ProjectStage::query()->count())->toBe(0)
        ->and($note->fresh())->not->toBeNull()
        ->and($subscriber->fresh())->not->toBeNull();
});

test('the page lists every project with those who wait for it', function (): void {
    ReleaseSubscriber::factory()->create(['email' => 'ada@example.com']);

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.workshop.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/workshop/index')
            ->has('projects', count(Project::cases()))
            ->where('projects.3.name', 'Verim')
            ->where('projects.3.stage', 'build')
            ->where('projects.3.subscribers.0.email', 'ada@example.com')
            ->has('projects.0.subscribers', 0));
});

test('a project can be moved more than once, and nobody is written to', function (): void {
    Mail::fake();
    ReleaseSubscriber::factory()->create();
    $this->actingAs(User::factory()->admin()->create());

    $this->put(route('admin.workshop.update', 'verim'), ['stage' => 'polish'])->assertSessionHasNoErrors();
    $this->put(route('admin.workshop.update', 'verim'), ['stage' => 'live'])->assertSessionHasNoErrors();

    expect(ProjectStage::query()->sole()->stage)->toBe(Stage::Live);
    Mail::assertNothingOutgoing();

    $this->put(route('admin.workshop.update', 'verim'), ['stage' => 'moon'])->assertSessionHasErrors('stage');
    $this->put(route('admin.workshop.update', 'nothing'), ['stage' => 'live'])->assertNotFound();
});

test('those who wait for a project hear once that it is out, and their addresses go', function (): void {
    Mail::fake();
    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);
    ReleaseSubscriber::factory()->create(['email' => 'ada@example.com']);
    ReleaseSubscriber::factory()->create(['email' => 'joe@example.com', 'locale' => 'en']);
    $other = ReleaseSubscriber::factory()->create(['project' => Project::Zipure]);

    $this->actingAs(User::factory()->admin()->create())->post(route('admin.workshop.announce', 'verim'))->assertRedirect();

    Mail::assertQueued(ProjectReleased::class, 2);
    Mail::assertQueued(fn (ProjectReleased $mail): bool => $mail->hasTo('ada@example.com') && $mail->url === route('projects').'#verim');
    Mail::assertQueued(fn (ProjectReleased $mail): bool => $mail->hasTo('joe@example.com') && $mail->url === route('en.projects').'#verim');
    expect(ReleaseSubscriber::query()->pluck('id')->all())->toBe([$other->id]);
});

test('a project that is not out cannot be announced', function (): void {
    Mail::fake();
    ReleaseSubscriber::factory()->create();

    $this->actingAs(User::factory()->admin()->create())->post(route('admin.workshop.announce', 'verim'))
        ->assertRedirect()
        ->assertInertiaFlash('toast.type', 'error');

    Mail::assertNothingOutgoing();
    expect(ReleaseSubscriber::query()->count())->toBe(1);
});

test('a refused address stays, marked, and the others still get their email', function (): void {
    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);
    $refused = ReleaseSubscriber::factory()->create();
    ReleaseSubscriber::factory()->create();
    Mail::shouldReceive('to')->twice()->andReturnUsing(
        fn (): never => throw new UnexpectedResponseException('Expected 250, got 550.', 550),
        fn () => Mockery::mock(['send' => null]),
    );

    $this->actingAs(User::factory()->admin()->create())->post(route('admin.workshop.announce', 'verim'))
        ->assertRedirect()
        ->assertInertiaFlash('toast.type', 'error');

    expect(ReleaseSubscriber::query()->sole())->id->toBe($refused->id)->failed_at->not->toBeNull();
});

test('a mail server that is down is tried once, and marks nobody', function (Throwable $down): void {
    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);
    ReleaseSubscriber::factory()->count(3)->create();
    Mail::shouldReceive('to')->once()->andThrow($down);

    $this->actingAs(User::factory()->admin()->create())->post(route('admin.workshop.announce', 'verim'))
        ->assertInertiaFlash('toast.type', 'error');

    expect(ReleaseSubscriber::query()->whereNull('failed_at')->count())->toBe(3);
})->with([
    'not reached' => [new TransportException('Connection refused')],
    'closed for now' => [new UnexpectedResponseException('Expected 220, got 421.', 421)],
]);

test('refused addresses wait behind the others', function (): void {
    Mail::fake();
    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);
    $refused = ReleaseSubscriber::factory()->count(AnnounceReleaseController::PER_PRESS)->create();
    ReleaseSubscriber::query()->update(['failed_at' => now()->subDay()]);
    ReleaseSubscriber::query()->whereKey($refused->last()->id)->update(['failed_at' => now()]);
    $new = ReleaseSubscriber::factory()->create();

    $this->actingAs(User::factory()->admin()->create())->post(route('admin.workshop.announce', 'verim'));

    Mail::assertQueued(ProjectReleased::class, fn (ProjectReleased $mail): bool => $mail->hasTo($new->email));
    expect(ReleaseSubscriber::query()->sole()->id)->toBe($refused->last()->id);
});

test('one press writes to a limited number', function (): void {
    Mail::fake();
    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);
    ReleaseSubscriber::factory()->count(AnnounceReleaseController::PER_PRESS + 2)->create();

    $this->actingAs(User::factory()->admin()->create())->post(route('admin.workshop.announce', 'verim'))
        // Not a failure: There are only more than one press writes to.
        ->assertInertiaFlash('toast.type', 'success');

    expect(ReleaseSubscriber::query()->count())->toBe(2);
});

test('the email is in the language of the page and leaves its text as it is', function (): void {
    $turkish = new ProjectReleased('Verim', 'tr', 'https://tedem.dev/projects#verim');
    $english = new ProjectReleased('Verim', 'en', 'https://tedem.dev/en/projects#verim');

    $turkish->assertHasSubject('Verim yayında');
    $turkish->assertSeeInText('https://tedem.dev/projects#verim');

    $english->assertHasSubject('Verim is out');
    $english->assertSeeInText('your address has been deleted');
});

test('an address can be taken off the list', function (): void {
    $subscriber = ReleaseSubscriber::factory()->create();

    $this->actingAs(User::factory()->admin()->create())->delete(route('admin.workshop.subscribers.destroy', $subscriber))->assertRedirect();

    expect(ReleaseSubscriber::query()->count())->toBe(0);
});

test('a note can be written and deleted', function (): void {
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('admin.workshop.notes.store'), [
        'project' => '', 'body_tr' => 'Soru sayfası açıldı.', 'body_en' => 'The question page is open.', 'noted_on' => now()->toDateString(),
    ])->assertSessionHasNoErrors();

    $note = WorkshopNote::query()->sole();
    expect($note)->project->toBeNull()->body_tr->toBe('Soru sayfası açıldı.');

    $this->delete(route('admin.workshop.notes.destroy', $note))->assertRedirect();
    expect(WorkshopNote::query()->count())->toBe(0);
});

test('an incomplete note is refused', function (array $overrides, string $field): void {
    $this->actingAs(User::factory()->admin()->create())
        ->post(route('admin.workshop.notes.store'), [
            'project' => 'solo', 'body_tr' => 'Yeni', 'body_en' => 'New', 'noted_on' => now()->toDateString(), ...$overrides,
        ])
        ->assertSessionHasErrors($field);

    expect(WorkshopNote::query()->count())->toBe(0);
})->with([
    'no Turkish' => [['body_tr' => ''], 'body_tr'],
    'no English' => [['body_en' => ''], 'body_en'],
    'unknown project' => [['project' => 'nothing'], 'project'],
    'a day to come' => [['noted_on' => '2999-01-01'], 'noted_on'],
]);

test('a note can be corrected', function (): void {
    $note = WorkshopNote::factory()->create();
    $correct = fn (array $data) => $this->put(route('admin.workshop.notes.update', $note), [
        'project' => 'solo', 'body_tr' => 'Düzeltildi.', 'body_en' => 'Corrected.', 'noted_on' => '2026-12-01', ...$data,
    ]);

    $correct([])->assertRedirect(route('login'));
    $this->actingAs(User::factory()->create());
    $correct([])->assertForbidden();

    $this->actingAs(User::factory()->admin()->create());
    $correct([])->assertSessionHasNoErrors();
    expect($note->fresh())->project->toBe(Project::Solo)->body_tr->toBe('Düzeltildi.')->noted_on->toDateString()->toBe('2026-12-01');

    // Named as on the page, not as in the database.
    $correct(['body_tr' => '', 'body_en' => ''])->assertSessionHasErrors([
        'body_tr' => 'The Turkish note field is required.',
        'body_en' => 'The English note field is required.',
    ]);
});

test('a slow mail server ends the press before the page times out', function (): void {
    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);
    ReleaseSubscriber::factory()->count(5)->create(['project' => Project::Verim]);
    Event::listen(MessageSending::class, fn () => $this->travel(12)->seconds());
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('admin.workshop.announce', 'verim'))
        ->assertInertiaFlash('toast.message', 'Emails sent: 3. Still waiting: 2. Send again to go on.');

    expect(ReleaseSubscriber::query()->count())->toBe(2);
});
