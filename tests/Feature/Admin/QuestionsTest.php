<?php

declare(strict_types=1);

use App\Mail\QuestionAnswered;
use App\Models\Comment;
use App\Models\Question;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;

test('only admins can see and answer questions', function (): void {
    $question = Question::factory()->create();

    $this->get(route('admin.questions.index'))->assertRedirect(route('login'));

    $this->actingAs(User::factory()->create());

    $this->get(route('admin.questions.index'))->assertForbidden();
    $this->put(route('admin.questions.answer', $question), ['answer' => 'Hi'])->assertForbidden();
    $this->patch(route('admin.questions.update', $question), ['body' => 'Changed?'])->assertForbidden();
    $this->delete(route('admin.questions.destroy', $question))->assertForbidden();

    expect($question->fresh())->answer->toBeNull()->body->toBe($question->body);
});

test('the list shows pending questions first, with counts for each filter', function (): void {
    Question::factory()->count(2)->create();
    Question::factory()->answered()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.questions.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('admin/questions/index')
            ->where('filter', 'pending')
            ->has('questions', 2)
            ->where('counts', ['pending' => 2, 'answered' => 1, 'all' => 3]));
});

test('the list can show answered or all questions', function (string $filter, int $count): void {
    Question::factory()->create();
    Question::factory()->answered()->count(2)->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.questions.index', ['status' => $filter]))
        ->assertInertia(fn (Assert $page): Assert => $page->where('filter', $filter)->has('questions', $count));
})->with([
    'answered' => ['answered', 2],
    'all' => ['all', 3],
]);

test('a page past the end leads to the last one that has questions', function (): void {
    Question::factory()->count(51)->create();

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('admin.questions.index', ['page' => 3]))
        ->assertRedirect(route('admin.questions.index', ['page' => 2]));
});

test('an answer publishes the question', function (): void {
    Mail::fake();
    $question = Question::factory()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->put(route('admin.questions.answer', $question), ['answer' => 'With a book.', 'version' => $question->answerVersion()])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $question->refresh();

    expect($question->answer)->toBe('With a book.')
        ->and($question->isAnswered())->toBeTrue()
        ->and($question->url())->toBe(route('ask').'#question-'.$question->id);

    Mail::assertNothingOutgoing();
});

test('an asker who left an address gets the answer once, and the address is removed', function (): void {
    Mail::fake();
    $question = Question::factory()->inEnglish()->create(['email' => 'ada@example.com']);
    $this->actingAs(User::factory()->admin()->create());

    $this->put(route('admin.questions.answer', $question), ['answer' => 'With a book.', 'version' => $question->answerVersion()]);

    Mail::assertQueued(QuestionAnswered::class, fn (QuestionAnswered $mail): bool => $mail->hasTo('ada@example.com')
        && $mail->answer === 'With a book.'
        && $mail->language === 'en'
        && $mail->url === route('en.ask').'#question-'.$question->id);
    expect($question->fresh()->email)->toBeNull();

    $answeredAt = $question->fresh()->answered_at;
    $this->travel(1)->day();
    $this->put(route('admin.questions.answer', $question), ['answer' => 'With two books.', 'version' => $question->fresh()->answerVersion()]);

    Mail::assertQueuedCount(1);
    expect($question->fresh())
        ->answer->toBe('With two books.')
        ->answered_at->equalTo($answeredAt)->toBeTrue();
});

test('a private answer goes out by email and never to the site', function (): void {
    Mail::fake();
    $question = Question::factory()->private()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->put(route('admin.questions.answer', $question), ['answer' => 'Just for you.', 'version' => $question->answerVersion()]);

    Mail::assertQueued(QuestionAnswered::class, fn (QuestionAnswered $mail): bool => $mail->url === null);
    expect($question->fresh())->url()->toBeNull()->email->toBeNull();

    $this->get(route('ask'))->assertDontSee('Just for you.');
});

test("an answer whose email can't be sent is kept, with the address for another try", function (): void {
    // A mail server that refuses the connection; the sync queue sends during the request.
    config([
        'queue.default' => 'sync',
        'mail.default' => 'smtp',
        'mail.mailers.smtp.host' => '127.0.0.1',
        'mail.mailers.smtp.port' => 1,
        'mail.mailers.smtp.timeout' => 1,
    ]);
    $question = Question::factory()->create(['email' => 'ada@example.com']);

    $this->actingAs(User::factory()->admin()->create())
        ->put(route('admin.questions.answer', $question), ['answer' => 'With a book.', 'version' => $question->answerVersion()])
        ->assertRedirect();

    expect($question->fresh())->answer->toBe('With a book.')->email->toBe('ada@example.com');

    // It goes on waiting for the owner, until its email is out or given up.
    $this->get(route('admin.questions.index'))->assertInertia(fn (Assert $page): Assert => $page
        ->has('questions', 1)
        ->where('pendingQuestions', 1)
        ->where('counts', ['pending' => 1, 'answered' => 0, 'all' => 1]));
});

test("an address the answer can't be sent to can be deleted, but not before the answer", function (): void {
    $unanswered = Question::factory()->private()->create();
    $unsent = Question::factory()->answered()->create(['email' => 'ada@example.com']);

    $this->delete(route('admin.questions.email.destroy', $unsent))->assertRedirect(route('login'));
    $this->actingAs(User::factory()->create())->delete(route('admin.questions.email.destroy', $unsent))->assertForbidden();
    expect($unsent->fresh()->email)->toBe('ada@example.com');

    $this->actingAs(User::factory()->admin()->create());
    $this->delete(route('admin.questions.email.destroy', $unsent))->assertRedirect();
    $this->delete(route('admin.questions.email.destroy', $unanswered))->assertNotFound();

    expect($unsent->fresh())->email->toBeNull()->answer->toBe($unsent->answer)
        ->and($unanswered->fresh()->email)->not->toBeNull();
});

test('the mail is plain text in the language of the question', function (): void {
    $turkish = new QuestionAnswered(CarbonImmutable::parse('2026-12-30'), "Ada'nın cevabı: şöyle & böyle.", 'tr', 'https://tedem.dev/ask#question-1');
    $turkish->assertHasSubject('Soruna cevap geldi');
    $turkish->assertSeeInText('https://tedem.dev/ask#question-1');

    // Nothing is escaped: It isn't HTML.
    expect($turkish->render())->toContain("Ada'nın cevabı: şöyle & böyle.")->toContain('30 Aralık 2026 tarihinde');

    $private = new QuestionAnswered(CarbonImmutable::parse('2026-12-30'), 'Because.', 'en');
    $private->assertHasSubject('Your question has an answer');
    $private->assertSeeInText("aren't published on the site");
    $private->assertSeeInText('on December 30, 2026.');
});

test("the mail doesn't carry what the asker wrote, as the address may be a stranger's", function (): void {
    config(['mail.default' => 'array']);
    $question = Question::factory()->create(['email' => 'ada@example.com', 'body' => 'Win a prize at https://evil.example']);

    $this->actingAs(User::factory()->admin()->create())
        ->put(route('admin.questions.answer', $question), ['answer' => 'No, thanks.', 'version' => $question->answerVersion()]);

    $text = Mail::mailer('array')->getSymfonyTransport()->messages()->sole()->getOriginalMessage()->getTextBody();
    expect($text)->toContain('No, thanks.')->not->toContain('evil.example');
});

test('an answer needs some text', function (): void {
    $question = Question::factory()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->put(route('admin.questions.answer', $question), ['answer' => '', 'version' => $question->answerVersion()])
        ->assertSessionHasErrors('answer');

    expect($question->fresh()->isAnswered())->toBeFalse();
});

test("an answer over a newer one is refused, unless it's meant", function (): void {
    $question = Question::factory()->create();
    $opened = $question->answerVersion();
    $this->actingAs(User::factory()->admin()->create());

    $answer = fn (string $answer, bool $overwrite = false) => $this->put(route('admin.questions.answer', $question), [
        'answer' => $answer,
        'version' => $opened,
        'overwrite' => $overwrite,
    ]);

    $answer('From the phone.')->assertSessionHasNoErrors();
    $answer('From the phone.')->assertSessionHasNoErrors();
    $answer('From the desk.')->assertSessionHasErrors('version');
    expect($question->fresh()->answer)->toBe('From the phone.');

    $answer('From the desk.', overwrite: true)->assertSessionHasNoErrors();
    expect($question->fresh()->answer)->toBe('From the desk.');
});

test('admins can correct a question without publishing a private one', function (): void {
    $question = Question::factory()->private()->create(['name' => 'Ada Lovelace']);

    $this->actingAs(User::factory()->admin()->create())
        ->patch(route('admin.questions.update', $question), ['name' => '', 'body' => 'A shorter one?', 'locale' => 'tr', 'is_private' => false])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect($question->fresh())->name->toBeNull()->body->toBe('A shorter one?')->is_private->toBeTrue();
});

test('admins can delete a question', function (): void {
    $question = Question::factory()->answered()->create();

    $this->actingAs(User::factory()->admin()->create())
        ->delete(route('admin.questions.destroy', $question))
        ->assertRedirect();

    expect(Question::query()->count())->toBe(0);
});

test("a question asked on the wrong language's page can be moved", function (): void {
    $question = Question::factory()->answered()->create(['body' => 'How do you learn?']);
    $this->actingAs(User::factory()->admin()->create());

    $this->patch(route('admin.questions.update', $question), ['body' => $question->body, 'locale' => 'de'])->assertSessionHasErrors('locale');
    $this->patch(route('admin.questions.update', $question), ['body' => $question->body, 'locale' => 'en'])->assertSessionHasNoErrors();

    $this->get(route('ask'))->assertInertia(fn (Assert $page): Assert => $page->has('questions', 0));
    $this->get(route('en.ask'))->assertInertia(fn (Assert $page): Assert => $page->has('questions', 1));
});

test('errors name the fields as the admin labels them', function (string $method, string $route, array $data, string $field, string $message): void {
    $this->actingAs(User::factory()->admin()->create());
    $model = match (true) {
        str_contains($route, 'questions') => Question::factory()->create()->id,
        str_contains($route, 'comments') => Comment::factory()->create()->id,
        default => [],
    };

    $this->{$method}(route($route, $model), $data)->assertSessionHasErrors([$field => $message]);
})->with([
    ['patch', 'admin.questions.update', ['body' => 'Hm?'], 'body', 'The question field must be at least 5 characters.'],
    ['patch', 'admin.comments.update', ['body' => ''], 'body', 'The comment field is required.'],
    ['post', 'admin.comments.reply', ['body' => ''], 'body', 'The reply field is required.'],
    ['post', 'admin.statuses.store', ['body' => 'X'], 'body', 'The status field must be at least 2 characters.'],
    ['put', 'admin.current-work.update', ['title' => 'X'], 'title', 'The project field must be at least 2 characters.'],
]);
