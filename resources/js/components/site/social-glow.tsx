import type { SocialLink } from '@/content/profile';

/**
 * An account's own colors behind its card, the way a product's icon lights its card on
 * /projects: a glow from the top right corner and a weaker one from the bottom left, brighter
 * while the pointer is on the card. `mark` adds the account's logo, large and faint, running
 * off the corner. The card needs `group relative isolate overflow-hidden`.
 */
export function SocialGlow({ social, mark = false }: { social: SocialLink; mark?: boolean }) {
  const [main, second, third] = social.colors;
  const Icon = social.icon;
  const glow = (color: string, strength: number) => `color-mix(in oklab, ${color} ${strength}%, transparent)`;

  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <span
        className="absolute inset-0 opacity-70 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          backgroundImage: [
            `radial-gradient(75% 95% at 100% 0%, ${glow(main, 42)}, transparent)`,
            `radial-gradient(60% 80% at 62% 0%, ${glow(second, 26)}, transparent)`,
            `radial-gradient(70% 80% at 0% 100%, ${glow(third, 20)}, transparent)`,
          ].join(', '),
        }}
      />
      {mark && (
        <Icon
          className="absolute -right-6 -bottom-8 size-36 -rotate-12 opacity-15 transition-[rotate,opacity] duration-500 group-hover:opacity-25 motion-safe:group-hover:-rotate-6"
          style={{ color: main }}
        />
      )}
    </span>
  );
}
