<?php

declare(strict_types=1);

use App\Rules\ReachableEmail;
use Tests\TestCase;

pest()->extend(TestCase::class);

function acceptsEmail(string $email): bool
{
    return validator(['email' => $email], ['email' => ['email', new ReachableEmail]])->passes();
}

test('an address that mail can reach is taken', function (string $email): void {
    expect(acceptsEmail($email))->toBeTrue();
})->with([
    'ada@example.com',
    'ada.lovelace+site@mail.example.co.uk',
    "o'brien@example.com",
    'ada@örnek.com',
    'ada@example.xn--p1ai',
    'ada@example.рф',
]);

test("an address that mail can't reach is refused", function (string $email): void {
    expect(acceptsEmail($email))->toBeFalse();
})->with([
    'ayşe@example.com',
    'ada@example',
    'ada@example.c',
    'ada@127.0.0.1',
    'ada@127.0.0.100',
    'ada@[127.0.0.1]',
    'ada@example.com.',
]);
