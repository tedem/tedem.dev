/** The id that the address names, or an empty text when it can't be read, as in "#50%". */
function hashId() {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return '';
  }
}

/**
 * Moves the focus to the place on the page that the address names, or to the page's content, so
 * the next Tab goes on from there.
 */
export function focusPage() {
  const place = document.getElementById(hashId());
  const target = place ?? document.getElementById('main-content');
  if (!target) return;
  // A section can't hold the focus otherwise.
  if (target.tabIndex < 0) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}
