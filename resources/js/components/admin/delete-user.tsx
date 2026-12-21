import { Form } from '@inertiajs/react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Admin/Settings/ProfileController';
import SettingsSection from '@/components/admin/settings-section';
import InputError from '@/components/shared/form/input-error';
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

export default function DeleteUser() {
  const passwordInput = useRef<HTMLInputElement>(null);

  return (
    <SettingsSection title="Delete account" description="Delete your account and all of its resources">
      <div className="border-destructive/30 bg-destructive/[0.03] space-y-4 rounded-2xl border p-6">
        <div className="space-y-1">
          <p className="text-destructive text-sm font-medium">This cannot be undone</p>
          <p className="text-muted-foreground text-sm">Your account and everything in it are deleted for good.</p>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive" data-test="delete-user-button">
              Delete account
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>Are you sure you want to delete your account?</DialogTitle>
            <DialogDescription>
              Once your account is deleted, all of its resources and data will also be permanently deleted. Please enter
              your password to confirm you would like to permanently delete your account.
            </DialogDescription>

            <Form
              {...ProfileController.destroy.form()}
              options={{
                preserveScroll: true,
              }}
              onError={() => passwordInput.current?.focus()}
              resetOnSuccess
              className="space-y-6"
            >
              {({ resetAndClearErrors, processing, errors }) => (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="password" className="sr-only">
                      Password
                    </Label>

                    <PasswordInput
                      id="password"
                      name="password"
                      ref={passwordInput}
                      placeholder="Password"
                      autoComplete="current-password"
                    />

                    <InputError message={errors.password} />
                  </div>

                  <DialogFooter className="gap-2">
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
