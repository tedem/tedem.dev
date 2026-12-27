import { useId, useState, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * A code of a few digits, one box per digit. It's a single field underneath, so pasting,
 * the phone's offer of a code from a message, and the keyboard all work as in any field; the
 * boxes only draw what is typed and where the next digit goes. It takes no `maxLength`, which
 * would cut "123 456" before the space is taken out.
 */
export function OtpField({
  length,
  value,
  onChange,
  className,
  id,
  disabled,
  ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'maxLength'> & {
  length: number;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const fallback = useId();
  const [own, setOwn] = useState('');
  const [focused, setFocused] = useState(false);
  const code = value ?? own;

  const change = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    setOwn(digits);
    onChange?.(digits);
  };

  return (
    <div data-slot="otp-field" className={cn('relative flex items-center has-disabled:opacity-50', className)}>
      <div
        data-slot="otp-field-group"
        aria-hidden="true"
        className="has-aria-invalid:border-destructive has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40 flex items-center rounded-md has-aria-invalid:ring-3"
      >
        {Array.from({ length }, (_, index) => {
          const active = focused && index === Math.min(code.length, length - 1);

          return (
            <div
              key={index}
              data-slot="otp-field-slot"
              data-active={active}
              aria-invalid={props['aria-invalid']}
              className="border-field aria-invalid:border-destructive data-[active=true]:border-ring data-[active=true]:ring-ring data-[active=true]:aria-invalid:border-destructive data-[active=true]:aria-invalid:ring-destructive/20 dark:bg-input/30 dark:data-[active=true]:aria-invalid:ring-destructive/40 relative flex size-9 items-center justify-center border-y border-r text-sm shadow-xs transition-[color,background-color,border-color,box-shadow] outline-none first:rounded-l-md first:border-l last:rounded-r-md data-[active=true]:z-10 data-[active=true]:ring-3"
            >
              {code[index]}
              {active && code[index] === undefined && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="animate-caret-blink bg-foreground h-4 w-px duration-1000" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <input
        id={id ?? fallback}
        value={code}
        onChange={(event) => change(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern={`\\d{${length}}`}
        spellCheck={false}
        className="field-text absolute inset-0 cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
        {...props}
      />
    </div>
  );
}
