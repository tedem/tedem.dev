<?php

declare(strict_types=1);

use App\Enums\Locale;
use App\Models\Question;
use Illuminate\Support\Facades\Log;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * /ask: Anyone may leave a question, without a name or an address. It reaches only the admin,
 * and shows on the page once it's answered, unless its asker wanted a private answer.
 */

function validQuestion(array $overrides = []): array
{
    return [
        'body' => 'How did you get into software?',
        'color' => 'blue',
        'name' => '',
        'email' => '',
        'is_private' => false,
        ...$overrides,
    ];
}

test('the page can be rendered in both languages', function (string $route): void {
    $this->get(route($route))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page->component('site/ask')->has('questions', 0));
})->with(['ask', 'en.ask']);

test('a question needs neither a name nor an email address', function (): void {
    $this->from(route('ask'))
        ->post(route('ask.store'), validQuestion())
        ->assertRedirect(route('ask'))
        ->assertSessionHasNoErrors();

    expect(Question::query()->sole())
        ->body->toBe('How did you get into software?')
        ->color->toBe('blue')
        ->name->toBeNull()
        ->email->toBeNull()
        ->is_private->toBeFalse()
        ->locale->toBe(Locale::Turkish)
        ->isAnswered()->toBeFalse();
});

test('a question keeps the language of its page', function (): void {
    $this->post(route('en.ask.store'), validQuestion())->assertSessionHasNoErrors();

    expect(Question::query()->sole()->locale)->toBe(Locale::English);
});

test('an incomplete question is refused', function (array $overrides, string $field): void {
    $this->post(route('ask.store'), validQuestion($overrides))->assertSessionHasErrors($field);

    expect(Question::query()->count())->toBe(0);
})->with([
    'no question' => [['body' => ''], 'body'],
    'too short' => [['body' => 'Hey?'], 'body'],
    'too long' => [['body' => str_repeat('a', 501)], 'body'],
    'unknown color' => [['color' => 'red'], 'color'],
    'long name' => [['name' => str_repeat('a', 81)], 'name'],
    'bad email' => [['email' => 'not-an-email'], 'email'],
    'email without a full domain' => [['email' => 'ada@example'], 'email'],
    'private without an email' => [['is_private' => true], 'email'],
]);

test('a refused question that was private stays private', function (): void {
    $this->from(route('ask'))->postJson(
        route('ask.store'),
        ['body' => 'Why?', 'color' => 'blue', 'is_private' => true, 'email' => 'ada@example.com'],
        ['X-Inertia' => 'true', 'Accept' => 'text/html'],
    );

    $this->flushHeaders()->get(route('ask'))->assertInertia(fn (Assert $page): Assert => $page
        ->has('errors.body')
        ->where('typed.is_private', '1'));
});

test('a private question is taken with an email address', function (): void {
    $this->post(route('ask.store'), validQuestion(['is_private' => true, 'email' => 'ada@example.com']))
        ->assertSessionHasNoErrors();

    expect(Question::query()->sole())->is_private->toBeTrue()->email->toBe('ada@example.com');
});

test("a visitor can't answer or backdate their own question", function (): void {
    $this->post(route('ask.store'), validQuestion([
        'answer' => 'Mine.',
        'answered_at' => '2026-01-01',
        'locale' => 'en',
    ]))->assertSessionHasNoErrors();

    expect(Question::query()->sole())->answer->toBeNull()->answered_at->toBeNull()->locale->toBe(Locale::Turkish);
});

test('a filled honeypot looks sent but keeps nothing', function (): void {
    Log::spy();

    $this->post(route('ask.store'), validQuestion(['hp_field' => 'spam']))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect(Question::query()->count())->toBe(0);
    Log::shouldHaveReceived('warning')->once();
});

test('an asker is held to a few questions a minute and a day', function (): void {
    foreach (range(1, 3) as $ignored) {
        $this->post(route('ask.store'), validQuestion())->assertSessionHasNoErrors();
    }

    $this->post(route('ask.store'), validQuestion())->assertSessionHasErrors(['form' => 'throttled']);

    foreach (range(1, 7) as $ignored) {
        $this->travel(61)->seconds();
        $this->post(route('ask.store'), validQuestion())->assertSessionHasNoErrors();
    }

    $this->travel(61)->seconds();
    $this->post(route('ask.store'), validQuestion())->assertSessionHasErrors(['form' => 'throttled']);

    expect(Question::query()->count())->toBe(10);
});

test('only answered questions that may be published are on the page, newest first', function (): void {
    $old = Question::factory()->answered()->create(['answered_at' => now()->subDay()]);
    $new = Question::factory()->answered()->create(['name' => 'Ada']);
    Question::factory()->create();
    Question::factory()->private()->create();
    Question::factory()->private()->answered()->create();
    $english = Question::factory()->inEnglish()->answered()->create();

    $this->get(route('ask'))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->has('questions', 2)
            ->where('questions.0', $new->toPublic())
            ->where('questions.1.id', $old->id)
            ->where('questions.1.name', null));

    $this->get(route('en.ask'))
        ->assertInertia(fn (Assert $page): Assert => $page->has('questions', 1)->where('questions.0.id', $english->id));
});

test('the page never carries an email address', function (): void {
    Question::factory()->answered()->create(['email' => 'ada@example.com']);

    $this->get(route('ask'))
        ->assertDontSee('ada@example.com')
        ->assertInertia(fn (Assert $page): Assert => $page->has('questions', 1)->missing('questions.0.email'));
});
