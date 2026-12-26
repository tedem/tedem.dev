import { usePasskeyRegister } from '@laravel/passkeys/react';
import { useRef, useState } from 'react';
import InputError from '@/components/shared/form/input-error';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { passkeyError } from '@/lib/passkey-error';
import { registrationOptions, store } from '@/routes/passkey';

type Props = {
  onSuccess: () => void;
};

/** "Chrome on Mac", from the browser this is. */
function suggestedName() {
  const ua = navigator.userAgent;

  const browser = [
    { pattern: /Edg|Edge/, name: 'Edge' },
    { pattern: /OPR|Opera|OPiOS/, name: 'Opera' },
    { pattern: /Firefox|FxiOS/, name: 'Firefox' },
    { pattern: /Chrome|CriOS/, name: 'Chrome' },
    { pattern: /Safari/, name: 'Safari' },
  ].find(({ pattern }) => pattern.test(ua))?.name;

  const os = [
    { pattern: /iPhone/, name: 'iPhone' },
    { pattern: /iPad|Macintosh(?=.*Mobile)/, name: 'iPad' },
    { pattern: /Android/, name: 'Android' },
    { pattern: /Mac/, name: 'Mac' },
    { pattern: /Windows/, name: 'Windows' },
  ].find(({ pattern }) => pattern.test(ua))?.name;

  return [browser, os].filter(Boolean).join(' on ') || '';
}

export default function PasskeyRegistration({ onSuccess }: Props) {
  const [name, setName] = useState(suggestedName);

  const [showForm, setShowForm] = useState(false);
  // Since the form was opened: The library keeps the error of the last try.
  const [tried, setTried] = useState(false);
  // The form goes away with the button that was pressed in it.
  const closed = useRef(false);
  const { register, isLoading, errorInstance, isSupported } = usePasskeyRegister({
    // Explicit routes: The library's defaults (/user/passkeys) miss the /admin prefix.
    routes: {
      options: registrationOptions().url,
      submit: store().url,
    },
    onSuccess: () => {
      close();
      onSuccess();
    },
  });

  function close() {
    closed.current = true;
    setShowForm(false);
    setTried(false);
    setName(suggestedName());
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isLoading || !name.trim()) {
      return;
    }

    setTried(true);
    await register(name);
  };

  if (!isSupported) {
    return <div className="text-muted-foreground text-sm">Passkeys aren't supported in this browser.</div>;
  }

  if (!showForm) {
    return (
      <Button
        ref={(button) => {
          if (!button || !closed.current) return;
          closed.current = false;
          button.focus();
        }}
        variant="outline"
        className="self-start"
        onClick={() => setShowForm(true)}
      >
        Add passkey
      </Button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border-border bg-muted/50 flex flex-col gap-6 rounded-xl border p-4">
      <div className="grid gap-2">
        <Label htmlFor="passkey-name">Passkey name</Label>
        <Input
          id="passkey-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="For example, MacBook Pro or iPhone"
          className="border-foreground/20 block w-full"
          autoFocus
        />
        <p className="text-muted-foreground text-xs">A name helps you identify this passkey later.</p>
      </div>

      {tried && <InputError role="alert" message={passkeyError(errorInstance)} />}

      <div className="flex gap-2">
        {/* aria-disabled while it runs, so the focus is still here for another try. */}
        <Button
          type="submit"
          disabled={!name.trim()}
          aria-disabled={isLoading}
          className="aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
          {isLoading ? 'Registering...' : 'Register passkey'}
        </Button>
        <Button type="button" variant="ghost" onClick={close}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
