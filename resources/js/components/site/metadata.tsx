import { plainText } from '@/components/site/code-text';
import siteImageEn from '@/../images/og/site-en.png';
import siteImageTr from '@/../images/og/site-tr.png';
import { NAME, SOCIALS } from '@/content/profile';
import { type FeaturedProject, projectUrl } from '@/content/projects';
import { useUpcoming } from '@/hooks/use-upcoming';
import { buildSchema, serializeSchema, type ArticleDates, type PageType } from '@/content/schema';
import { DEFAULT_LOCALE, type Locale, LOCALES, useMessages, useRoutes } from '@/i18n';
import { Head, usePage } from '@inertiajs/react';

type MetadataProps = {
  /** Page title without the site name; the title callback in app.tsx appends it. */
  title?: string;
  /** The number of a list's page (/posts?page=2), an address of its own from the second on. */
  page?: number;
  /** One or two sentences for search results and link previews. */
  description: string;
  /** Open Graph type: "profile" for /about, "article" for a post, "website" otherwise. */
  type?: 'website' | 'profile' | 'article';
  /** schema.org type of the page in the JSON-LD graph (see content/schema.ts). */
  pageType?: PageType;
  /** Publication dates of a post: adds article:* tags and fills the BlogPosting node. */
  article?: ArticleDates;
  /**
   * A 1200x630 share image: Link previews show it large ("summary_large_image"). Pages
   * without one of their own share the site's (SITE_IMAGES).
   */
  image?: { url: string; alt: string };
  /** Products the page lists, added to the JSON-LD as applications (see content/schema.ts). */
  products?: readonly FeaturedProject[];
};

/**
 * The share image of every page without its own, per language: the home page's heading on
 * the site's card. Drawn by resources/og/site-image.mjs (`npm run images`); imported, so
 * Vite gives each a hashed address, and a new drawing gets a new URL.
 */
const SITE_IMAGES: Record<Locale, string> = { tr: siteImageTr, en: siteImageEn };

/** "@tedemedet", taken from the X entry in content/profile.ts, if there is one. */
const X_HANDLE = SOCIALS.find((social) => social.label === 'X')?.handle;

/**
 * A public page's metadata, rendered into <head> through Inertia's <Head>: title,
 * description, canonical URL, language alternates (hreflang), Open Graph, Twitter card,
 * and JSON-LD structured data.
 * Every tag has a `head-key`, so a page's tags replace the previous page's on client
 * navigation instead of piling up. Rendered on the server too when SSR is running.
 */
export default function Metadata({
  title: givenTitle,
  page = 1,
  description,
  type = 'website',
  pageType = 'WebPage',
  article,
  image: ownImage,
  products = [],
}: MetadataProps) {
  const { url, props } = usePage();
  const { name, appUrl, locale, alternates } = props;
  const t = useMessages();
  const upcoming = useUpcoming();
  const routes = useRoutes();
  const image = ownImage ?? {
    url: new URL(SITE_IMAGES[locale], appUrl).toString(),
    alt: `${t.hero.greeting} ${NAME}. ${t.hero.eyebrow}`,
  };

  // The fixed pages exist in every language, so they list their translations. A post is
  // written in one language: Its `alternates` are the post lists (for the language
  // switch), which aren't translations of it, so it gets no hreflang set. Neither does a
  // list's second page: The other language has other posts there.
  const translations = pageType === 'BlogPosting' || page > 1 ? null : alternates;
  const otherLocales = (Object.keys(LOCALES) as Locale[]).filter((other) => other !== locale);

  // The `url` prop is the path (with any query string); canonical keeps only a list's page.
  const path = url.split(/[?#]/)[0];
  const canonical = new URL(page > 1 ? `${path}?page=${page}` : path, appUrl).toString();
  // A title that is a sentence loses its period before the site's name; "..." stays.
  const title = givenTitle?.replace(/(?<!\.)\.$/, '');
  const fullTitle = title ? `${title} - ${name}` : name;
  const schema = buildSchema({
    appUrl,
    siteName: name,
    locale,
    role: t.profile.role,
    location: t.profile.location,
    canonical,
    // A post's headline is its own title, without the site name.
    title: pageType === 'BlogPosting' && givenTitle ? givenTitle : fullTitle,
    description,
    pageType,
    aboutOwner: pageType === 'ContactPage' || path === routes.home().url,
    article,
    parents:
      pageType === 'BlogPosting' ? [{ name: t.nav.posts, url: new URL(routes.posts().url, appUrl).toString() }] : [],
    products: products.map((product) => ({
      key: product.key,
      name: product.name,
      kind: product.kind ?? 'website',
      // A site that isn't open yet has no address to give.
      url: product.kind !== 'app' && upcoming(product.key) ? null : projectUrl(product, locale),
      description: plainText(t.projects.items[product.key].summary),
      image: product.icon && new URL(product.icon, appUrl).toString(),
      platform: product.platform,
    })),
  });

  return (
    <Head title={title}>
      <meta head-key="description" name="description" content={description} />
      <link head-key="canonical" rel="canonical" href={canonical} />
      {translations &&
        (Object.keys(translations) as Locale[]).map((language) => (
          <link
            key={language}
            head-key={`hreflang-${language}`}
            rel="alternate"
            hrefLang={language}
            href={translations[language]}
          />
        ))}
      {/* Lets feed readers and browser extensions find the posts feed of this language. */}
      <link
        head-key="feed"
        rel="alternate"
        type="application/atom+xml"
        title={`${t.nav.posts} - ${name}`}
        href={new URL(routes.feed().url, appUrl).toString()}
      />
      {translations && (
        <link head-key="hreflang-x-default" rel="alternate" hrefLang="x-default" href={translations[DEFAULT_LOCALE]} />
      )}

      <meta head-key="og:type" property="og:type" content={type} />
      <meta head-key="og:site_name" property="og:site_name" content={name} />
      <meta head-key="og:title" property="og:title" content={fullTitle} />
      <meta head-key="og:description" property="og:description" content={description} />
      <meta head-key="og:url" property="og:url" content={canonical} />
      <meta head-key="og:locale" property="og:locale" content={LOCALES[locale].og} />
      {translations &&
        otherLocales.map((other) => (
          <meta
            key={other}
            head-key={`og:locale:alternate-${other}`}
            property="og:locale:alternate"
            content={LOCALES[other].og}
          />
        ))}
      {article && (
        <meta head-key="article:published_time" property="article:published_time" content={article.publishedAt} />
      )}
      {article && (
        <meta
          head-key="article:modified_time"
          property="article:modified_time"
          content={article.updatedAt ?? article.publishedAt}
        />
      )}

      <meta head-key="og:image" property="og:image" content={image.url} />
      <meta head-key="og:image:type" property="og:image:type" content="image/png" />
      <meta head-key="og:image:width" property="og:image:width" content="1200" />
      <meta head-key="og:image:height" property="og:image:height" content="630" />
      <meta head-key="og:image:alt" property="og:image:alt" content={image.alt} />

      {/* Every page has a share image, so link previews show the large card. */}
      <meta head-key="twitter:card" name="twitter:card" content="summary_large_image" />
      <meta head-key="twitter:title" name="twitter:title" content={fullTitle} />
      <meta head-key="twitter:description" name="twitter:description" content={description} />
      <meta head-key="twitter:image" name="twitter:image" content={image.url} />
      <meta head-key="twitter:image:alt" name="twitter:image:alt" content={image.alt} />
      {X_HANDLE && <meta head-key="twitter:creator" name="twitter:creator" content={`@${X_HANDLE}`} />}

      {/* Must stay a direct child of <Head>: Inertia serializes only direct children on the server. */}
      <script
        head-key="schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }}
      />
    </Head>
  );
}
