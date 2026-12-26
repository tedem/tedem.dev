import { Form, Head, setLayoutProps } from '@inertiajs/react';
import { useMemo, useRef, useState } from 'react';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { OtpField } from '@/ui/otp-field';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
  const [showRecoveryInput, setShowRecoveryInput] = useState<boolean>(false);
  const [code, setCode] = useState<string>('');
  const codeInput = useRef<HTMLInputElement>(null);

  const authConfigContent = useMemo<{
    title: string;
    description: string;
    toggleText: string;
  }>(() => {
    if (showRecoveryInput) {
      return {
        title: 'Recovery code',
        description: 'Please confirm access to your account by entering one of your emergency recovery codes.',
        toggleText: 'log in using an authentication code',
      };
    }

    return {
      title: 'Authentication code',
      description: 'Enter the authentication code provided by your authenticator application.',
      toggleText: 'log in using a recovery code',
    };
  }, [showRecoveryInput]);

  setLayoutProps({
    title: authConfigContent.title,
    description: authConfigContent.description,
  });

  const toggleRecoveryMode = (clearErrors: () => void): void => {
    setShowRecoveryInput(!showRecoveryInput);
    clearErrors();
    setCode('');
  };

  return (
    <>
      <Head title="Two-factor authentication" />

      <div>
        <Form
          {...store.form()}
          className="flex flex-col gap-6"
          onError={() => {
            setCode('');
            codeInput.current?.focus();
          }}
        >
          {({ errors, processing, clearErrors }) => (
            <>
              {showRecoveryInput ? (
                <div className="grid gap-2">
                  <Input
                    id="recovery_code"
                    name="recovery_code"
                    aria-label="Recovery code"
                    {...fieldError('recovery_code', errors.recovery_code)}
                    type="text"
                    placeholder="Enter recovery code"
                    autoFocus={showRecoveryInput}
                    required
                  />
                  <InputError field="recovery_code" message={errors.recovery_code} />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-center">
                  <div className="flex w-full items-center justify-center">
                    <OtpField
                      ref={codeInput}
                      id="code"
                      name="code"
                      aria-label="Authentication code"
                      {...fieldError('code', errors.code)}
                      length={OTP_MAX_LENGTH}
                      value={code}
                      onChange={(value) => setCode(value)}
                      // Not disabled, which would take the focus away.
                      readOnly={processing}
                      autoFocus
                    />
                  </div>
                  <InputError field="code" message={errors.code} />
                </div>
              )}

              <Button type="submit" className="w-full" disabled={processing}>
                Continue
              </Button>

              <div className="text-muted-foreground text-center text-sm">
                <span>or you can </span>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0"
                  onClick={() => toggleRecoveryMode(clearErrors)}
                >
                  {authConfigContent.toggleText}
                </Button>
              </div>
            </>
          )}
        </Form>
      </div>
    </>
  );
}
