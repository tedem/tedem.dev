import type { UrlMethodPair } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import { usePasskeyVerify } from '@laravel/passkeys/react';
import { KeyRound } from 'lucide-react';
import InputError from '@/components/shared/form/input-error';
import { Button } from '@/ui/button';
import { Separator } from '@/ui/separator';
import { Spinner } from '@/ui/spinner';
import { passkeyError } from '@/lib/passkey-error';
import { dashboard } from '@/routes/admin';
import { login, loginOptions } from '@/routes/passkey';

type Props = {
  routes?: {
    options: UrlMethodPair;
    submit: UrlMethodPair;
  };
  label?: string;
  loadingLabel?: string;
  separator?: string;
  /** At sign-in, whether to stay signed in on this device. */
  remember?: boolean;
};

export default function PasskeyVerify({ routes, label, loadingLabel, separator, remember = false }: Props = {}) {
  const { verify, isLoading, errorInstance, isSupported } = usePasskeyVerify({
    // Always explicit: The library's defaults are fixed paths (/passkeys/login), which miss
    // the /admin prefix Fortify's routes have. Without `routes`, this is the login ceremony.
    routes: {
      options: (routes?.options ?? loginOptions()).url,
      submit: (routes?.submit ?? login()).url,
    },
    remember,
    onSuccess: (response) => {
      router.visit(response.redirect ?? dashboard().url);
    },
  });

  if (!isSupported) {
    return null;
  }

  return (
    <>
      <div className="grid gap-2">
        <Button
          type="button"
          variant="outline"
          className="w-full aria-disabled:cursor-wait aria-disabled:opacity-60"
          // aria-disabled and not disabled, so the focus is still here for another try.
          aria-disabled={isLoading}
          onClick={() => !isLoading && void verify()}
        >
          {isLoading ? <Spinner data-icon="inline-start" /> : <KeyRound data-icon="inline-start" />}
          {isLoading ? (loadingLabel ?? 'Authenticating...') : (label ?? 'Sign in with a passkey')}
        </Button>
        <InputError role="alert" message={passkeyError(errorInstance)} className="text-center" />
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <Separator className="w-full" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-background text-muted-foreground px-2">{separator ?? 'Or continue with email'}</span>
        </div>
      </div>
    </>
  );
}
