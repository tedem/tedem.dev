import { UserCancelledError } from '@laravel/passkeys';

/** Why a passkey didn't work; the library's own words, but for the one said most often. */
export function passkeyError(error: Error | null): string | undefined {
  if (error instanceof UserCancelledError)
    return "The passkey wasn't used: The browser's prompt was closed or timed out.";

  return error?.message;
}
