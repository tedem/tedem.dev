import { cell, CellLabel, Cells } from '@/components/site/cells';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/ui/table';
import { GUTTER, PAGE_BOTTOM, SECTION_TOP, SIDEBAR_GRID } from '@/components/site/container';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { sectionTitle } from '@/components/site/section-header';
import SideNav from '@/components/site/side-nav';
import { EMAIL, LEGAL_NAME, MAILTO } from '@/content/profile';
import { formatPostDate, useLocale, useMessages, useRoutes } from '@/i18n';
import {
  type LegalBlock,
  type LegalDocumentKey,
  type LegalSection,
  type LegalTable,
  useLegalDocument,
} from '@/i18n/legal';
import { useLegalNames } from '@/i18n/legal/titles';
import { openCookieSettings } from '@/lib/cookie-consent';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Fragment, type ReactNode, useEffect } from 'react';

/*
 * /terms-of-service and /privacy-policy: one page for both legal documents (the route
 * passes `document`). The title and date, then the side menu column of the home page
 * with the sections in it; on the right a plain-language summary in cells and the full
 * text in numbered sections. The copy lives in i18n/legal, per language.
 */

type LegalPageProps = {
  document: LegalDocumentKey;
};

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const inlineLink = cn(
  'text-foreground decoration-border hover:decoration-foreground active:decoration-foreground underline underline-offset-4 transition-colors',
  focusRing,
);

const number = (index: number) => String(index + 1).padStart(2, '0');

/* -------------------------------------------------------------------------- */
/* Rich text                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Turns the tokens in the legal copy into links: {email}, {owner}, {terms}, {privacy},
 * and {cookieSettings}. Anything else is left as written.
 */
function useRichText() {
  const t = useMessages();
  const routes = useRoutes();
  const names = useLegalNames();

  const tokens: Record<string, ReactNode> = {
    owner: LEGAL_NAME,
    email: (
      <a href={MAILTO} className={inlineLink}>
        {EMAIL}
      </a>
    ),
    terms: (
      <Link href={routes.terms().url} className={inlineLink}>
        {names.terms}
      </Link>
    ),
    privacy: (
      <Link href={routes.privacy().url} className={inlineLink}>
        {names.privacy}
      </Link>
    ),
    cookieSettings: (
      <button type="button" onClick={openCookieSettings} className={inlineLink}>
        {t.legal.cookieSettings}
      </button>
    ),
  };

  return (text: string) =>
    text.split(/(\{\w+\})/).map((part, index) => {
      const token = /^\{(\w+)\}$/.exec(part)?.[1];
      return <Fragment key={index}>{token && token in tokens ? tokens[token] : part}</Fragment>;
    });
}

/* -------------------------------------------------------------------------- */
/* Blocks                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * A real table when the text column is wide enough (a container query, so the sidebar
 * counts); narrower, each row becomes a card of label/value pairs.
 */
function LegalTableView({ table }: { table: LegalTable }) {
  const rich = useRichText();

  return (
    <>
      <div className="border-border hidden overflow-hidden rounded-xl border @3xl:block">
        <Table>
          <TableHeader>
            <TableRow>
              {table.head.map((cell) => (
                <TableHead key={cell} scope="col" className="text-muted-foreground h-11 px-4 text-xs">
                  {cell}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {table.rows.map((row) => (
              <TableRow key={row[0]} className="align-top hover:bg-transparent">
                {row.map((cell, index) => (
                  <TableCell
                    key={index}
                    className={cn(
                      'px-4 py-3 leading-6 whitespace-normal',
                      index === 0 ? 'text-foreground font-medium' : 'text-muted-foreground',
                    )}
                  >
                    {rich(cell)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul role="list" className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @3xl:hidden">
        {table.rows.map((row) => (
          <li key={row[0]} className="border-border rounded-xl border p-4">
            <p className="text-foreground text-sm leading-6 font-medium">{rich(row[0])}</p>
            <dl className="mt-3 flex flex-col gap-3">
              {row.slice(1).map((cell, index) => (
                <div key={index}>
                  <dt className="text-muted-foreground text-xs font-medium">{table.head[index + 1]}</dt>
                  <dd className="text-muted-foreground mt-0.5 text-sm leading-6">{rich(cell)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function Block({ block }: { block: LegalBlock }) {
  const rich = useRichText();

  if (typeof block === 'string') {
    return <p className="text-muted-foreground max-w-[42rem] leading-7 text-pretty">{rich(block)}</p>;
  }

  if ('list' in block) {
    return (
      <ul role="list" className="flex max-w-[42rem] flex-col gap-3">
        {block.list.map((item) => (
          <li key={item} className="text-muted-foreground flex gap-3 leading-7">
            <span className="bg-subtle mt-3 size-1 shrink-0 rounded-full" aria-hidden="true" />
            <span className="min-w-0 text-pretty">{rich(item)}</span>
          </li>
        ))}
      </ul>
    );
  }

  return <LegalTableView table={block.table} />;
}

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

function Header({ documentKey }: { documentKey: LegalDocumentKey }) {
  const locale = useLocale();
  const t = useMessages();
  const routes = useRoutes();
  const doc = useLegalDocument(documentKey);
  const otherKey = documentKey === 'terms' ? 'privacy' : 'terms';
  const other = useLegalDocument(otherKey);

  return (
    <PageIntro title={doc.title} lead={doc.description}>
      <p className="text-muted-foreground flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
        <span>
          {t.legal.updated}{' '}
          <time dateTime={doc.updated} className="text-foreground tabular-nums">
            {formatPostDate(doc.updated, locale)}
          </time>
        </span>
        <Link
          href={routes[otherKey]().url}
          className={cn(
            'group hover:text-foreground active:text-foreground inline-flex items-center gap-2 transition-colors',
            focusRing,
          )}
        >
          {other.title}
          <ArrowRight
            className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </p>
    </PageIntro>
  );
}

/** The plain-language summary: a label in the gutter, then one cell per point. */
function Summary({ points }: { points: readonly string[] }) {
  const t = useMessages();

  return (
    <section aria-labelledby="legal-summary">
      <div className={cn('pb-8 md:pb-10', SECTION_TOP, 'xl:pt-16', GUTTER)}>
        <CellLabel as="h2" id="legal-summary">
          {t.legal.summary}
        </CellLabel>
      </div>

      <Cells columns={2} as="ul">
        {points.map((point, index) => (
          <li key={point} className={cn(cell, 'flex flex-col gap-8')}>
            <span className="text-foreground text-xs font-medium tabular-nums" aria-hidden="true">
              {number(index)}
            </span>
            <span className="text-sm/6 text-pretty">{point}</span>
          </li>
        ))}
      </Cells>

      <p className={cn('text-muted-foreground pt-4 text-xs/5', GUTTER)}>{t.legal.summaryNote}</p>
    </section>
  );
}

/** The sections as a list, for screens without the side column. */
function Contents({ sections }: { sections: readonly LegalSection[] }) {
  const t = useMessages();

  return (
    <nav aria-labelledby="legal-contents" className={cn('xl:hidden', GUTTER)}>
      <div className={cell}>
        <CellLabel as="h2" id="legal-contents">
          {t.legal.contents}
        </CellLabel>

        <ol className="mt-3 grid gap-x-8 md:mt-6 md:grid-cols-2 md:gap-y-3">
          {sections.map((section, index) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className={cn(
                  'text-muted-foreground hover:text-foreground active:text-foreground flex gap-3 text-sm/5 font-medium transition-colors max-md:py-3',
                  focusRing,
                )}
              >
                <span className="text-muted-foreground text-xs/5 font-medium tabular-nums">{number(index)}</span>
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}

function Section({ section, index, total }: { section: LegalSection; index: number; total: number }) {
  return (
    <section
      id={section.id}
      aria-labelledby={`${section.id}-title`}
      className="border-border max-md:first:pt-gutter max-md:last:pb-gutter scroll-mt-24 border-t py-10 first:border-t-0 md:py-12"
    >
      <p className="chip glass text-muted-foreground" aria-hidden="true">
        <span className="text-foreground tabular-nums">{number(index)}</span>
        {`/ ${String(total).padStart(2, '0')}`}
      </p>
      <h2 id={`${section.id}-title`} className={cn('mt-4', sectionTitle)}>
        <a href={`#${section.id}`} className={cn('link-slide', focusRing)}>
          {section.title}
        </a>
      </h2>

      <div className="mt-4 flex flex-col gap-4">
        {section.blocks.map((block, blockIndex) => (
          <Block key={blockIndex} block={block} />
        ))}
      </div>
    </section>
  );
}

function Footnote({ documentKey }: { documentKey: LegalDocumentKey }) {
  const t = useMessages();
  const routes = useRoutes();
  const otherKey = documentKey === 'terms' ? 'privacy' : 'terms';
  const other = useLegalDocument(otherKey);

  const card = cn(
    cell,
    'group hover:bg-card active:bg-muted flex flex-col justify-between gap-8 transition-[background-color,translate] motion-safe:hover:-translate-y-0.5',
    focusRing,
  );

  return (
    <Cells columns={2} className="mt-3 md:mt-4">
      <Link href={routes[otherKey]().url} className={card}>
        <CellLabel>{t.legal.readAlso}</CellLabel>
        <span className="flex items-center justify-between gap-4 text-lg/[1.3] font-medium tracking-[-0.02em]">
          {other.title}
          <ArrowRight
            className="text-subtle group-hover:text-foreground size-5 transition-transform motion-safe:group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </Link>

      <a href={MAILTO} className={card}>
        <CellLabel>{t.legal.questions}</CellLabel>
        <span className="flex flex-col gap-2">
          <span className="text-muted-foreground text-sm">{t.legal.questionsText}</span>
          <span className="flex items-center justify-between gap-4 text-lg/[1.3] font-medium tracking-[-0.02em] break-all">
            {EMAIL}
            <ArrowUpRight
              className="text-subtle group-hover:text-foreground size-5 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </span>
        </span>
      </a>
    </Cells>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function Legal({ document: documentKey }: LegalPageProps) {
  const t = useMessages();
  const doc = useLegalDocument(documentKey);

  // Opening /privacy-policy#cookies (for example from the cookie settings) lands on that section,
  // also when the page arrives through a client-side visit.
  useEffect(() => {
    // Not decoded: The sections' ids are plain letters, and a cut-off code ("#100%") would throw.
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [documentKey]);

  return (
    <>
      <Metadata title={doc.title} description={doc.description} />

      <Header documentKey={documentKey} />

      <div className={cn(SIDEBAR_GRID, PAGE_BOTTOM)}>
        <aside className="pt-16 pl-8 max-xl:hidden">
          <SideNav
            key={documentKey}
            title={t.legal.contents}
            items={doc.sections.map(({ id, title }) => ({ id, label: title }))}
            className="sticky top-28"
          />
        </aside>

        <div className="@container min-w-0">
          <Contents sections={doc.sections} />
          <Summary points={doc.summary} />

          {/* The document itself on one card, its sections ruled off inside it. */}
          <div className={cn('mt-3 md:mt-4', GUTTER)}>
            <div className="card px-gutter md:px-12">
              {doc.sections.map((section, index) => (
                <Section key={section.id} section={section} index={index} total={doc.sections.length} />
              ))}
            </div>
          </div>

          <Footnote documentKey={documentKey} />
        </div>
      </div>
    </>
  );
}
