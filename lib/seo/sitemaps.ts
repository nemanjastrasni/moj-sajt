import { createHash } from "node:crypto"
import { unstable_cache } from "next/cache"
import { encodeXML } from "entities"
import { prisma } from "@/lib/prisma"
import { hasBiographyContent } from "@/lib/biographies/catalog"
import { CHORD_ROOTS } from "./catalog"
import { catalogEntries } from "@/lib/playlists/catalog-model"
import { guitarGuides, guidePath, GUITAR_GUIDE_ANSWERS_UPDATED_ON } from "@/lib/guitarGuides"
import { getSitemapSongExclusions } from "./song-search-review-server"
import { songSearchReviewRevision } from "./song-search-review"
import { PUBLIC_CATEGORIES, publicUrl, routePath, SITE_URL } from "./site"
import { guitarAlternativeRoute, staticTranslatedRoutes } from "../i18n/routes"
import { getReviewedBiography, reviewedBiographyRevision, reviewedSerbianBiography } from "../biographies/reviewed"
import { unrestrictedArtistSong, visiblePerformer } from "../artists/performers"
import exactSongRedirects from "./exact-song-redirects.json"
import legacyRedirects from "./legacy-redirects.json"

export const SITEMAP_BATCH_SIZE = 1000
const redirectedSongUrls = new Set([...exactSongRedirects, ...legacyRedirects].map(rule => publicUrl(rule.source)))
export const sitemapStaticPaths = ["/", "/aplikacija", "/pesme", "/biografija", "/akordi", "/skola-gitare", "/skale", "/stimer", "/vodici", ...guitarGuides.map(guide => guidePath(guide.slug)), guitarAlternativeRoute.sr, "/plejliste", "/public-listening-playlists", "/o-nama", "/kontakt", "/oglasavanje", "/foto-izvori", "/wiki-izvori", "/prijava-povrede", ...CHORD_ROOTS.map(root => routePath("akordi", root)), ...catalogEntries.map(entry => routePath("plejliste", entry.slug)), ...PUBLIC_CATEGORIES.map(category => routePath("top-50", category)), ...PUBLIC_CATEGORIES.flatMap(category => [routePath("pesme", category), routePath("biografija", category)])]

// Record substantive content edits here. Both chord landing pages share the practice examples.
const staticPageLastModified = new Map<string, string>([
  ...["/skola-gitare","/skale","/en/guitar-school","/en/guitar-scales"].map(path=>[publicUrl(path),"2026-12-13"] as const),
  [publicUrl("/oglasavanje"), "2026-12-11"],
  [publicUrl("/kontakt"), "2026-12-11"],
  [publicUrl("/plejliste/beginner"), "2026-12-11"],
  [publicUrl("/akordi"), "2026-12-08"],
  [publicUrl("/en/guitar-chords"), "2026-12-08"],
  ...PUBLIC_CATEGORIES.flatMap(category => [
    [publicUrl(routePath("pesme", category)), "2026-12-11"] as const,
    [publicUrl(routePath("biografija", category)), "2026-12-08"] as const,
  ]),
  ...staticTranslatedRoutes.filter(pair => pair.sr.startsWith("/vodici/")).flatMap(pair =>
    [pair.sr, pair.en].map(path => [publicUrl(path), GUITAR_GUIDE_ANSWERS_UPDATED_ON] as const)),
  ...CHORD_ROOTS.map(root => [publicUrl(routePath("akordi", root)), "2026-12-08"] as const),
])

const artistWhere = { category: { in: [...PUBLIC_CATEGORIES] } }
const songBase = { artist: artistWhere, lyrics: { not: "" } }
const songWhere = (excluded: string[]) => excluded.length ? { ...songBase, id: { notIn: excluded } } : songBase
const cachePolicy = { revalidate: 300, tags: ["seo-sitemap"] }
const songCount = unstable_cache(async (excluded: string[]) => prisma.song.count({ where: songWhere(excluded) }),
  ["seo-sitemap-song-count-v3", songSearchReviewRevision], cachePolicy)
const artistCount = unstable_cache(async () => prisma.artist.count({ where: artistWhere }),
  ["seo-sitemap-artist-count-v3"], cachePolicy)

export function sitemapFiles(songCount: number, artistCount: number) {
  if ([songCount, artistCount].some(count => !Number.isSafeInteger(count) || count < 0 || count > 10000000)) throw Error("Invalid public catalog size.")
  return ["pages.xml", ...Array.from({ length: Math.ceil(songCount / SITEMAP_BATCH_SIZE) }, (_, page) => `songs-${page}.xml`), ...Array.from({ length: Math.ceil(artistCount / SITEMAP_BATCH_SIZE) }, (_, page) => `artists-${page}.xml`)]
}
export function xmlUrlset(urls: string[], lastModified?: ReadonlyMap<string, string>) {
  const entries = [...new Set(urls)].map(url => {
    const date = lastModified?.get(url)
    return `<url><loc>${encodeXML(url)}</loc>${date ? `<lastmod>${encodeXML(date)}</lastmod>` : ""}</url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</urlset>`
}
function catalogUrl(...segments: string[]) {
  try { return publicUrl(routePath(...segments)) }
  catch { return null }
}
export async function sitemapIndex() {
  const [songs, artists] = await Promise.all([getSitemapSongExclusions().then(songCount), artistCount()])
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapFiles(songs, artists).map(file => `<sitemap><loc>${encodeXML(publicUrl("/sitemaps/" + file))}</loc></sitemap>`).join("")}</sitemapindex>`
}

const publicSongPage = unstable_cache(async (page: number, excluded: string[]) => {
  const songs = await prisma.song.findMany({ where: songWhere(excluded), select: { slug: true, artist: { select: { slug: true, category: true } } }, orderBy: { id: "asc" }, skip: page * SITEMAP_BATCH_SIZE, take: SITEMAP_BATCH_SIZE })
  const urls = songs.flatMap(song => {
    const url = song.artist.category ? catalogUrl("pesme", song.artist.category, song.artist.slug, song.slug) : null
    return url && !redirectedSongUrls.has(url) ? [url] : []
  })
  return xmlUrlset(urls)
}, ["seo-sitemap-pages-v8", SITE_URL, songSearchReviewRevision], cachePolicy)

const publicArtistPage = unstable_cache(async (page: number) => {
  const artists = await prisma.artist.findMany({ where: artistWhere, select: { id: true, slug: true, category: true, bio: true, bioShort: true, discography: true, _count: { select: { songs: { where: unrestrictedArtistSong }, performances: { where: visiblePerformer } } } }, orderBy: { id: "asc" }, skip: page * SITEMAP_BATCH_SIZE, take: SITEMAP_BATCH_SIZE })
  const lastModified = new Map<string, string>()
  const urls = artists.flatMap(artist => {
    if (!artist.category) return []
    const urls: string[] = []
    const songs = catalogUrl("pesme", artist.category, artist.slug), bio = catalogUrl("biografija", artist.category, artist.slug)
    if ((artist._count.songs || artist._count.performances) && songs) urls.push(songs)
    if (hasBiographyContent(artist) && bio) urls.push(bio)
    const edition = getReviewedBiography(artist)
    if (edition) {
      const english = publicUrl(edition.route.en)
      urls.push(english)
      lastModified.set(english, edition.updatedOn)
    }
    const correction = reviewedSerbianBiography(artist)
    if (bio && hasBiographyContent(artist) && correction) lastModified.set(bio, correction.updatedOn)
    return urls
  })
  return xmlUrlset(urls, lastModified)
}, ["seo-sitemap-artist-pages-v9", SITE_URL, reviewedBiographyRevision], cachePolicy)

export async function sitemapPage(file: string): Promise<string | null> {
  if (file === "pages.xml") return xmlUrlset([...sitemapStaticPaths, ...staticTranslatedRoutes.map(pair => pair.en)].map(publicUrl), staticPageLastModified)
  const match = /^(songs|artists)-(0|[1-9]\d{0,5})\.xml$/.exec(file)
  if (!match) return null
  const page = Number(match[2])
  if (match[1] === "songs") {
    // Next 15 bypasses lookup of a data cache called from another cache callback.
    // One shared exclusion snapshot also makes count and slice use the same filter.
    const excluded = await getSitemapSongExclusions()
    if (page >= Math.ceil((await songCount(excluded)) / SITEMAP_BATCH_SIZE)) return null
    return publicSongPage(page, excluded)
  }
  if (page >= Math.ceil((await artistCount()) / SITEMAP_BATCH_SIZE)) return null
  return publicArtistPage(page)
}
export function sitemapResponse(xml: string, ifNoneMatch: string | null) {
  const checksum = `"${createHash("sha256").update(xml).digest("hex")}"`
  const headers = new Headers({
    "ETag": `W/${checksum}`,
    "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
    "X-Content-Type-Options": "nosniff",
  })
  if (ifNoneMatch?.trim() === "*" || ifNoneMatch?.split(",").some(tag => tag.trim().replace(/^W\//, "") === checksum)) {
    return new Response(null, { status: 304, headers })
  }
  headers.set("Content-Type", "application/xml; charset=utf-8")
  return new Response(xml, { headers })
}
export function sitemapFailure() {
  return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60", "X-Robots-Tag": "noindex" } })
}
