<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Fortify\CreateNewUser;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Validation\ValidationException;

use function Laravel\Prompts\password;
use function Laravel\Prompts\text;

/**
 * Creates an account from the command line, without the sign-up page. The new account is an
 * admin with a verified email address, since whoever runs this on the server vouches for
 * it. The password is always asked for, so it never lands in the shell history.
 */
#[Description('Create an admin account')]
#[Signature('admin:create
        {--name= : Name shown on the account}
        {--email= : Email address to sign in with}')]
final class CreateAdminCommand extends Command
{
    public function handle(CreateNewUser $creator): int
    {
        $name = $this->option('name') ?: text('Name', required: true);
        $email = $this->option('email') ?: text('Email address', required: true);
        $password = password('Password', required: true);
        $confirmation = password('Password again', required: true);

        try {
            $user = $creator->create([
                'name' => (string) $name,
                'email' => (string) $email,
                'password' => $password,
                'password_confirmation' => $confirmation,
            ]);
        } catch (ValidationException $validationException) {
            foreach ($validationException->validator->errors()->all() as $error) {
                $this->components->error($error);
            }

            return self::FAILURE;
        }

        $user->is_admin = true;
        $user->save();
        $user->markEmailAsVerified();

        $this->components->success("Created the admin account {$user->email}. Sign in at ".route('login').'.');

        return self::SUCCESS;
    }
}
