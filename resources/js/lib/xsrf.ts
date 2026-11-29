/** The XSRF-TOKEN cookie Laravel sets, for requests made with fetch (Inertia handles it for forms). */
export function xsrfToken() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);

  return match ? decodeURIComponent(match[1]) : '';
}
