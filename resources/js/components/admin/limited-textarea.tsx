import { type ComponentProps, useState } from 'react';
import { Textarea } from '@/ui/textarea';
import { cn } from '@/lib/utils';

/** A textarea that says how much still fits, since the browser stops at `maxLength` without a word. */
export default function LimitedTextarea({
  id,
  maxLength,
  defaultValue = '',
  'aria-describedby': describedBy,
  ...props
}: Omit<ComponentProps<'textarea'>, 'value' | 'onChange' | 'defaultValue'> & {
  id: string;
  maxLength: number;
  defaultValue?: string;
}) {
  const [length, setLength] = useState(defaultValue.length);
  const left = Math.max(0, maxLength - length);

  return (
    <>
      <Textarea
        id={id}
        maxLength={maxLength}
        defaultValue={defaultValue}
        onChange={(event) => setLength(event.target.value.length)}
        aria-describedby={cn(`${id}-left`, describedBy)}
        {...props}
      />
      <p id={`${id}-left`} className="text-muted-foreground text-xs">
        <span className={cn('tabular-nums', left < 20 && 'text-foreground font-medium')}>
          {left.toLocaleString('en-US')}
        </span>{' '}
        {left === 1 ? 'character' : 'characters'} left.
      </p>
    </>
  );
}
