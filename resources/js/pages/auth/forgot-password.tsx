// Components
import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import TextLink from '@/components/auth/text-link';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
  return (
    <>
      <Head title="Forgot password" />

      {status && <div className="text-center text-sm font-medium text-green-700 dark:text-green-400">{status}</div>}

      <div className="flex flex-col gap-6">
        <Form {...email.form()} className="flex flex-col gap-6">
          {({ processing, errors }) => (
            <>
              <div className="grid gap-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  {...fieldError('email', errors.email)}
                  type="email"
                  name="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="email@example.com"
                />

                <InputError field="email" message={errors.email} />
              </div>

              <div className="flex items-center justify-start">
                <Button className="w-full" disabled={processing} data-test="email-password-reset-link-button">
                  {processing && <LoaderCircle data-icon="inline-start" className="animate-spin" />}
                  Email password reset link
                </Button>
              </div>
            </>
          )}
        </Form>

        <div className="text-muted-foreground flex flex-wrap justify-center gap-x-1 text-sm">
          <span>Or, return to</span>
          <TextLink href={login()}>log in</TextLink>
        </div>
      </div>
    </>
  );
}

ForgotPassword.layout = {
  title: 'Forgot password',
  description: 'Enter your email to receive a password reset link',
};
