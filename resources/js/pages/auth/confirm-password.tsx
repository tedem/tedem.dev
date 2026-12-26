import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import PasswordInput from '@/components/shared/form/password-input';
import { Button } from '@/ui/button';
import { Label } from '@/ui/label';
import { Spinner } from '@/ui/spinner';
import { store } from '@/routes/password/confirm';
import {
  index as confirmOptions,
  store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import PasskeyVerify from '@/components/auth/passkey-verify';

export default function ConfirmPassword({ hasPasskeys }: { hasPasskeys: boolean }) {
  return (
    <>
      <Head title="Confirm password" />

      {hasPasskeys && (
        <PasskeyVerify
          routes={{
            options: confirmOptions(),
            submit: confirmStore(),
          }}
          label="Confirm with passkey"
          loadingLabel="Confirming..."
          separator="Or confirm with password"
        />
      )}

      <Form {...store.form()} resetOnSuccess={['password']}>
        {({ processing, errors }) => (
          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                {...fieldError('password', errors.password)}
                name="password"
                placeholder="Password"
                autoComplete="current-password"
                autoFocus
              />

              <InputError field="password" message={errors.password} />
            </div>

            <div className="flex items-center">
              <Button className="w-full" disabled={processing} data-test="confirm-password-button">
                {processing && <Spinner data-icon="inline-start" />}
                Confirm password
              </Button>
            </div>
          </div>
        )}
      </Form>
    </>
  );
}

ConfirmPassword.layout = {
  title: 'Confirm password',
  description: 'This is a secure area of the application. Please confirm your password before continuing.',
};
