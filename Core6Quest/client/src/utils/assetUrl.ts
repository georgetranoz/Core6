/**
 * Resolves public asset paths cleanly regardless of whether the app is mounted
 * at `/` (Cloud Run / dev server) or `/play/` (Firebase Hosting Option A subpath).
 */
export function assetUrl(path: string): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${cleanPath}`;
}
