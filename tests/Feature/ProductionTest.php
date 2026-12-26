<?php

declare(strict_types=1);

use App\Providers\AppServiceProvider;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

/*
 * What AppServiceProvider sets only in production, where no other test would notice it missing.
 * The next test's app starts the provider anew, which takes it back.
 */

beforeEach(function (): void {
    app()->detectEnvironment(fn (): string => 'production');
    new AppServiceProvider(app())->boot();
});

test('a new password has to be long, mixed, and in no known leak', function (string $password, bool $accepted): void {
    // The service gets the first five characters of the hash, and lists the endings it knows.
    Http::fake(['api.pwnedpasswords.com/*' => Http::response(mb_substr(mb_strtoupper(sha1('Leaked-Password-1')), 5).':3')]);

    expect(Validator::make(['password' => $password], ['password' => Password::default()])->passes())->toBe($accepted);
})->with([
    'a good one' => ['Correct-Horse-7', true],
    'too short' => ['Horse-7-Aa', false],
    'no capital letter' => ['correct-horse-7', false],
    'no number' => ['Correct-Horse-x', false],
    'no symbol' => ['CorrectHorse77', false],
    'known from a leak' => ['Leaked-Password-1', false],
]);

test('commands that empty the database are refused', function (string $command): void {
    $this->artisan($command, ['--force' => true])->assertFailed();
})->with(['migrate:fresh', 'migrate:reset', 'migrate:refresh', 'db:wipe']);
