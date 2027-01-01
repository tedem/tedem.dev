<?php

declare(strict_types=1);

use App\Enums\Locale;
use App\Enums\Project;
use App\Enums\Stage;
use App\Mail\ConfirmReleaseRequest;
use App\Models\ProjectStage;
use App\Models\ReleaseSubscriber;
use App\Models\WorkshopNote;
use Illuminate\Support\Defer\DeferredCallbackCollection;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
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

/** Leaves an address on the page and returns the link in the email that comes, or null for none. */
function leaveAddress(string $email, string $project = 'verim', string $route = 'workshop.store'): ?string
{
    Mail::fake();
    test()->post(route($route), ['project' => $project, 'email' => $email])->assertRedirect()->assertSessionHasNoErrors();

    return Mail::queued(ConfirmReleaseRequest::class)->first()?->url;
}

test('an address is on the list once its owner confirms it', function (): void {
    $link = leaveAddress('Ada@Example.com', route: 'en.workshop.store');

    Mail::assertQueued(ConfirmReleaseRequest::class, fn (ConfirmReleaseRequest $mail): bool => $mail->hasTo('ada@example.com') && $mail->language === 'en');
    expect(ReleaseSubscriber::query()->count())->toBe(0)
        ->and($link)->not->toContain('ada');

    // Opened only, as mail scanners do, it changes nothing.
    $this->get((string) $link)->assertRedirect(route('en.workshop'));
    $this->get(route('en.workshop'))->assertInertia(fn (Assert $page): Assert => $page->hasFlash('confirm', ['project' => 'verim', 'url' => $link]));
    expect(ReleaseSubscriber::query()->count())->toBe(0);

    // Twice, as impatient people do.
    foreach (range(1, 2) as $ignored) {
        $this->post((string) $link)->assertRedirect(route('en.workshop'));
    }

    $this->get(route('en.workshop'))->assertInertia(fn (Assert $page): Assert => $page->hasFlash('confirmed', 'verim'));

    expect(ReleaseSubscriber::query()->sole())
        ->project->toBe(Project::Verim)
        ->email->toBe('ada@example.com')
        ->locale->toBe(Locale::English);
});

test('a link that is no good puts nobody on the list', function (Closure $link): void {
    $url = $link();

    foreach (['get', 'post'] as $method) {
        $this->{$method}($url)->assertRedirect(route('workshop'));
        $this->get(route('workshop'))->assertInertia(fn (Assert $page): Assert => $page->hasFlash('confirmed', ''));
    }

    expect(ReleaseSubscriber::query()->count())->toBe(0);
})->with([
    'made up' => [fn (): string => route('workshop.confirm', 'abc')],
    'cut off' => [fn (): string => mb_substr((string) leaveAddress('ada@example.com'), 0, -5)],
    'another text of the app' => [fn (): string => route('workshop.confirm', mb_rtrim(strtr(Crypt::encryptString('{"project":"verim"}'), '+/', '-_'), '='))],
    'too old' => [function (): string {
        $link = (string) leaveAddress('ada@example.com');
        test()->travel(8)->days();

        return $link;
    }],
]);

test('the link leads to a project that is out by now', function (): void {
    $link = (string) leaveAddress('ada@example.com');
    ProjectStage::query()->create(['project' => Project::Verim, 'stage' => Stage::Live]);

    $this->get($link)->assertRedirect(route('projects').'#verim');
    $this->post($link)->assertRedirect(route('projects').'#verim');
    expect(ReleaseSubscriber::query()->count())->toBe(0);
});

test('an address already on the list gets the same answer and no email', function (): void {
    ReleaseSubscriber::factory()->create(['email' => 'ada@example.com']);

    expect(leaveAddress('ada@example.com'))->toBeNull()
        ->and(leaveAddress('ada@example.com', 'zipure'))->not->toBeNull()
        ->and(ReleaseSubscriber::query()->count())->toBe(1);
});

test('one address gets a few emails a day, whoever asks for them', function (): void {
    foreach (range(1, 3) as $sender) {
        $this->withServerVariables(['REMOTE_ADDR' => "203.0.113.{$sender}"]);
        expect(leaveAddress('ada@example.com'))->not->toBeNull();
    }

    $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.4']);
    expect(leaveAddress('ada@example.com'))->toBeNull()
        // A label after the plus sign is the same mailbox.
        ->and(leaveAddress('ada+news@example.com'))->toBeNull()
        ->and(leaveAddress('joe@example.com'))->not->toBeNull();
});

test('the page takes a limited number of addresses a day', function (): void {
    Mail::fake();
    $leave = fn (int $sender) => $this->withServerVariables(['REMOTE_ADDR' => "203.0.113.{$sender}"])
        ->post(route('workshop.store'), ['project' => 'verim', 'email' => "ada{$sender}@example.com"]);

    foreach (range(1, 100) as $sender) {
        $leave($sender)->assertSessionHasNoErrors();
    }

    $leave(101)->assertSessionHasErrors(['form' => 'full']);
    Mail::assertQueuedCount(100);
});

test('whether an address is on the list is looked up only once the answer is out', function (): void {
    Mail::fake();
    ReleaseSubscriber::factory()->create(['email' => 'ada@example.com']);

    // What is left for after the answer never runs here.
    $this->swap(DeferredCallbackCollection::class, Mockery::mock(DeferredCallbackCollection::class)->shouldIgnoreMissing());
    DB::enableQueryLog();
    $this->post(route('workshop.store'), ['project' => 'verim', 'email' => 'ada@example.com'])->assertSessionHasNoErrors();

    expect(implode(' ', array_column(DB::getQueryLog(), 'query')))->not->toContain('release_subscribers');
});

test('the email that asks to confirm is in the language of the page', function (): void {
    $turkish = new ConfirmReleaseRequest('Verim', 'tr', 'https://tedem.dev/workshop/confirm/x');
    $english = new ConfirmReleaseRequest('Verim', 'en', 'https://tedem.dev/en/workshop/confirm/x');

    $turkish->assertHasSubject('Verim haberi için adresini onayla');
    $turkish->assertSeeInText('Bağlantı 7 gün geçerli.');

    $english->assertHasSubject('Confirm your address for news of Verim');
    $english->assertSeeInText("Your address wasn't saved.");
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
    Mail::fake();

    foreach (range(1, 3) as $number) {
        $this->post(route('workshop.store'), ['project' => 'verim', 'email' => "ada{$number}@example.com"])->assertSessionHasNoErrors();
    }

    $this->post(route('workshop.store'), ['project' => 'verim', 'email' => 'ada4@example.com'])
        ->assertSessionHasErrors(['form' => 'throttled']);

    Mail::assertQueuedCount(3);
});
