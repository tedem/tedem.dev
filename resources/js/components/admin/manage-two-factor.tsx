import { Form } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ConfirmDelete } from '@/components/admin/confirm-dialog';
import SettingsSection from '@/components/admin/settings-section';
import TwoFactorRecoveryCodes from '@/components/admin/two-factor-recovery-codes';
import TwoFactorSetupModal from '@/components/admin/two-factor-setup-modal';
import { Button } from '@/ui/button';
import { useTwoFactorAuth } from '@/hooks/use-two-factor-auth';
import { disable, enable } from '@/routes/two-factor';

export type Props = {
  canManageTwoFactor?: boolean;
  requiresConfirmation?: boolean;
  twoFactorEnabled?: boolean;
};

export default function ManageTwoFactor(props: Props) {
  const requiresConfirmation = props.requiresConfirmation ?? false;
  const twoFactorEnabled = props.twoFactorEnabled ?? false;

  const {
    qrCodeSvg,
    hasSetupData,
    manualSetupKey,
    clearSetupData,
    clearTwoFactorAuthData,
    fetchSetupData,
    recoveryCodesList,
    fetchRecoveryCodes,
    errors,
  } = useTwoFactorAuth();
  const [showSetupModal, setShowSetupModal] = useState<boolean>(false);
  const prevTwoFactorEnabled = useRef(twoFactorEnabled);

  useEffect(() => {
    if (prevTwoFactorEnabled.current && !twoFactorEnabled) {
      clearTwoFactorAuthData();
    }

    prevTwoFactorEnabled.current = twoFactorEnabled;
  }, [twoFactorEnabled, clearTwoFactorAuthData]);

  if (!(props.canManageTwoFactor ?? false)) {
    return null;
  }

  return (
    <SettingsSection title="Two-factor authentication" description="Manage your two-factor authentication settings">
      {twoFactorEnabled ? (
        <div className="flex flex-col items-start justify-start gap-6">
          <p className="text-muted-foreground text-sm">
            You'll be prompted for a secure, random PIN during login, which you can retrieve from the TOTP-supported
            application on your phone.
          </p>

          <div className="relative inline">
            <ConfirmDelete
              action={disable()}
              title="Disable two-factor authentication?"
              description="Your password alone will be enough to sign in, and your recovery codes stop working. To enable it again, you'll have to set up your authenticator app anew."
              confirmLabel="Disable 2FA"
              trigger={
                <Button type="button" variant="destructive">
                  Disable 2FA
                </Button>
              }
            />
          </div>

          <TwoFactorRecoveryCodes
            recoveryCodesList={recoveryCodesList}
            fetchRecoveryCodes={fetchRecoveryCodes}
            errors={errors}
          />
        </div>
      ) : (
        <div className="flex flex-col items-start justify-start gap-6">
          <p className="text-muted-foreground text-sm">
            When you enable two-factor authentication, you'll be prompted for a secure PIN during login. This PIN can be
            retrieved from a TOTP-supported application on your phone.
          </p>

          <div>
            {/* Continuing asks the server too: It gives up a setup left unfinished, and its QR code with
                it, whenever this page loads again. While it hasn't, the code stays the same. */}
            <Form
              {...enable.form()}
              options={{ preserveScroll: true }}
              onSuccess={() => {
                clearSetupData();
                setShowSetupModal(true);
              }}
            >
              {({ processing }) => (
                // aria-disabled and not disabled, so the dialog can give the focus back when it closes.
                <Button
                  type="submit"
                  aria-disabled={processing}
                  className="aria-disabled:cursor-wait aria-disabled:opacity-60"
                  onClick={(event) => processing && event.preventDefault()}
                >
                  {hasSetupData && <ShieldCheck data-icon="inline-start" />}
                  {hasSetupData ? 'Continue setup' : 'Enable 2FA'}
                </Button>
              )}
            </Form>
          </div>
        </div>
      )}

      <TwoFactorSetupModal
        isOpen={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        requiresConfirmation={requiresConfirmation}
        twoFactorEnabled={twoFactorEnabled}
        qrCodeSvg={qrCodeSvg}
        manualSetupKey={manualSetupKey}
        clearSetupData={clearSetupData}
        fetchSetupData={fetchSetupData}
        errors={errors}
      />
    </SettingsSection>
  );
}
