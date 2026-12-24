import { type Locale, useLocale } from '@/i18n';
import type { LegalDocumentKey } from '@/i18n/legal/types';

/*
 * Just the names of the legal documents, for the links to them on every page (footer,
 * comment form, contact form). Kept apart from the full texts so those load only with the legal page;
 * the documents take their titles from here.
 */

export const LEGAL_TITLES: Record<Locale, Record<LegalDocumentKey, string>> = {
  tr: { privacy: 'Gizlilik politikası', terms: 'Kullanım koşulları' },
  en: { privacy: 'Privacy policy', terms: 'Terms of service' },
};

/** The same names inside a sentence, where they aren't titles. */
const LEGAL_NAMES: typeof LEGAL_TITLES = {
  tr: { privacy: 'gizlilik politikası', terms: 'kullanım koşulları' },
  en: { privacy: 'privacy policy', terms: 'terms of service' },
};

/** The legal documents' titles in the current page's language. */
export function useLegalTitles(): Record<LegalDocumentKey, string> {
  return LEGAL_TITLES[useLocale()];
}

/** Their names inside a sentence, such as a form's notice. */
export function useLegalNames(): Record<LegalDocumentKey, string> {
  return LEGAL_NAMES[useLocale()];
}
