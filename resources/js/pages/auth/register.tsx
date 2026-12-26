import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import PasswordInput from '@/components/shared/form/password-input';
import TextLink from '@/components/auth/text-link';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Spinner } from '@/ui/spinner';
import { login } from '@/routes';

type Props = {
  /** Where the form posts; from the server, as the route exists only while sign-up is open. */
  action: string;
  passwordRules: string;
};

export default function Register({ action, passwordRules }: Props) {
  return (
    <>
      <Head title="Register" />
      <Form
        action={action}
        method="post"
        resetOnSuccess={['password', 'password_confirmation']}
        disableWhileProcessing
        className="flex flex-col gap-6"
      >
        {({ processing, errors }) => (
          <>
            <div className="grid gap-6">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  {...fieldError('name', errors.name)}
                  type="text"
                  required
                  autoFocus
                  tabIndex={1}
                  autoComplete="name"
                  name="name"
                  placeholder="Full name"
                />
                <InputError field="name" message={errors.name} />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  {...fieldError('email', errors.email)}
                  type="email"
                  required
                  tabIndex={2}
                  autoComplete="email"
                  name="email"
                  placeholder="email@example.com"
                />
                <InputError field="email" message={errors.email} />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  {...fieldError('password', errors.password)}
                  required
                  tabIndex={3}
                  autoComplete="new-password"
                  name="password"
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
                  required
                  tabIndex={4}
                  autoComplete="new-password"
                  name="password_confirmation"
                  placeholder="Confirm password"
                  passwordrules={passwordRules}
                />
                <InputError field="password_confirmation" message={errors.password_confirmation} />
              </div>

              <Button type="submit" className="w-full" tabIndex={5} data-test="register-user-button">
                {processing && <Spinner data-icon="inline-start" />}
                Create account
              </Button>
            </div>

            <div className="text-muted-foreground text-center text-sm">
              Already have an account?{' '}
              <TextLink href={login()} tabIndex={6}>
                Log in
              </TextLink>
            </div>
          </>
        )}
      </Form>
    </>
  );
}

Register.layout = {
  title: 'Create an account',
  description: 'Enter your details below to create your account',
};
