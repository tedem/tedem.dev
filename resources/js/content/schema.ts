import { EMAIL, LEGAL_NAME, NAME, SOCIALS, STACK } from '@/content/profile';
import { LOCALES, type Locale } from '@/i18n';

/*
 * schema.org structured data (JSON-LD) for the public pages. Every page gets one @graph
 * with the site, its author, and the page itself; the nodes point at each other by @id,
 * so search engines read them as one connected entity.
 */

export type PageType = 'WebPage' | 'ProfilePage' | 'CollectionPage' | 'ContactPage' | 'BlogPosting';

/**
 * A product of the owner's, for the JSON-LD: A site is a WebApplication; an app, a theme, or a package is
 * a SoftwareApplication. Absolute URLs; `url` is null while there is nothing to visit yet.
 */
export type ProductSchema = {
  key: string;
  name: string;
  kind: 'website' | 'app' | 'theme' | 'package';
  url: string | null;
  description: string;
  image?: string;
  /** What it runs on: an operating system for an app, the software a theme or a package is for. */
  platform?: string;
};

/** When a post went out and last changed, as ISO 8601 with the time, and its share image. */
export type ArticleDates = {
  publishedAt: string;
  updatedAt: string | null;
  /** Absolute URL of the post's share image. */
  image?: string;
};

type SchemaInput = {
  /** Site root from Laravel's APP_URL, for example "https://tedem.dev". */
  appUrl: string;
  siteName: string;
  locale: Locale;
  /** The author's job title and home, in the page's language. */
  role: string;
  location: string;
  canonical: string;
  title: string;
  description: string;
  pageType: PageType;
  /** Whether the page is about the owner: the home page and /contact, for example. */
  aboutOwner?: boolean;
  /** Required for a BlogPosting. */
  article?: ArticleDates;
  /** The pages above this one, from the top down. */
  parents?: readonly { name: string; url: string }[];
  /** The products a page lists (/projects): Each becomes a node, the page an ItemList of them. */
  products?: readonly ProductSchema[];
};

export function buildSchema({
  appUrl,
  siteName,
  locale,
  role,
  location,
  canonical,
  title,
  description,
  pageType,
  aboutOwner = false,
  article,
  parents = [],
  products = [],
}: SchemaInput) {
  const root = new URL('/', appUrl).toString();
  const personId = `${root}#person`;
  const websiteId = `${root}#website`;
  const language = LOCALES[locale].intl;

  const person = {
    '@type': 'Person',
    '@id': personId,
    name: LEGAL_NAME,
    givenName: NAME,
    alternateName: siteName,
    jobTitle: role,
    url: root,
    email: `mailto:${EMAIL}`,
    homeLocation: { '@type': 'Place', name: location },
    knowsAbout: STACK,
    sameAs: SOCIALS.map((social) => social.href),
  };

  const website = {
    '@type': 'WebSite',
    '@id': websiteId,
    url: root,
    name: siteName,
    inLanguage: language,
    publisher: { '@id': personId },
  };

  const page = {
    '@type': pageType,
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    inLanguage: language,
    isPartOf: { '@id': websiteId },
    ...(pageType === 'ProfilePage' ? { mainEntity: { '@id': personId } } : {}),
    ...(aboutOwner ? { about: { '@id': personId } } : {}),
    // A post is an article in its own right: headline, dates, and author.
    ...(pageType === 'BlogPosting' && article
      ? {
          headline: title,
          author: { '@id': personId },
          datePublished: article.publishedAt,
          dateModified: article.updatedAt ?? article.publishedAt,
          mainEntityOfPage: canonical,
          ...(article.image ? { image: article.image } : {}),
        }
      : {}),
  };

  const productNodes = products.map((product) => ({
    '@type': product.kind === 'website' ? 'WebApplication' : 'SoftwareApplication',
    '@id': `${root}#product-${product.key}`,
    name: product.name,
    description: product.description,
    ...(product.url ? { url: product.url } : {}),
    ...(product.image ? { image: product.image } : {}),
    ...(product.kind === 'app' && product.platform ? { operatingSystem: product.platform } : {}),
    ...((product.kind === 'theme' || product.kind === 'package') && product.platform
      ? { softwareRequirements: product.platform }
      : {}),
    author: { '@id': personId },
  }));

  const listedPage =
    productNodes.length > 0
      ? {
          ...page,
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: productNodes.map((node, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              item: { '@id': node['@id'] },
            })),
          },
        }
      : page;

  const breadcrumb = {
    '@type': 'BreadcrumbList',
    '@id': `${canonical}#breadcrumb`,
    itemListElement: [...parents, { name: title, url: canonical }].map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [website, person, listedPage, ...(parents.length > 0 ? [breadcrumb] : []), ...productNodes],
  };
}

/**
 * JSON for a <script type="application/ld+json"> body. "<" is escaped so text such as
 * "</script>" inside a value can never close the tag early.
 */
export function serializeSchema(schema: object) {
  return JSON.stringify(schema).replace(/</g, '\\u003c');
}
