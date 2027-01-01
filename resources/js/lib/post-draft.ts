import type { Locale } from '@/i18n';
import type { EditablePost } from '@/types';

/*
 * The post editor's unsaved text, kept on this device (localStorage) while there is any, so a
 * crash, a closed tab, or a session that ran out doesn't take it along. Signing out drops it,
 * unless a tab still has it open (shared-sign-out.ts). One per post, and one for the post that
 * isn't saved yet: With unsaved text in two tabs of the same one, the last change is kept. Only the
 * owner gets to write one, so it isn't one of the visitors' preferences (preference-storage.ts).
 */

/** What the editor's fields hold. `publishedAt` is a datetime-local value, or "". */
export type PostFields = {
  locale: Locale;
  title: string;
  slug: string;
  description: string;
  body: string;
  publishedAt: string;
};

export type PostDraft = {
  fields: PostFields;
  /** The version of the post it was written on (App\Support\EditVersion), or null for a new post. */
  version: string | null;
  /** When it was kept, in milliseconds. */
  keptAt: number;
};

const PREFIX = 'post-draft-';

export const draftKey = (id: number | undefined) => `${PREFIX}${id ?? 'new'}`;

export function fieldsOf(post: EditablePost | undefined): PostFields {
  return {
    locale: post?.locale ?? 'tr',
    title: post?.title ?? '',
    slug: post?.slug ?? '',
    description: post?.description ?? '',
    body: post?.body ?? '',
    publishedAt: post?.publishedAt ?? '',
  };
}

export function sameFields(a: PostFields, b: PostFields) {
  return (Object.keys(a) as (keyof PostFields)[]).every((field) => a[field] === b[field]);
}

/** The ends that the server cuts off: spaces and characters that can't be seen (Str::trim in Laravel). */
const ENDS =
  /^(?:\u034F|\u17B4|\u17B5|[\s\p{Cf}\u115F\u1160\u2800\u3164\uFFA0])+|(?:\u034F|\u17B4|\u17B5|[\s\p{Cf}\u115F\u1160\u2800\u3164\uFFA0])+$/gu;

/** Whether saving the draft would change nothing: The server trims texts and fills in an empty slug. */
export function isSaved({ fields }: Pick<PostDraft, 'fields'>, saved: PostFields) {
  const trim = (text: string) => text.replace(ENDS, '');

  return (Object.keys(fields) as (keyof PostFields)[]).every(
    (field) =>
      trim(fields[field]) === trim(saved[field]) ||
      (field === 'slug' && saved.slug !== '' && fields.slug.trim() === ''),
  );
}

export function readDraft(id: number | undefined): PostDraft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey(id)) ?? 'null') as PostDraft | null;
    const known = Object.keys(fieldsOf(undefined)) as (keyof PostFields)[];

    return draft && known.every((field) => typeof draft.fields?.[field] === 'string') ? draft : null;
  } catch {
    return null; // No storage, or nothing that can be read.
  }
}

export function keepDraft(id: number | undefined, draft: PostDraft) {
  try {
    localStorage.setItem(draftKey(id), JSON.stringify(draft));
  } catch {
    // No storage, or a full one: The text is still in the editor.
  }
}

export function dropDraft(id: number | undefined) {
  try {
    localStorage.removeItem(draftKey(id));
  } catch {
    // No storage: nothing to drop.
  }
}

/** After signing out: Whoever uses this device next has no business with them. */
export function dropDrafts() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // No storage: nothing to drop.
  }
}
