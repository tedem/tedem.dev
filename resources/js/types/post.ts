import type { Locale } from '@/i18n';

/** A published post in a list, as App\Models\Post::toSummary() sends it. Dates are "YYYY-MM-DD". */
export type PostSummary = {
  slug: string;
  /** Random code assigned when the post was created; the URL is /posts/{slug}/{publicId} (/en/posts/... in English). */
  publicId: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt: string | null;
  readingMinutes: number;
  /** Real reads, each reader once a day (App\Support\PostReads). */
  reads: number;
};

/** A post on the /posts list: its summary and how many approved comments it has. */
export type PostListItem = PostSummary & {
  commentCount: number;
};

/** A heading in a post, for its table of contents; `id` is the heading's own id. */
export type PostHeading = {
  level: 2 | 3;
  id: string;
  text: string;
};

/** Counts for the post page's side panel (App\Models\Post::stats()). */
export type PostStats = {
  words: number;
  characters: number;
  charactersWithoutSpaces: number;
  headings: number;
  codeBlocks: number;
  links: number;
  images: number;
};

/** A published post with its rendered Markdown. */
export type Post = PostSummary & {
  /** The dates of the summary with their time, for search engines: ISO 8601, in the site's timezone. */
  publishedTime: string;
  updatedTime: string | null;
  html: string;
  outline: PostHeading[];
  stats: PostStats;
  /** Absolute URL of the 1200x630 share image (App\Support\PostImage). */
  image: string;
};

/** An approved comment as the public post page gets it (App\Models\Comment::toPublic()). */
export type PostComment = {
  id: number;
  name: string;
  body: string;
  /** ISO 8601, in the site's timezone. */
  createdAt: string;
  /** Written by the site owner. */
  isOwner: boolean;
  /** Approved replies, oldest first; always empty on a reply. */
  replies: PostComment[];
};

/** A comment in the admin moderation list. Dates are ISO 8601. */
export type AdminComment = {
  id: number;
  name: string;
  email: string;
  body: string;
  isOwner: boolean;
  createdAt: string;
  approvedAt: string | null;
  /** `url`: its page, or its editor while it isn't on the site. */
  post: { title: string; url: string; isPublished: boolean };
  parent: { name: string; excerpt: string } | null;
};

export type CommentFilter = 'pending' | 'approved' | 'all';

/** The paper a question on /ask is written on. */
export type NoteColor = 'yellow' | 'pink' | 'violet' | 'blue' | 'green';

/** An answered question as the public page gets it (App\Models\Question::toPublic()). */
export type AnsweredQuestion = {
  id: number;
  /** Null when asked without a name. */
  name: string | null;
  body: string;
  color: NoteColor;
  answer: string;
  /** "2026-12-24" */
  answeredAt: string;
};

/** A question in the admin list. Dates are ISO 8601. */
export type AdminQuestion = {
  id: number;
  locale: Locale;
  name: string | null;
  /** Null when none was given, and once the answer was sent to it. */
  email: string | null;
  body: string;
  isPrivate: boolean;
  answer: string | null;
  createdAt: string;
  answeredAt: string | null;
  /** Where it stands on the site; null while it's unanswered, or private. */
  url: string | null;
  /** Which answer the answer form was opened with, sent back with it (App\Support\EditVersion). */
  answerVersion: string;
};

export type QuestionFilter = 'pending' | 'answered' | 'all';

/** Where a paginated admin list stands (App\Http\Controllers\Admin\CommentController). */
export type AdminPagination = {
  page: number;
  lastPage: number;
  from: number | null;
  to: number | null;
  total: number;
  previous: string | null;
  next: string | null;
};

/** The status tabs over the admin post list: every post, or one status. */
export type PostFilter = 'all' | PostStatus;

export type PostStatus = 'draft' | 'scheduled' | 'published';

/** A row in the admin post list. Dates are ISO 8601. */
export type AdminPostRow = {
  id: number;
  title: string;
  slug: string;
  publicId: string;
  locale: Locale;
  /** Address on the site, for example "/en/posts/{slug}/{publicId}". */
  path: string;
  status: PostStatus;
  publishedAt: string | null;
  updatedAt: string | null;
};

/** A post as the admin editor loads it. `publishedAt` is a datetime-local value. */
export type EditablePost = {
  id: number;
  locale: Locale;
  title: string;
  slug: string;
  description: string;
  body: string;
  publishedAt: string | null;
  status: PostStatus;
  url: string | null;
  /** What the editor was opened with, sent back with a save (App\Support\EditVersion). */
  version: string;
};

/** A status as the site's story viewer gets it (App\Models\Status::toPublic). */
export type SiteStatus = {
  id: number;
  body: string;
  /** Of the text: Without an English one, the English pages show the Turkish one. */
  language: Locale;
  createdAt: string | null;
  expiresAt: string;
};

export type AdminStatus = Omit<SiteStatus, 'language'> & { bodyEn: string | null; isActive: boolean };

/** "Now" on a welcome page (App\Models\CurrentWork::toPublic), in the page's language. */
export type CurrentWork = {
  title: string;
  description: string | null;
  url: string | null;
  /** "2026-12-13" */
  updatedAt: string | null;
};

/** "Now" as the admin edits it (App\Models\CurrentWork::toAdmin). */
export type AdminCurrentWork = {
  title: string;
  descriptionTr: string | null;
  descriptionEn: string | null;
  url: string | null;
  updatedAt: string | null;
  /** What the form was opened with, sent back with a save (App\Support\EditVersion). */
  version: string;
};
