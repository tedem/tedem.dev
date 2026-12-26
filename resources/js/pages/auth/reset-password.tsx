import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import PasswordInput from '@/components/shared/form/password-input';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Spinner } from '@/ui/spinner';
import { update } from '@/routes/password';

type Props = {
  token: string;
  email: string;
  passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
  return (
    <>
      <Head title="Reset password" />

      <Form
        {...update.form()}
        transform={(data) => ({ ...data, token, email })}
        resetOnSuccess={['password', 'password_confirmation']}
      >
        {({ processing, errors }) => (
          <div className="grid gap-6">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                {...fieldError('email', errors.email)}
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                className="block w-full"
                readOnly
              />
              <InputError field="email" message={errors.email} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                {...fieldError('password', errors.password)}
                name="password"
                autoComplete="new-password"
                className="block w-full"
                autoFocus
                placeholder="Password"
                passwordrules={passwordRules}
              />
              <InputError field="password" message={errors.password} />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password_confirmation">Confirm password</Label>
              <PasswordInput
                id="password_confirmation"
                {...fieldError('password_confirmation', errors.password_confirmation)}
                name="password_confirmation"
                autoComplete="new-password"
                className="block w-full"
                placeholder="Confirm password"
                passwordrules={passwordRules}
              />
              <InputError field="password_confirmation" message={errors.password_confirmation} />
            </div>

            <Button type="submit" className="w-full" disabled={processing} data-test="reset-password-button">
              {processing && <Spinner data-icon="inline-start" />}
              Reset password
            </Button>
          </div>
        )}
      </Form>
    </>
  );
}

ResetPassword.layout = {
  title: 'Reset password',
  description: 'Please enter your new password below',
};
