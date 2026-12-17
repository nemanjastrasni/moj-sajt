import type { Metadata } from "next"
import { SOCIAL_IMAGE } from "./social-image"
import { publicUrl, SITE_NAME } from "./site"
import { routeLocale, translatedRoute } from "../i18n/routes"
import { descriptionForPage } from "./descriptions"

type PublicMetadataOptions = {
  image?: string | null
  canonicalQuery?: Record<string, string>
  includeTranslations?: boolean
  compactTitle?: boolean
  openGraphType?: "website" | "article"
}

export function publicPageMetadata(title: string, description: string, path: string, options: PublicMetadataOptions = {}): Metadata {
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
    title: options.compactTitle && title.length + SITE_NAME.length + 3 > 70 ? { absolute: title } : title, description, alternates: { canonical: url, ...(pair ? { languages: { "sr-Latn": publicUrl(pair.sr), en: publicUrl(pair.en), "x-default": publicUrl(pair.sr) } } : {}) },
    openGraph: { type: options.openGraphType ?? "website", siteName: SITE_NAME, locale: english ? "en_US" : "sr_RS", title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  }
}
