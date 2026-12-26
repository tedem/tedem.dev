import { Form } from '@inertiajs/react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Admin/Settings/ProfileController';
import SettingsSection from '@/components/admin/settings-section';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import PasswordInput from '@/components/shared/form/password-input';
import { Button } from '@/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/ui/dialog';
import { Label } from '@/ui/label';

export default function DeleteUser({ isOnlyAdmin }: { isOnlyAdmin: boolean }) {
  const passwordInput = useRef<HTMLInputElement>(null);

  return (
    <SettingsSection title="Delete account" description="Delete your account and its passkeys">
      <div className="border-destructive/30 bg-destructive/[0.03] flex flex-col items-start gap-6 rounded-xl border p-4">
        <div className="flex flex-col gap-2">
          <p className="text-destructive text-sm font-medium">This can't be undone</p>
          <p className="text-muted-foreground text-sm">
            Your account and its passkeys are deleted for good. Posts and your replies to comments stay on the site.
          </p>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive" data-test="delete-user-button">
              Delete account
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription asChild>
              <div className="-mt-4 grid gap-4 leading-6 text-pretty">
                <p>The account and its passkeys are deleted for good. Enter your password to confirm.</p>
                {isOnlyAdmin && (
                  <p className="text-destructive font-medium">
                    This is the only admin account. Without it, nobody can manage the site until you create another one
                    on the server.
                  </p>
                )}
              </div>
            </DialogDescription>

            <Form
              {...ProfileController.destroy.form()}
              options={{
                preserveScroll: true,
              }}
              onError={() => passwordInput.current?.focus()}
              resetOnSuccess
              className="flex flex-col gap-6"
            >
              {({ resetAndClearErrors, processing, errors }) => (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="password" className="sr-only">
                      Password
                    </Label>

                    <PasswordInput
                      id="password"
                      {...fieldError('password', errors.password)}
                      name="password"
                      ref={passwordInput}
                      placeholder="Password"
                      autoComplete="current-password"
                    />

                    <InputError field="password" message={errors.password} />
                  </div>

                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="secondary" onClick={() => resetAndClearErrors()}>
                        Cancel
                      </Button>
                    </DialogClose>

                    <Button variant="destructive" disabled={processing} asChild>
                      <button type="submit" data-test="confirm-delete-user-button">
                        Delete account
                      </button>
                    </Button>
                  </DialogFooter>
                </>
              )}
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </SettingsSection>
  );
}
