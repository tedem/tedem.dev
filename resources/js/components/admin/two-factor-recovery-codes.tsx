import { Eye, EyeOff, LockKeyhole, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import AlertError from '@/components/admin/alert-error';
import { ConfirmRequest } from '@/components/admin/confirm-dialog';
import { Button } from '@/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/card';
import { regenerateRecoveryCodes } from '@/routes/two-factor';

type Props = {
  recoveryCodesList: string[];
  fetchRecoveryCodes: () => Promise<void>;
  errors: string[];
};

export default function TwoFactorRecoveryCodes({ recoveryCodesList, fetchRecoveryCodes, errors }: Props) {
  const [codesAreVisible, setCodesAreVisible] = useState<boolean>(false);
  const codesSectionRef = useRef<HTMLDivElement | null>(null);
  const canRegenerateCodes = recoveryCodesList.length > 0 && codesAreVisible;

  const toggleCodesVisibility = useCallback(async () => {
    if (!codesAreVisible && !recoveryCodesList.length) {
      await fetchRecoveryCodes();
    }

    setCodesAreVisible(!codesAreVisible);

    if (!codesAreVisible) {
      setTimeout(() => {
        codesSectionRef.current?.scrollIntoView({ block: 'nearest' });
      });
    }
  }, [codesAreVisible, recoveryCodesList.length, fetchRecoveryCodes]);

  useEffect(() => {
    if (!recoveryCodesList.length) {
      void fetchRecoveryCodes();
    }
  }, [recoveryCodesList.length, fetchRecoveryCodes]);

  const RecoveryCodeIconComponent = codesAreVisible ? EyeOff : Eye;

  return (
    <Card size="sm" className="rounded-xl data-[size=sm]:gap-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-3">
          <LockKeyhole className="size-5" aria-hidden="true" />
          Recovery codes
        </CardTitle>
        <CardDescription>
          Recovery codes let you regain access if you lose your authenticator app. Store them in a secure password
          manager.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3 select-none sm:flex-row sm:items-center sm:justify-between sm:gap-2">
          <Button
            id="recovery-codes-toggle"
            onClick={toggleCodesVisibility}
            className="w-fit"
            aria-expanded={codesAreVisible}
            aria-controls="recovery-codes-section"
          >
            <RecoveryCodeIconComponent data-icon="inline-start" aria-hidden="true" />
            {codesAreVisible ? 'Hide' : 'View'} recovery codes
          </Button>

          {canRegenerateCodes && (
            <ConfirmRequest
              action={regenerateRecoveryCodes()}
              title="Regenerate recovery codes?"
              description="The codes you have now stop working at once. Save the new ones in your password manager."
              confirmLabel="Regenerate codes"
              onDone={() => void fetchRecoveryCodes()}
              trigger={
                <Button type="button" variant="secondary" aria-describedby="regenerate-warning">
                  <RefreshCw data-icon="inline-start" /> Regenerate codes
                </Button>
              }
            />
          )}
        </div>
        <div
          id="recovery-codes-section"
          className={`relative overflow-hidden transition-opacity duration-300 ${codesAreVisible ? 'h-auto opacity-100' : 'h-0 opacity-0'}`}
          aria-hidden={!codesAreVisible}
        >
          <div className="mt-3 flex flex-col gap-3">
            {errors?.length ? (
              <AlertError errors={errors} />
            ) : (
              <>
                <div
                  ref={codesSectionRef}
                  className="bg-muted grid gap-1 rounded-lg p-4 font-mono text-sm"
                  role="list"
                  aria-label="Recovery codes"
                >
                  {recoveryCodesList.length ? (
                    recoveryCodesList.map((code, index) => (
                      <div key={index} role="listitem" className="select-text">
                        {code}
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col gap-2" aria-label="Loading recovery codes">
                      {Array.from({ length: 8 }, (_, index) => (
                        <div
                          key={index}
                          className="bg-muted-foreground/20 h-4 animate-pulse rounded-sm"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="text-muted-foreground text-xs select-none">
                  <p id="regenerate-warning">
                    Each recovery code can be used once to access your account and will be removed after use. If you
                    need more, click <span className="font-bold">Regenerate codes</span> above.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
