import { type Locale, useLocale } from '@/i18n';
import type { LegalDocumentKey } from '@/i18n/legal/types';

/*
 * Just the names of the legal documents, for the links to them on every page (footer,
 * comment form, contact form). Kept apart from the full texts so those load only with the legal page;
 * the documents take their titles from here.
 */

export const LEGAL_TITLES: Record<Locale, Record<LegalDocumentKey, string>> = {
  tr: { privacy: 'Gizlilik Politikası', terms: 'Kullanım Koşulları' },
  en: { privacy: 'Privacy Policy', terms: 'Terms of Service' },
};

/** The legal documents' names in the current page's language. */
export function useLegalTitles(): Record<LegalDocumentKey, string> {
  return LEGAL_TITLES[useLocale()];
}
