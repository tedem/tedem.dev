<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

/**
 * For an account that exists already: `admin:create` makes its accounts admins itself, so this
 * takes the rights away and gives them back, or gives them to one that never had them.
 * Granting also marks the email address as verified: Whoever can run this on the server
 * vouches for the account, and verification mail may not be set up yet (it isn't when
 * MAIL_MAILER=log, and LOG_LEVEL=warning keeps the link out of the log too).
 */
#[Description('Let an existing account manage the site, or take that away with --revoke')]
#[Signature('admin:grant
        {email : Email address of the account}
        {--revoke : Remove admin rights instead}')]
final class GrantAdminCommand extends Command
{
    public function handle(): int
    {
        $email = (string) $this->argument('email');
        $address = Str::lower($email);

        // Of two that differ only in case, the lowercase one is the account that can sign in.
        $user = User::query()
            ->whereRaw('lower(email) = ?', [$address])
            ->orderByRaw('case when email = ? then 0 else 1 end', [$address])
            ->first();

        if (! $user instanceof User) {
            $this->components->error("No account with the email [{$email}].");

            return self::FAILURE;
        }

        $user->is_admin = ! $this->option('revoke');
        $user->save();

        if ($user->is_admin && ! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            $this->components->info("Marked {$user->email} as verified.");
        }

        $this->components->success($user->is_admin
            ? "{$user->email} can now manage the site: posts, statuses, comments, questions, and the workshop."
            : "{$user->email} can no longer manage the site.");

        return self::SUCCESS;
    }
}
