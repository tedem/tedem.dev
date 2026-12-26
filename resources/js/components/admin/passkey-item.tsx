import { KeyRound, Trash2 } from 'lucide-react';
import { destroy } from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyRegistrationController';
import { ConfirmDelete } from '@/components/admin/confirm-dialog';
import { Button } from '@/ui/button';
import type { Passkey } from '@/types/auth';

export default function PasskeyItem({ passkey }: { passkey: Passkey }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b p-4 last:border-b-0">
      <div className="flex min-w-0 items-center gap-3">
        <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-full">
          <KeyRound className="text-muted-foreground size-5" />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="min-w-0 font-medium tracking-tight wrap-anywhere">{passkey.name}</p>
            {passkey.authenticator && (
              <span className="bg-muted text-muted-foreground ring-border chip ring-1 ring-inset">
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
        title={`Remove "${passkey.name}"?`}
        description="You'll no longer be able to sign in with this passkey. You can add a new one at any time."
        confirmLabel="Remove passkey"
        trigger={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 />
            <span className="sr-only">Remove {passkey.name}</span>
          </Button>
        }
      />
    </div>
  );
}
