type Options = Record<string, Record<string, string>>;

type Choice<T extends Options> = { [K in keyof T]?: keyof T[K] | null };

/**
 * The classes of a component from the options it was given: a base, one set of classes per
 * option value, and the value each option takes when none is given. A class passed as
 * `className` comes last. The classes are only joined, not merged; the component merges
 * them with cn() where a caller's class has to win.
 */
export function variants<T extends Options>(base: string, options: T, defaults: { [K in keyof T]: keyof T[K] }) {
  return (choice: Choice<T> & { className?: string } = {}): string =>
    [
      base,
      ...Object.keys(options).map((key) => {
        const value = choice[key as keyof T];

        return value === null ? undefined : options[key][(value ?? defaults[key as keyof T]) as string];
      }),
      choice.className,
    ]
      .filter(Boolean)
      .join(' ');
}

/** The option values a variants() function takes, for a component's props. */
export type VariantProps<F> = F extends (choice: infer C) => string ? Omit<NonNullable<C>, 'className'> : never;
