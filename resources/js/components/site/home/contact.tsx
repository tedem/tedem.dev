import { SteadyLabel } from '@/components/site/steady-label';
import { AskInvite } from '@/components/site/ask/invite';
import { StatusDot } from '@/components/site/status-dot';
import { cell, CellLabel, Cells, HomeSection } from '@/components/site/home/section';
import { Button } from '@/ui/button';
import { cn } from '@/lib/utils';
import { ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { SocialGlow } from '@/components/site/social-glow';
import { EMAIL, MAILTO, SOCIALS, type SocialLink } from '@/content/profile';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { useMessages, useRoutes } from '@/i18n';
import { Link } from '@inertiajs/react';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

function AvailabilityStatus() {
  const t = useMessages();

  return (
    <div className="flex items-center gap-1.5">
      <StatusDot />
      <CellLabel>{t.contact.availability}</CellLabel>
    </div>
  );
}

function EmailCard() {
  const { status, copy } = useCopyToClipboard();
  const copied = status === 'copied';
  const t = useMessages();
  const routes = useRoutes();

  return (
    <div
      className={cn(
        cell,
        'relative isolate flex flex-col gap-6 overflow-hidden md:flex-row md:items-end md:justify-between',
      )}
    >
      {/* A green light behind the address, the color of the status dot: The door is open. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 -z-10 size-72 rounded-full bg-emerald-500 opacity-[0.1] blur-3xl dark:opacity-[0.16]"
      />
      <div>
        <AvailabilityStatus />

        <a
          href={MAILTO}
          className={cn(
            'hover:text-muted-foreground active:text-muted-foreground touch-hit mt-8 block text-[min(2rem,9.5vw)]/[1.1] font-medium tracking-[-0.04em] break-all transition-colors sm:text-[2.5rem]/[1.05]',
            focusRing,
          )}
        >
          {EMAIL}
        </a>
        <p className="text-muted-foreground mt-3 text-sm">{t.contact.replyTime}</p>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2">
        <Button size="lg" asChild>
          {/* To the form, like the button of the same name in the header. The address itself opens the mail app. */}
          <Link prefetch href={routes.contact().url}>
            {t.contact.getInTouch}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
        <Button size="lg" variant="outline" type="button" onClick={() => copy(EMAIL, t.contact.copyError)}>
          {copied ? (
            <Check data-icon="inline-start" aria-hidden="true" />
          ) : (
            <Copy data-icon="inline-start" aria-hidden="true" />
          )}
          <SteadyLabel
            labels={[t.contact.copyEmail, t.contact.copied]}
            shown={copied ? t.contact.copied : t.contact.copyEmail}
          />
        </Button>

        {/* Announces success, as the button label alone isn't announced. A failure has a note of its own. */}
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {copied ? t.contact.copiedMessage : ''}
        </span>
      </div>
    </div>
  );
}

/** One account as a cell: the icon at the top, the name and handle at the bottom. */
function SocialCell({ social }: { social: SocialLink }) {
  const { href, label, handle, icon: Icon } = social;
  const t = useMessages();

  return (
    <li className="flex">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          cell,
          'group hover:bg-card active:bg-muted relative isolate flex flex-1 flex-col gap-8 overflow-hidden transition-[background-color,translate] motion-safe:hover:-translate-y-0.5 max-sm:p-4',
          focusRing,
        )}
      >
        <SocialGlow social={social} mark />
        <span className="flex items-start justify-between">
          <span aria-hidden="true" className="glass flex size-10 items-center justify-center rounded-full">
            <Icon className="size-5" />
          </span>
          <ArrowUpRight
            className="text-subtle group-hover:text-foreground size-4 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
        <span>
          <span className="block text-sm font-medium">{label}</span>
          <span className="text-muted-foreground mt-0.5 block truncate text-sm">{handle}</span>
          <span className="sr-only">{t.common.opensInNewTab}</span>
        </span>
      </a>
    </li>
  );
}

export default function Contact() {
  const t = useMessages();

  return (
    <HomeSection id="contact" eyebrow={t.nav.contact} title={t.contact.title} description={t.contact.description}>
      <Cells columns={1}>
        <EmailCard />
      </Cells>

      <Cells columns={1}>
        <AskInvite />
      </Cells>

      {/* The accounts, one cell each, in a grid of their own under the address. */}
      <h3 className="sr-only">{t.common.elsewhere}</h3>
      <Cells as="ul" columns={SOCIALS.length} from="lg" className="grid-cols-2">
        {SOCIALS.map((social) => (
          <SocialCell key={social.label} social={social} />
        ))}
      </Cells>
    </HomeSection>
  );
}
