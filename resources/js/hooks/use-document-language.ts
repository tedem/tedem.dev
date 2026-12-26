import { useEffect } from 'react';

/** The server sets <html lang> on the first load; from then on each layout keeps it to its own language. */
export function useDocumentLanguage(language: string): void {
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
}
