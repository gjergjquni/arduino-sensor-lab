/**
 * Where the site lives on the server: "/" on Vercel and in development,
 * "/arduino-sensor-lab/" when the PHP install (index.php) runs it from a subfolder.
 * index.php writes <base href="..."> into the page, so the same ZIP works at the
 * root of a domain, on a subdomain, or in any subfolder.
 */
export const APP_BASE: string = (() => {
  const href = document.querySelector('base')?.getAttribute('href') ?? ''
  if (!href.startsWith('/')) return '/'
  return href.endsWith('/') ? href : `${href}/`
})()

/** React Router basename: "" at the root, "/arduino-sensor-lab" in a subfolder. */
export const ROUTER_BASENAME = APP_BASE.replace(/\/$/, '')

/** A file from public/ (photos, logo, parts) at the right place for this install. */
export function asset(path: string): string {
  return /^(https?:|data:|blob:)/.test(path) ? path : APP_BASE + path.replace(/^\/+/, '')
}
