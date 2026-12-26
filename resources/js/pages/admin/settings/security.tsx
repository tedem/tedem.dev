import { Form, Head } from '@inertiajs/react';
import { useRef } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Admin/Settings/SecurityController';
import SettingsSection from '@/components/admin/settings-section';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import PasswordInput from '@/components/shared/form/password-input';
import { Button } from '@/ui/button';
import { Label } from '@/ui/label';
import { edit } from '@/routes/admin/security';
import type { Props as ManagePasskeysProps } from '@/components/admin/manage-passkeys';
import ManagePasskeys from '@/components/admin/manage-passkeys';
import type { Props as ManageTwoFactorProps } from '@/components/admin/manage-two-factor';
import ManageTwoFactor from '@/components/admin/manage-two-factor';

// oxfmt-ignore
type Props = {
    passwordRules: string;
} & ManagePasskeysProps &
    ManageTwoFactorProps;

export default function Security(props: Props) {
  const passwordInput = useRef<HTMLInputElement>(null);
  const currentPasswordInput = useRef<HTMLInputElement>(null);

  return (
    <>
      <Head title="Security settings" />

      <h1 tabIndex={-1} className="sr-only">
        Security settings
      </h1>

      <SettingsSection
        title="Update password"
        description="Ensure your account is using a long, random password to stay secure"
      >
        <Form
          {...SecurityController.update.form()}
          options={{
            preserveScroll: true,
          }}
          resetOnError={['password', 'password_confirmation', 'current_password']}
          resetOnSuccess
          onError={(errors) => {
            if (errors.password) {
              passwordInput.current?.focus();
            }

            if (errors.current_password) {
              currentPasswordInput.current?.focus();
            }
          }}
          className="flex flex-col gap-6"
        >
          {({ errors, processing }) => (
            <>
              <div className="grid gap-2">
                <Label htmlFor="current_password">Current password</Label>

                <PasswordInput
                  id="current_password"
                  {...fieldError('current_password', errors.current_password)}
                  ref={currentPasswordInput}
                  name="current_password"
                  className="block w-full"
                  autoComplete="current-password"
                  placeholder="Current password"
                />

                <InputError field="current_password" message={errors.current_password} />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password">New password</Label>

                <PasswordInput
                  id="password"
                  {...fieldError('password', errors.password)}
                  ref={passwordInput}
                  name="password"
                  className="block w-full"
                  autoComplete="new-password"
                  placeholder="New password"
                  passwordrules={props.passwordRules}
                />

                <InputError field="password" message={errors.password} />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="password_confirmation">Confirm password</Label>

                <PasswordInput
                  id="password_confirmation"
                  {...fieldError('password_confirmation', errors.password_confirmation)}
                  name="password_confirmation"
                  className="block w-full"
                  autoComplete="new-password"
                  placeholder="Confirm password"
                  passwordrules={props.passwordRules}
                />

                <InputError field="password_confirmation" message={errors.password_confirmation} />
              </div>

              <div className="flex items-center gap-4">
                <Button disabled={processing} data-test="update-password-button">
                  Save
                </Button>
              </div>
            </>
          )}
        </Form>
      </SettingsSection>

      <ManageTwoFactor
        canManageTwoFactor={props.canManageTwoFactor}
        requiresConfirmation={props.requiresConfirmation}
        twoFactorEnabled={props.twoFactorEnabled}
      />

      <ManagePasskeys canManagePasskeys={props.canManagePasskeys} passkeys={props.passkeys} />
    </>
  );
}

Security.layout = {
  breadcrumbs: [
    {
      title: 'Security settings',
      href: edit(),
    },
  ],
};
