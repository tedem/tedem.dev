import { Form } from '@inertiajs/react';
import { Check, Copy, ScanLine } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AlertError from '@/components/admin/alert-error';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { OtpField } from '@/ui/otp-field';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/ui/dialog';
import { Spinner } from '@/ui/spinner';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { confirm } from '@/routes/two-factor';

function GridScanIcon() {
  return (
    <div className="border-border bg-card mb-6 rounded-full border p-0.5 shadow-sm">
      <div className="border-border bg-muted relative overflow-hidden rounded-full border p-2">
        <div className="absolute inset-0 grid grid-cols-5 opacity-50">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={`col-${i + 1}`} className="border-border border-r last:border-r-0" />
          ))}
        </div>
        <div className="absolute inset-0 grid grid-rows-5 opacity-50">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={`row-${i + 1}`} className="border-border border-b last:border-b-0" />
          ))}
        </div>
        <ScanLine className="text-foreground relative z-20 size-6" />
      </div>
    </div>
  );
}

function TwoFactorSetupStep({
  qrCodeSvg,
  manualSetupKey,
  buttonText,
  onNextStep,
  errors,
}: {
  qrCodeSvg: string | null;
  manualSetupKey: string | null;
  buttonText: string;
  onNextStep: () => void;
  errors: string[];
}) {
  const { status, copy } = useCopyToClipboard();
  const IconComponent = status === 'copied' ? Check : Copy;

  return (
    <>
      {errors?.length ? (
        <AlertError errors={errors} />
      ) : (
        <>
          <div className="flex max-w-full overflow-hidden">
            <div className="border-border mx-auto aspect-square w-64 max-w-full rounded-lg border">
              <div className="z-10 flex h-full w-full items-center justify-center p-4">
                {qrCodeSvg ? (
                  // Dark on white in the dark theme too: Many apps can't read an inverted code.
                  <div
                    className="aspect-square w-full rounded-sm bg-white p-2 [&_svg]:size-full"
                    dangerouslySetInnerHTML={{
                      __html: qrCodeSvg,
                    }}
                  />
                ) : (
                  <Spinner />
                )}
              </div>
            </div>
          </div>

          <div className="flex w-full">
            <Button className="w-full" onClick={onNextStep}>
              {buttonText}
            </Button>
          </div>

          <div className="relative flex w-full items-center justify-center">
            <div className="bg-border absolute inset-0 top-1/2 h-px w-full" />
            <span className="bg-card relative px-2 py-1">or, enter the code manually</span>
          </div>

          <div className="flex w-full gap-2">
            {!manualSetupKey ? (
              <div className="bg-muted flex h-9 w-full items-center justify-center rounded-md">
                <Spinner />
              </div>
            ) : (
              <>
                <Input
                  readOnly
                  value={manualSetupKey}
                  aria-label="Setup key"
                  className="font-mono"
                  onFocus={(event) => event.currentTarget.select()}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Copy setup key"
                  onClick={() => copy(manualSetupKey)}
                >
                  <IconComponent aria-hidden="true" />
                </Button>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}

function TwoFactorVerificationStep({ onClose, onBack }: { onClose: () => void; onBack: () => void }) {
  const [code, setCode] = useState<string>('');
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => {
      codeInput.current?.focus();
    }, 0);
  }, []);

  return (
    <Form
      {...confirm.form()}
      onSuccess={() => onClose()}
      onError={() => {
        setCode('');
        codeInput.current?.focus();
      }}
    >
      {({
        processing,
        errors,
      }: {
        processing: boolean;
        errors?: { confirmTwoFactorAuthentication?: { code?: string } };
      }) => (
        <>
          <div className="relative flex w-full flex-col gap-6">
            <div className="flex w-full flex-col items-center gap-2">
              <OtpField
                ref={codeInput}
                id="otp"
                {...fieldError('otp', errors?.confirmTwoFactorAuthentication?.code)}
                name="code"
                aria-label="Authentication code"
                length={OTP_MAX_LENGTH}
                value={code}
                onChange={setCode}
                // Not disabled, which would take the focus away.
                readOnly={processing}
                autoFocus
              />
              <InputError field="otp" message={errors?.confirmTwoFactorAuthentication?.code} />
            </div>

            <div className="flex w-full gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={onBack} disabled={processing}>
                Back
              </Button>
              <Button type="submit" className="flex-1" disabled={processing || code.length < OTP_MAX_LENGTH}>
                Confirm
              </Button>
            </div>
          </div>
        </>
      )}
    </Form>
  );
}

type Props = {
  isOpen: boolean;
  onClose: () => void;
  requiresConfirmation: boolean;
  twoFactorEnabled: boolean;
  qrCodeSvg: string | null;
  manualSetupKey: string | null;
  clearSetupData: () => void;
  fetchSetupData: () => Promise<void>;
  errors: string[];
};

export default function TwoFactorSetupModal({
  isOpen,
  onClose,
  requiresConfirmation,
  twoFactorEnabled,
  qrCodeSvg,
  manualSetupKey,
  clearSetupData,
  fetchSetupData,
  errors,
}: Props) {
  const [showVerificationStep, setShowVerificationStep] = useState<boolean>(false);

  const modalConfig = useMemo<{
    title: string;
    description: string;
    buttonText: string;
  }>(() => {
    if (twoFactorEnabled) {
      return {
        title: 'Two-factor authentication enabled',
        description:
          'Two-factor authentication is now enabled. Scan the QR code or enter the setup key in your authenticator app.',
        buttonText: 'Close',
      };
    }

    if (showVerificationStep) {
      return {
        title: 'Verify authentication code',
        description: 'Enter the six-digit code from your authenticator app',
        buttonText: 'Continue',
      };
    }

    return {
      title: 'Enable two-factor authentication',
      description:
        'To finish enabling two-factor authentication, scan the QR code or enter the setup key in your authenticator app',
      buttonText: 'Continue',
    };
  }, [twoFactorEnabled, showVerificationStep]);

  const resetModalState = useCallback(() => {
    if (twoFactorEnabled) {
      clearSetupData();
    }

    setShowVerificationStep(false);
  }, [clearSetupData, twoFactorEnabled]);

  const handleClose = useCallback(() => {
    resetModalState();
    onClose();
  }, [onClose, resetModalState]);

  const handleModalNextStep = useCallback(() => {
    if (requiresConfirmation) {
      setShowVerificationStep(true);

      return;
    }

    clearSetupData();
    handleClose();
  }, [requiresConfirmation, clearSetupData, handleClose]);

  const fetchSetupDataRef = useRef(fetchSetupData);

  useEffect(() => {
    fetchSetupDataRef.current = fetchSetupData;
  }, [fetchSetupData]);

  useEffect(() => {
    if (isOpen && !qrCodeSvg) {
      void fetchSetupDataRef.current();
    }
  }, [isOpen, qrCodeSvg]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        onCloseAutoFocus={(event) => {
          // What opened it is gone once two-factor authentication is on: The recovery codes come next.
          const next = twoFactorEnabled && document.getElementById('recovery-codes-toggle');
          if (!next) return;
          event.preventDefault();
          next.focus();
        }}
      >
        <DialogHeader className="flex items-center justify-center">
          <GridScanIcon />
          <DialogTitle>{modalConfig.title}</DialogTitle>
          <DialogDescription className="text-center">{modalConfig.description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6">
          {showVerificationStep ? (
            <TwoFactorVerificationStep onClose={handleClose} onBack={() => setShowVerificationStep(false)} />
          ) : (
            <TwoFactorSetupStep
              qrCodeSvg={qrCodeSvg}
              manualSetupKey={manualSetupKey}
              buttonText={modalConfig.buttonText}
              onNextStep={handleModalNextStep}
              errors={errors}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
