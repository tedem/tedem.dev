import { KeyRound, Trash2 } from 'lucide-react';
import { destroy } from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyRegistrationController';
import { ConfirmDelete } from '@/components/admin/confirm-dialog';
import { Button } from '@/ui/button';
import type { Passkey } from '@/types/auth';

export default function PasskeyItem({ passkey }: { passkey: Passkey }) {
  return (
    <div className="flex items-center justify-between border-b p-4 last:border-b-0">
      <div className="flex items-center gap-4">
        <div className="bg-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
          <KeyRound className="text-muted-foreground h-5 w-5" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <p className="font-medium tracking-tight">{passkey.name}</p>
            {passkey.authenticator && (
              <span className="bg-muted text-muted-foreground ring-border inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset">
                {passkey.authenticator}
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-sm">
            Added {passkey.created_at_diff}
            {passkey.last_used_at_diff && (
              <>
                <span className="text-muted-foreground/50 mx-1">/</span>
                Last used {passkey.last_used_at_diff}
              </>
            )}
          </p>
        </div>
      </div>

      <ConfirmDelete
        action={destroy(passkey.id)}
        title={`Remove “${passkey.name}”?`}
        description="You will no longer be able to sign in with this passkey. You can add a new one at any time."
        confirmLabel="Remove passkey"
        trigger={
          <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-4 w-4" />
            <span className="sr-only">Remove {passkey.name}</span>
          </Button>
        }
      />
    </div>
  );
}
