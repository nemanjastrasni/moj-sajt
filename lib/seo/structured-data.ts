import { publicUrl, SITE_NAME } from "./site"
import { BRAND_LABEL } from "../brand"
import { SOCIAL_IMAGE } from "./social-image"
import { normalizeDiscography } from "../discography"
import { OFFICIAL_SOCIAL_PROFILES, ORGANIZATION_DESCRIPTION, ORGANIZATION_LOGO_PATH } from "./organization"

export type BreadcrumbItem = { name: string; path: string }

export function serializeStructuredData(value: object): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")
}

export function breadcrumbData(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: publicUrl(item.path) })),
  }
}

export function websiteData() {
  return { "@context": "https://schema.org", "@type": "WebSite", "@id": publicUrl("/") + "#website", name: SITE_NAME, alternateName: [BRAND_LABEL, "gitarakordi.com"], url: publicUrl("/"), inLanguage: ["sr-Latn", "en"], publisher: organizationReference(), image: { "@type": "ImageObject", url: publicUrl(SOCIAL_IMAGE.src), width: SOCIAL_IMAGE.width, height: SOCIAL_IMAGE.height } }
}

export function organizationReference() { return { "@id": publicUrl("/") + "#organization" } }
export function organizationData() {
  return { "@context": "https://schema.org", "@type": "Organization", ...organizationReference(), name: SITE_NAME, url: publicUrl("/"),
    logo: publicUrl(ORGANIZATION_LOGO_PATH), description: ORGANIZATION_DESCRIPTION,
    ...(OFFICIAL_SOCIAL_PROFILES.length ? { sameAs: [...OFFICIAL_SOCIAL_PROFILES] } : {}) }
}
export function webPageData(name: string, path: string, language = "sr-Latn") {
  return { "@context": "https://schema.org", "@type": "WebPage", "@id": publicUrl(path) + "#webpage", name, url: publicUrl(path), inLanguage: language, isPartOf: { "@id": publicUrl("/") + "#website" } }
}
export function articleData(name: string, path: string, language = "sr-Latn", modified?: string) {
  return { ...webPageData(name, path, language), "@type": "Article", "@id": publicUrl(path) + "#article", headline: name,
    mainEntityOfPage: { "@id": publicUrl(path) + "#webpage" }, publisher: organizationReference(),
    ...(modified && /^\d{4}-\d{2}-\d{2}$/.test(modified) ? { dateModified: modified } : {}) }
}
export function compositionData(song: { title: string }, path: string) {
  // A performer credit does not establish a composer or lyricist credit.
  return { "@context": "https://schema.org", "@type": "MusicComposition", "@id": publicUrl(path) + "#composition", name: song.title, url: publicUrl(path), mainEntityOfPage: { "@id": publicUrl(path) + "#webpage" } }
}
export function artistData(artist: { name: string; slug: string; category: string | null }, person = false) {
  const url = publicUrl(`/pesme/${encodeURIComponent(artist.category ?? "")}/${encodeURIComponent(artist.slug)}`)
  // Schema.org explicitly allows MusicGroup for solo musicians. Person is used
  // only for individually reviewed solo biographies, never inferred from a name.
  return { "@type": person ? "Person" : "MusicGroup", "@id": url + "#artist", name: artist.name, url }
}
export function albumListData(value: unknown) {
  return normalizeDiscography(value).map(album => ({
    "@type": "MusicAlbum", name: album.title,
    ...(/^(?:18|19|20)\d{2}$/.test(album.year) && (!album.years || album.years.length <= 1) ? { datePublished: album.year } : {}),
  }))
}
export function itemListData(name: string, items: readonly { name: string; path: string }[], offset = 0) {
  return { "@context": "https://schema.org", "@type": "ItemList", name,
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: offset + index + 1, name: item.name, url: publicUrl(item.path) })) }
}
