import { PRIMARY_SITE_URL } from "../seo/domain.cjs"
import { translatedRoute } from "../i18n/routes"
import { catalogEntry } from "../playlists/catalog-model"

export const CLARITY_ORIGIN = PRIMARY_SITE_URL
export const CLARITY_SCRIPT_ID = "gitarakordi-clarity"
export const CLARITY_SCRIPT_URL = "https://www.clarity.ms/tag/zw7o2nzkh4"
export const ANALYTICS_CONSENT_KEY = "gitarakordi.analytics-consent.v1"
export type AnalyticsConsent = "granted" | "denied"

export function clarityEnabled(env: Record<string, string | undefined>) {
  return env.NODE_ENV === "production" && env.IS_PULL_REQUEST !== "true" &&
    env.VERCEL_ENV !== "preview" && env.VERCEL_ENV !== "development"
}

const publicPages = new Set([
  "/aplikacija", "/pesme", "/biografija", "/plejliste", "/plejliste/generisane", "/plejliste/kategorija",
  "/plejliste/po-akordima", "/public-listening-playlists", "/oglasavanje", "/foto-izvori", "/wiki-izvori",
])
const publicSections = [
  /^\/(?:pesme|biografija)\/(?:domace|narodne|strane)(?:\/[^/]+){0,2}$/,
  /^\/akordi\/[^/]+$/,
  /^\/top-50\/(?:domace|narodne|strane)$/,
  /^\/top-listening-playlists\/(?:domace|narodne|strane|mix)$/,
  /^\/plejliste\/(?:generisane|kategorija)\/[^/]+$/,
  /^\/(?:foto-izvori|wiki-izvori)\/(?:strana\/\d+|izvodjac\/[^/]+)$/,
]

export function clarityPublicUrl(url: URL) {
  if (url.origin !== CLARITY_ORIGIN || url.search) return false
  const pathname = url.pathname.replace(/\/$/, "") || "/"
  if (translatedRoute(pathname) || publicPages.has(pathname)) return true
  const catalog = /^\/plejliste\/([^/]+)$/.exec(pathname)
  return Boolean(catalog && catalogEntry(catalog[1])) || publicSections.some(pattern => pattern.test(pathname))
}

export function claritySafeReferrer(value: string) {
  if (!value) return true
  try {
    const url = new URL(value)
    if (url.origin === CLARITY_ORIGIN) return clarityPublicUrl(url) && !url.hash
    return url.pathname === "/" && !url.search && !url.hash
  } catch { return false }
}
