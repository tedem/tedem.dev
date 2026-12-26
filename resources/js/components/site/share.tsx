import { Bluesky, X } from '@/components/shared/icons/brands';
import { buttonVariants } from '@/ui/button';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { usePage } from '@inertiajs/react';
import { Check, Link2, Linkedin, Mail } from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';

/*
 * Sharing a post: plain links to each network's own share page, opened in a new tab.
 * No widgets or scripts from those networks load here, so nothing is sent to them
 * unless the reader clicks (the privacy policy promises no third-party trackers).
 * Plus "Copy link", and the device's own share sheet where the browser has one.
 */

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

type Target = {
  name: string;
  href: string;
  icon: Icon;
  /** Opens in a new tab; email opens the mail app instead. */
  external: boolean;
};

/** Hacker News has no icon set here; its mark is a "Y" in a square. */
function HackerNews({ className }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <rect x="1" y="1" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 4.5 8 9l3-4.5M8 9v3" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** The post's absolute address, built from the app URL so server and browser agree. */
export function useShareUrl(path: string) {
  const { appUrl } = usePage().props;
  return new URL(path, appUrl).href;
}

function useTargets(title: string, url: string): Target[] {
  const t = useMessages();
  const u = encodeURIComponent(url);
  const text = encodeURIComponent(title);

  return [
    { name: 'X', href: `https://x.com/intent/post?text=${text}&url=${u}`, icon: X, external: true },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
      icon: Linkedin,
      external: true,
    },
    {
      name: 'Bluesky',
      href: `https://bsky.app/intent/compose?text=${encodeURIComponent(`${title} ${url}`)}`,
      icon: Bluesky,
      external: true,
    },
    {
      name: 'Hacker News',
      href: `https://news.ycombinator.com/submitlink?u=${u}&t=${text}`,
      icon: HackerNews,
      external: true,
    },
    {
      name: t.posts.share.email,
      href: `mailto:?subject=${text}&body=${encodeURIComponent(t.posts.share.emailBody(title, url))}`,
      icon: Mail,
      external: false,
    },
  ];
}

function CopyButton({ url, variant }: { url: string; variant: 'plain' | 'icon' }) {
  const t = useMessages();
  const { status, copy } = useCopyToClipboard();
  const copied = status === 'copied';
  const label = copied ? t.posts.linkCopied : t.posts.copyLink;
  const Icon = copied ? Check : Link2;

  return (
    <button
      type="button"
      onClick={() => copy(url, t.posts.copyFailed)}
      aria-label={label}
      title={label}
      className={cn(
        variant === 'icon' ? iconButton : plainIcon,
        copied && (variant === 'icon' ? 'border-foreground text-foreground' : 'text-foreground'),
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      <span className="sr-only" aria-live="polite">
        {copied ? t.posts.linkCopied : ''}
      </span>
    </button>
  );
}

const plainIcon = buttonVariants({ variant: 'ghost', size: 'icon', className: 'text-muted-foreground' });

const iconButton = buttonVariants({ variant: 'outline', size: 'icon-lg', className: 'text-muted-foreground' });

/**
 * Icons without frames, for the post sidebar. Names show on hover and are read out. The row
 * reaches out by the room in a button, so the first icon lines up with the text over it.
 */
export function ShareIcons({ title, url }: { title: string; url: string }) {
  const t = useMessages();
  const targets = useTargets(title, url);

  return (
    <ul role="list" className="-mx-[calc((2.25rem-1rem)/2)] flex flex-wrap items-center gap-1">
      {targets.map(({ name, href, icon: Icon, external }) => {
        const label = external ? t.posts.share.on(name) : name;

        return (
          <li key={name}>
            <a
              href={href}
              {...(external && { target: '_blank', rel: 'noopener noreferrer' })}
              aria-label={external ? `${label} ${t.common.opensInNewTab}` : label}
              title={label}
              className={plainIcon}
            >
              <Icon className="size-4" />
            </a>
          </li>
        );
      })}
      <li>
        <CopyButton url={url} variant="plain" />
      </li>
    </ul>
  );
}
