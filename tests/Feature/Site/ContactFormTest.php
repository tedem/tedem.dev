<?php

declare(strict_types=1);

use App\Mail\ContactMessage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/*
 * The form on /contact mails its message to the owner and keeps nothing.
 */

function validMessage(array $overrides = []): array
{
    return [
        'name' => 'Ada Lovelace',
        'email' => 'ada@example.com',
        'topic' => 'mobile',
        'message' => 'I would like an app for my bakery.',
        ...$overrides,
    ];
}

beforeEach(function (): void {
    config(['contact.recipient' => 'owner@example.test']);
});

test('a message is mailed to the owner with the sender as reply-to', function (): void {
    Mail::fake();

    $this->from(route('contact'))
        ->post(route('contact.store'), validMessage())
        ->assertRedirect(route('contact'))
        ->assertSessionHasNoErrors();

    Mail::assertQueued(ContactMessage::class, fn (ContactMessage $mail): bool => $mail->hasTo('owner@example.test')
        && $mail->hasReplyTo('ada@example.com', 'Ada Lovelace')
        && $mail->topic === 'mobile'
        && $mail->language === 'tr');
});

test('the message mail renders the sender and the text', function (): void {
    $mail = new ContactMessage('Ada Lovelace', 'ada@example.com', 'web', 'A site, please.', 'en');

    $mail->assertSeeInText('Ada Lovelace <ada@example.com>');
    $mail->assertSeeInText('Topic: web');
    $mail->assertSeeInText('A site, please.');
});

test('the English form says which language the message came in', function (): void {
    Mail::fake();

    $this->post(route('en.contact.store'), validMessage())->assertSessionHasNoErrors();

    Mail::assertQueued(ContactMessage::class, fn (ContactMessage $mail): bool => $mail->language === 'en');
});

test('a message needs a name, an email address, a known topic and a few words', function (array $overrides, string $field): void {
    Mail::fake();

    $this->post(route('contact.store'), validMessage($overrides))->assertSessionHasErrors($field);

    Mail::assertNothingSent();
})->with([
    'no name' => [['name' => ''], 'name'],
    'bad email' => [['email' => 'not-an-email'], 'email'],
    'unknown topic' => [['topic' => 'crypto'], 'topic'],
    'too short' => [['message' => 'Hi'], 'message'],
    'too long' => [['message' => str_repeat('a', 5001)], 'message'],
]);

test('a filled honeypot looks sent but mails nothing', function (): void {
    Mail::fake();
    Log::spy();

    $this->post(route('contact.store'), validMessage(['hp_field' => 'spam']))
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    Mail::assertNothingSent();
    Log::shouldHaveReceived('warning')->once();
});

test('a sender is held to a few messages a minute', function (): void {
    Mail::fake();

    $this->post(route('contact.store'), validMessage())->assertSessionHasNoErrors();
    $this->post(route('contact.store'), validMessage())->assertSessionHasNoErrors();
    $this->post(route('contact.store'), validMessage())->assertSessionHasErrors(['form' => 'throttled']);

    Mail::assertQueuedCount(2);
});

test('a message that cannot be sent is reported as failed', function (): void {
    // A mail server that refuses the connection; the sync queue sends during the request.
    config([
        'queue.default' => 'sync',
        'mail.default' => 'smtp',
        'mail.mailers.smtp.host' => '127.0.0.1',
        'mail.mailers.smtp.port' => 1,
        'mail.mailers.smtp.timeout' => 1,
    ]);

    $this->post(route('contact.store'), validMessage())->assertSessionHasErrors(['form' => 'failed']);
});
