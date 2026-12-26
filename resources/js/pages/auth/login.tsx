import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import PasswordInput from '@/components/shared/form/password-input';
import TextLink from '@/components/auth/text-link';
import { Button } from '@/ui/button';
import { Checkbox } from '@/ui/checkbox';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Spinner } from '@/ui/spinner';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import PasskeyVerify from '@/components/auth/passkey-verify';

type Props = {
  status?: string;
  canResetPassword: boolean;
  /** Set only while sign-up is open (REGISTRATION_ENABLED). */
  registerUrl: string | null;
};

export default function Login({ status, canResetPassword, registerUrl }: Props) {
  // The passkey is no part of the form, but goes by the same box.
  const [remember, setRemember] = useState(false);

  return (
    <>
      <Head title="Log in" />

      <PasskeyVerify remember={remember} />

      <Form {...store.form()} resetOnSuccess={['password']} className="flex flex-col gap-6">
        {({ processing, errors }) => (
          <>
            <div className="grid gap-6">
              <div className="grid gap-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  {...fieldError('email', errors.email)}
                  type="email"
                  name="email"
                  required
                  autoFocus
                  tabIndex={1}
                  autoComplete="email"
                  placeholder="email@example.com"
                />
                <InputError field="email" message={errors.email} />
              </div>

              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label htmlFor="password">Password</Label>
                  {canResetPassword && (
                    <TextLink href={request()} className="ml-auto text-sm" tabIndex={5}>
                      Forgot your password?
                    </TextLink>
                  )}
                </div>
                <PasswordInput
                  id="password"
                  {...fieldError('password', errors.password)}
                  name="password"
                  required
                  tabIndex={2}
                  autoComplete="current-password"
                  placeholder="Password"
                />
                <InputError field="password" message={errors.password} />
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="remember"
                  name="remember"
                  tabIndex={3}
                  checked={remember}
                  onCheckedChange={(checked) => setRemember(checked === true)}
                />
                <Label htmlFor="remember">Remember me</Label>
              </div>

              <Button type="submit" className="w-full" tabIndex={4} disabled={processing} data-test="login-button">
                {processing && <Spinner data-icon="inline-start" />}
                Log in
              </Button>
            </div>

            {registerUrl && (
              <div className="text-muted-foreground text-center text-sm">
                Don't have an account?{' '}
                <TextLink href={registerUrl} tabIndex={5}>
                  Sign up
                </TextLink>
              </div>
            )}
          </>
        )}
      </Form>

      {status && <div className="text-center text-sm font-medium text-green-600">{status}</div>}
    </>
  );
}

Login.layout = {
  title: 'Log in to your account',
  description: 'Enter your email and password below to log in',
};
