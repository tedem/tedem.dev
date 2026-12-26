import { Form, Head, usePage } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import ProfileController from '@/actions/App/Http/Controllers/Admin/Settings/ProfileController';
import DeleteUser from '@/components/admin/delete-user';
import SettingsSection from '@/components/admin/settings-section';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import PasswordInput from '@/components/shared/form/password-input';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { edit } from '@/routes/admin/profile';
import type { Auth } from '@/types';
import { send } from '@/routes/verification';
import { useState } from 'react';

type PageProps = {
  auth: Auth;
};

export default function Profile({
  mustVerifyEmail,
  isOnlyAdmin,
  status,
}: {
  mustVerifyEmail: boolean;
  isOnlyAdmin: boolean;
  status?: string;
}) {
  // The form has its own errors; these are those of the link that sends the verification again.
  const { auth, errors: pageErrors } = usePage<PageProps>().props;
  const [email, setEmail] = useState(auth.user.email);
  // As the server compares them: in lowercase.
  const changesEmail = email.trim().toLowerCase() !== auth.user.email;

  return (
    <>
      <Head title="Profile settings" />

      <h1 className="sr-only">Profile settings</h1>

      <SettingsSection title="Profile" description="Update your name and email address">
        <Form
          {...ProfileController.update.form()}
          options={{
            preserveScroll: true,
          }}
          resetOnError={['current_password']}
          resetOnSuccess={['current_password']}
          className="flex flex-col gap-6"
        >
          {({ processing, errors }) => (
            <>
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>

                <Input
                  id="name"
                  {...fieldError('name', errors.name)}
                  className="block w-full"
                  defaultValue={auth.user.name}
                  name="name"
                  required
                  autoComplete="name"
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
                  className="block w-full"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  name="email"
                  required
                  autoComplete="username"
                  placeholder="Email address"
                />

                <InputError field="email" message={errors.email} />
              </div>

              {changesEmail && (
                <div className="grid gap-2">
                  <Label htmlFor="current_password">Current password</Label>

                  <PasswordInput
                    id="current_password"
                    {...fieldError('current_password', errors.current_password, 'current-password-hint')}
                    name="current_password"
                    className="block w-full"
                    required
                    autoComplete="current-password"
                    placeholder="Current password"
                  />

                  <p id="current-password-hint" className="text-muted-foreground text-xs">
                    Another email address takes your password. The old address gets an email about it, and the new one a
                    link to verify it. Until you open that, the rest of the admin stays closed.
                  </p>
                  <InputError field="current_password" message={errors.current_password} />
                </div>
              )}

              {mustVerifyEmail && auth.user.email_verified_at === null && (
                <div>
                  <p className="text-muted-foreground -mt-4 text-sm">
                    Your email address is unverified.{' '}
                    <Link
                      href={send()}
                      as="button"
                      className="text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500"
                    >
                      Click here to resend the verification email.
                    </Link>
                  </p>

                  {status === 'verification-link-sent' && (
                    <div className="mt-2 text-sm font-medium text-green-700 dark:text-green-400">
                      A new verification link has been sent to your email address.
                    </div>
                  )}
                  <InputError role="alert" className="mt-2" message={pageErrors.verification} />
                </div>
              )}

              <div className="flex items-center gap-4">
                <Button disabled={processing} data-test="update-profile-button">
                  Save
                </Button>
              </div>
            </>
          )}
        </Form>
      </SettingsSection>

      <DeleteUser isOnlyAdmin={isOnlyAdmin} />
    </>
  );
}

Profile.layout = {
  breadcrumbs: [
    {
      title: 'Profile settings',
      href: edit(),
    },
  ],
};
