<?php

declare(strict_types=1);

use App\Http\Controllers\Site\ContactController;
use App\Mail\ContactMessage;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

/*
 * The form on /contact mails its message to the owner and keeps nothing; the WhatsApp
 * button posts for its link, so the number never appears in a page.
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
    config(['contact.recipient' => 'owner@example.test', 'contact.whatsapp' => null]);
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

test("an empty recipient sends messages to the site's own address", function (): void {
    [$server, $env] = [$_SERVER, $_ENV];
    $changed = ['CONTACT_RECIPIENT' => '', 'MAIL_FROM_ADDRESS' => 'site@example.test'];
    // Where env() looks. Its own repository can't change a variable that the process started with.
    $_SERVER = [...$_SERVER, ...$changed];
    $_ENV = [...$_ENV, ...$changed];

    try {
        expect(require config_path('contact.php'))->recipient->toBe('site@example.test');
    } finally {
        [$_SERVER, $_ENV] = [$server, $env];
    }
});

test('the message mail renders the sender and the text', function (): void {
    $mail = new ContactMessage('Ada Lovelace', 'ada@example.com', 'web', 'A site, please.', 'en');

    $mail->assertSeeInText('Ada Lovelace <ada@example.com>');
    $mail->assertSeeInText('Topic: web');
    $mail->assertSeeInText('A site, please.');
});

test('the message arrives as it was written', function (): void {
    $mail = new ContactMessage("Conan O'Brien", 'conan@example.com', 'web', 'It\'s "R&D" <soon>.', 'en');

    // Nothing is escaped: It isn't HTML.
    expect($mail->render())->toContain("Conan O'Brien")->toContain('It\'s "R&D" <soon>.');
});

test('a form sent before its script was there gets its thanks from the page', function (): void {
    Mail::fake();

    $this->followingRedirects()
        ->from(route('contact'))
        ->post(route('contact.store'), validMessage())
        ->assertInertia(fn (Assert $page): Assert => $page->hasFlash('sent', [
            'name' => 'Ada Lovelace', 'topic' => 'mobile', 'form' => 'contact',
        ])->where('typed', null));
});

test('a form sent before its script was there and refused keeps what was typed', function (): void {
    $this->followingRedirects()
        ->from(route('contact'))
        ->post(route('contact.store'), validMessage(['message' => 'Short']))
        ->assertInertia(fn (Assert $page): Assert => $page
            ->has('errors.message')
            ->where('typed.message', 'Short')
            ->where('typed.name', 'Ada Lovelace')
            ->missingFlash('sent'));
});

test('a new version that went live since the page was opened loses neither the thanks nor what was typed', function (): void {
    Mail::fake();
    $answer = function (array $message): TestResponse {
        $script = ['X-Inertia' => 'true', 'X-Inertia-Version' => 'the version before'];
        $this->from(route('contact'))->postJson(route('contact.store'), $message, [...$script, 'Accept' => 'text/html'])
            ->assertRedirect(route('contact'));
        // The script follows, hears of the new version, and opens the page anew.
        $this->get(route('contact'), $script)->assertStatus(409)->assertHeader('X-Inertia-Location', route('contact'));
        $this->flushHeaders();

        return $this->get(route('contact'));
    };

    $answer(validMessage())->assertInertia(fn (Assert $page): Assert => $page
        ->hasFlash('sent', ['name' => 'Ada Lovelace', 'topic' => 'mobile', 'form' => 'contact']));

    $answer(validMessage(['message' => 'Short']))->assertInertia(fn (Assert $page): Assert => $page
        ->has('errors.message')
        ->where('typed.message', 'Short')
        ->missingFlash('sent'));
});

test('line breaks count once, however the browser sends them', function (): void {
    Mail::fake();
    $lines = str_repeat("a\r\n", ContactController::MAX_LENGTH / 2 - 1).'ab';

    $this->post(route('contact.store'), validMessage(['message' => $lines]))->assertSessionHasNoErrors();
    Mail::assertQueued(ContactMessage::class, fn (ContactMessage $mail): bool => ! str_contains($mail->body, "\r"));
});

test('senders are counted by their network, so another IPv6 address in it is no way around the limit', function (): void {
    Mail::fake();

    foreach (['2001:db8:1:2::1', '2001:db8:1:2::2'] as $address) {
        $this->withServerVariables(['REMOTE_ADDR' => $address])
            ->post(route('contact.store'), validMessage())
            ->assertSessionHasNoErrors();
    }

    $this->withServerVariables(['REMOTE_ADDR' => '2001:db8:1:2:aaaa::3'])
        ->post(route('contact.store'), validMessage())
        ->assertSessionHasErrors('form');
    $this->withServerVariables(['REMOTE_ADDR' => '2001:db8:1:3::1'])
        ->post(route('contact.store'), validMessage())
        ->assertSessionHasNoErrors();
});

test('messages at the same moment are held to the limit too', function (): void {
    Mail::fake();

    // Each of them looks before any is counted, so each finds room.
    RateLimiter::swap(new class(Cache::store()) extends Illuminate\Cache\RateLimiter
    {
        public function tooManyAttempts($key, $maxAttempts): bool
        {
            return false;
        }
    });

    $this->post(route('contact.store'), validMessage())->assertSessionHasNoErrors();
    $this->post(route('contact.store'), validMessage())->assertSessionHasNoErrors();
    $this->post(route('contact.store'), validMessage())->assertSessionHasErrors(['form' => 'throttled']);

    Mail::assertQueuedCount(2);
});

test('a wider IPv6 network is counted too', function (): void {
    Mail::fake();
    $send = fn (string $address) => $this->withServerVariables(['REMOTE_ADDR' => $address])->post(route('contact.store'), validMessage());

    foreach (range(1, 10) as $network) {
        $send("2001:db8:1:{$network}::1")->assertSessionHasNoErrors();
    }

    $send('2001:db8:1:ffff::1')->assertSessionHasErrors(['form' => 'throttled']);
    $send('2001:db8:2:1::1')->assertSessionHasNoErrors();
});

test('everyone together sends a limited number a day, and the rest is pointed to the address', function (): void {
    Mail::fake();
    $send = fn (int $sender) => $this->withServerVariables(['REMOTE_ADDR' => "203.0.113.{$sender}"])->post(route('contact.store'), validMessage());

    foreach (range(1, 50) as $sender) {
        $send($sender)->assertSessionHasNoErrors();
    }

    Log::spy();
    $send(51)->assertSessionHasErrors(['form' => 'failed']);
    $send(52)->assertSessionHasErrors(['form' => 'failed']);

    Mail::assertQueuedCount(50);
    Log::shouldHaveReceived('warning')->once()->with('A form reached its limit for the day.', ['form' => 'contact', 'limit' => 50]);
});

test('the English form says which language the message came in', function (): void {
    Mail::fake();

    $this->post(route('en.contact.store'), validMessage())->assertSessionHasNoErrors();

    Mail::assertQueued(ContactMessage::class, fn (ContactMessage $mail): bool => $mail->language === 'en');
});

test('a message needs a name, an email address, a known topic, and a few words', function (array $overrides, string $field): void {
    Mail::fake();

    $this->post(route('contact.store'), validMessage($overrides))->assertSessionHasErrors($field);

    Mail::assertNothingOutgoing();
})->with([
    'no name' => [['name' => ''], 'name'],
    'bad email' => [['email' => 'not-an-email'], 'email'],
    'email without a full domain' => [['email' => 'ada@example'], 'email'],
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

    Mail::assertNothingOutgoing();
    Log::shouldHaveReceived('warning')->once();
});

test('a sender is held to a few messages a minute', function (): void {
    Mail::fake();

    $this->post(route('contact.store'), validMessage())->assertSessionHasNoErrors();
    $this->post(route('contact.store'), validMessage())->assertSessionHasNoErrors();
    $this->post(route('contact.store'), validMessage())->assertSessionHasErrors(['form' => 'throttled']);

    Mail::assertQueuedCount(2);
});

test("a message that can't be sent is reported as failed", function (): void {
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

test('the page offers WhatsApp only when a number is set, and never shows it', function (): void {
    $this->get(route('contact'))
        ->assertInertia(fn (Assert $page): Assert => $page->component('site/contact')->where('whatsapp', false));

    config(['contact.whatsapp' => '+90 555 123 45 67']);

    $this->get(route('contact'))
        ->assertDontSee('5551234567')
        ->assertDontSee('555 123')
        ->assertInertia(fn (Assert $page): Assert => $page->where('whatsapp', true));
});

test('the WhatsApp button is answered with the wa.me link', function (): void {
    config(['contact.whatsapp' => '+90 555 123 45 67']);

    $this->post(route('contact.whatsapp'), [], ['X-Inertia' => 'true'])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', 'https://wa.me/905551234567?text='.rawurlencode('Merhaba Medet, sana kısa bir sorum var.'));
});

test("the WhatsApp link can't be fetched with a plain visit", function (): void {
    config(['contact.whatsapp' => '905551234567']);

    $this->get('/contact/whatsapp')->assertStatus(405);
});

test('without a number there is no WhatsApp link', function (): void {
    $this->post(route('contact.whatsapp'), [], ['X-Inertia' => 'true'])->assertNotFound();
});

test('a message from a welcome page says which platform its sender came from', function (): void {
    Mail::fake();

    $this->post(route('contact.store'), validMessage(['source' => 'github']))->assertSessionHasNoErrors();

    Mail::assertQueued(ContactMessage::class, fn (ContactMessage $mail): bool => $mail->source === 'GitHub');
    expect(new ContactMessage('Ada', 'ada@example.com', 'web', 'Hello there.', 'tr', 'GitHub')->render())
        ->toContain('Source: GitHub');
});

test('a message from anywhere else has no source', function (): void {
    Mail::fake();

    $this->post(route('contact.store'), validMessage())->assertSessionHasNoErrors();

    Mail::assertQueued(ContactMessage::class, fn (ContactMessage $mail): bool => $mail->source === null);
    expect(new ContactMessage('Ada', 'ada@example.com', 'web', 'Hello there.', 'tr')->render())
        ->not->toContain('Source:');
});

test('a source that is no platform is refused', function (): void {
    Mail::fake();

    $this->post(route('contact.store'), validMessage(['source' => 'facebook']))->assertSessionHasErrors('source');

    Mail::assertNothingQueued();
});
