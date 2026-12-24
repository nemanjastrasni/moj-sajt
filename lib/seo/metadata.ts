import type { Metadata } from "next"
import { SOCIAL_IMAGE } from "./social-image"
import { publicUrl, SITE_NAME } from "./site"
import { routeLocale, translatedRoute } from "../i18n/routes"
import { descriptionForPage } from "./descriptions"

type PublicMetadataOptions = {
  image?: string | null
  canonicalQuery?: Record<string, string>
  includeTranslations?: boolean
  shortTitle?: string
  openGraphType?: "website" | "article"
}

const titleLimit = 70
const brandSuffix = " | " + SITE_NAME

export function publicTitle(title: string, shortTitle?: string) {
  const cleaned = title.replace(/\s+/gu, " ").trim()
  const hasBrand = cleaned.endsWith(brandSuffix)
  const name = hasBrand ? cleaned.slice(0, -brandSuffix.length) : cleaned
  if (name.length + brandSuffix.length <= titleLimit) return { text: cleaned, absolute: hasBrand }
  const shorter = shortTitle?.replace(/\s+/gu, " ").trim()
  // The budget applies to the suffix, never to the page's identifying text.
  return { text: name.length > titleLimit && shorter && shorter.length < name.length ? shorter : name, absolute: true }
}

export function publicPageMetadata(title: string, description: string, path: string, options: PublicMetadataOptions = {}): Metadata {
  const headline = publicTitle(title, options.shortTitle)
  title = headline.text
  description = descriptionForPage(description, path)
  const canonical = new URL(publicUrl(path))
  for (const [key, value] of Object.entries(options.canonicalQuery ?? {})) canonical.searchParams.set(key, value)
  const url = canonical.href
  const pair = options.includeTranslations === false ? null : translatedRoute(path)
  const english = routeLocale(path) === "en"
  const fallback = SOCIAL_IMAGE
  const image = options.image
    ? { url: options.image.startsWith("/") ? publicUrl(options.image) : options.image, alt: title }
    : { url: publicUrl(fallback.src), width: fallback.width, height: fallback.height, alt: fallback.alt }
  return {
    title: headline.absolute ? { absolute: title } : title, description, alternates: { canonical: url, ...(pair ? { languages: { "sr-Latn": publicUrl(pair.sr), en: publicUrl(pair.en), "x-default": publicUrl(pair.sr) } } : {}) },
    openGraph: { type: options.openGraphType ?? "website", siteName: SITE_NAME, locale: english ? "en_US" : "sr_RS", title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  }
}
