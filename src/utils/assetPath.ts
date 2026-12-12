const rawBase =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

export const APP_BASE_URL = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

/**
 * Prefixes local static asset paths with Vite's configured base URL
 * (e.g. "/kinocraft/" on Netlify or "/" in local dev), while remaining
 * safe in headless Node CLI/SDK runtimes.
 */
export function withBasePath(assetPath: string): string {
  const clean = assetPath.replace(/^\/+/, '');
  return `${APP_BASE_URL}${clean}`;
}
