import { router } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import SettingsSection from '@/components/admin/settings-section';
import PasskeyItem from '@/components/admin/passkey-item';
import PasskeyRegistration from '@/components/admin/passkey-register';
import type { Passkey } from '@/types/auth';

export type Props = {
  canManagePasskeys?: boolean;
  passkeys?: Passkey[];
};

const EmptyState = () => {
  return (
    <div className="p-6 text-center">
      <div className="bg-muted mx-auto mb-8 flex size-10 items-center justify-center rounded-full">
        <KeyRound className="text-muted-foreground size-5" />
      </div>
      <p className="font-medium">No passkeys yet</p>
      <p className="text-muted-foreground mt-2 text-sm">Add a passkey to sign in without a password</p>
    </div>
  );
};

export default function ManagePasskeys(props: Props) {
  const passkeys = props.passkeys ?? [];

  const handleRegisterSuccess = () => {
    router.reload();
  };

  if (!(props.canManagePasskeys ?? false)) {
    return null;
  }

  return (
    <SettingsSection title="Passkeys" description="Manage your passkeys for passwordless sign-in">
      <div className="border-border overflow-hidden rounded-xl border">
        {passkeys.length > 0 ? (
          <ul>
            {passkeys.map((passkey) => (
              <PasskeyItem key={passkey.id} passkey={passkey} />
            ))}
          </ul>
        ) : (
          <EmptyState />
        )}
      </div>

      <PasskeyRegistration onSuccess={handleRegisterSuccess} />
    </SettingsSection>
  );
}
