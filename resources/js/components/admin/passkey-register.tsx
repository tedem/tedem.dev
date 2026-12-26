import { usePasskeyRegister } from '@laravel/passkeys/react';
import { useState } from 'react';
import InputError from '@/components/shared/form/input-error';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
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
  const { register, isLoading, error, isSupported } = usePasskeyRegister({
    // Explicit routes: The library's defaults (/user/passkeys) miss the /admin prefix.
    routes: {
      options: registrationOptions().url,
      submit: store().url,
    },
    onSuccess: () => {
      setName(suggestedName());
      setShowForm(false);
      onSuccess();
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      return;
    }

    await register(name);
  };

  const handleCancel = () => {
    setShowForm(false);
    setName(suggestedName());
  };

  if (!isSupported) {
    return <div className="text-muted-foreground text-sm">Passkeys aren't supported in this browser.</div>;
  }

  if (!showForm) {
    return (
      <Button variant="outline" className="self-start" onClick={() => setShowForm(true)}>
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

      {error && <InputError role="alert" message={error} />}

      <div className="flex gap-2">
        <Button type="submit" disabled={isLoading || !name.trim()}>
          {isLoading ? 'Registering...' : 'Register passkey'}
        </Button>
        <Button type="button" variant="ghost" onClick={handleCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
