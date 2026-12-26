<?php

declare(strict_types=1);

use App\Http\Controllers\Site\QuestionController;
use App\Mail\WaitingForOwner;
use App\Models\Post;
use App\Support\OwnerNotice;
use Illuminate\Support\Facades\Mail;

beforeEach(function (): void {
    config(['contact.recipient' => 'owner@example.com']);
    Mail::fake();
});

test('the owner hears of a new comment, without its text', function (): void {
    $this->post(Post::factory()->create()->url().'/comments', [
        'author_name' => 'Ada', 'author_email' => 'ada@example.com', 'body' => 'A fine post.',
    ])->assertSessionHasNoErrors();

    Mail::assertQueued(WaitingForOwner::class, function (WaitingForOwner $mail): bool {
        $mail->assertHasSubject('A new comment is waiting');
        $mail->assertSeeInText(route('admin.comments.index'));
        $mail->assertDontSeeInText('A fine post.');
        $mail->assertDontSeeInText('ada@example.com');

        return $mail->hasTo('owner@example.com');
    });
});

test('the owner hears of a new question, but not of a dropped one', function (): void {
    $question = ['body' => 'How do you learn?', 'color' => 'blue', 'is_private' => false];

    $this->post(route('ask.store'), [...$question, QuestionController::HONEYPOT => 'x']);
    $this->post(route('ask.store'), [...$question, 'body' => '']);
    Mail::assertNothingOutgoing();

    $this->post(route('ask.store'), $question)->assertSessionHasNoErrors();
    Mail::assertQueued(WaitingForOwner::class, fn (WaitingForOwner $mail): bool => $mail->url === route('admin.questions.index') && ! $mail->last);
});

test('a flood sends a limited number, and the last one says so', function (): void {
    foreach (range(1, OwnerNotice::A_DAY + 5) as $ignored) {
        OwnerNotice::send('comment', 'https://tedem.dev/admin/comments');
    }

    resolve(Illuminate\Support\Defer\DeferredCallbackCollection::class)->invoke();

    Mail::assertQueuedCount(OwnerNotice::A_DAY);
    expect(Mail::queued(WaitingForOwner::class)->filter->last)->toHaveCount(1);
    Mail::queued(WaitingForOwner::class)->last()->assertSeeInText('the last of 20 such emails within 24 hours');
});

test('nothing is sent without a recipient', function (): void {
    config(['contact.recipient' => null]);
    OwnerNotice::send('comment', 'https://tedem.dev/admin/comments');
    resolve(Illuminate\Support\Defer\DeferredCallbackCollection::class)->invoke();

    Mail::assertNothingOutgoing();
});
