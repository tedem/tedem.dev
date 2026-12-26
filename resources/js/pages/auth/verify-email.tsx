// Components
import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/shared/form/input-error';
import TextLink from '@/components/auth/text-link';
import { Button } from '@/ui/button';
import { Spinner } from '@/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
  return (
    <>
      <Head title="Email verification" />

      {status === 'verification-link-sent' && (
        <div className="text-center text-sm font-medium text-green-600">
          A new verification link has been sent to the email address you provided during registration.
        </div>
      )}

      <Form {...send.form()} className="flex flex-col gap-6 text-center">
        {({ processing, errors }) => (
          <>
            <Button disabled={processing} variant="secondary" className="self-center">
              {processing && <Spinner data-icon="inline-start" />}
              Resend verification email
            </Button>
            <InputError message={errors.verification} />

            <TextLink href={logout()} className="block text-sm">
              Log out
            </TextLink>
          </>
        )}
      </Form>
    </>
  );
}

VerifyEmail.layout = {
  title: 'Email verification',
  description: 'Please verify your email address by clicking on the link we just emailed to you.',
};
