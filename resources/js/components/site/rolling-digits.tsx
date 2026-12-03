import { cn } from '@/lib/utils';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * A number whose digits roll up to their new value when it changes, like the wheels of
 * a mechanical counter. Each digit is a one-line window over a column of 0–9 that slides
 * by whole lines; anything else (":", "%", spaces) is set as it is. Screen readers get the
 * plain value. Without motion the digits change in place.
 */
export function RollingDigits({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn('inline-flex tabular-nums', className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        {value.split('').map((character, index, characters) => {
          const digit = DIGITS.indexOf(character);
          // Keyed from the right, so the ones stay the ones when 9 becomes 10.
          const key = characters.length - index;

          if (digit === -1) {
            return (
              <span key={key} className="whitespace-pre">
                {character}
              </span>
            );
          }

          return (
            <span key={key} className="relative inline-block h-[1lh] overflow-hidden">
              {/* Keeps the window one digit wide. */}
              <span className="invisible">0</span>
              <span
                className="absolute inset-x-0 top-0 flex flex-col motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.2,0.7,0.2,1)]"
                style={{ transform: `translateY(-${digit * 10}%)` }}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="h-[1lh]">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
