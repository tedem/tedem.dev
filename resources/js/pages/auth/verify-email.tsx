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
        <div className="text-center text-sm font-medium text-green-700 dark:text-green-400">
          A new verification link has been sent to your email address.
        </div>
      )}

      <Form {...send.form()} className="flex flex-col gap-6 text-center">
        {({ processing, errors }) => (
          <>
            <Button disabled={processing} variant="secondary" className="self-center">
              {processing && <Spinner data-icon="inline-start" />}
              Resend verification email
            </Button>
            <InputError role="alert" message={errors.verification} />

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
  description: "Open the link in the verification email. If it hasn't arrived, send it again.",
};
