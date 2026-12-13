import { createHash } from "node:crypto"
import { unstable_cache } from "next/cache"
import { encodeXML } from "entities"
import { prisma } from "@/lib/prisma"
import { hasBiographyContent } from "@/lib/biographies/catalog"
import { CHORD_ROOTS } from "./catalog"
import { catalogEntries } from "@/lib/playlists/catalog-model"
import { guitarGuides, guidePath } from "@/lib/guitarGuides"
import { getSitemapSongExclusions } from "./song-search-review-server"
import { songSearchReviewRevision } from "./song-search-review"
import { PUBLIC_CATEGORIES, publicUrl, routePath, SITE_URL } from "./site"
import { staticTranslatedRoutes } from "../i18n/routes"
import { getReviewedBiography, reviewedBiographyRevision, reviewedSerbianBiography } from "../biographies/reviewed"
import { unrestrictedArtistSong, visiblePerformer } from "../artists/performers"
import exactSongRedirects from "./exact-song-redirects.json"
import legacyRedirects from "./legacy-redirects.json"

export const SITEMAP_BATCH_SIZE = 1000
const redirectedSongUrls = new Set([...exactSongRedirects, ...legacyRedirects].map(rule => publicUrl(rule.source)))
export const sitemapStaticPaths = ["/", "/aplikacija", "/pesme", "/biografija", "/akordi", "/skola-gitare", "/skale", "/stimer", "/vodici", ...guitarGuides.map(guide => guidePath(guide.slug)), "/plejliste", "/public-listening-playlists", "/o-nama", "/kontakt", "/oglasavanje", "/foto-izvori", "/wiki-izvori", "/prijava-povrede", ...CHORD_ROOTS.map(root => routePath("akordi", root)), ...catalogEntries.map(entry => routePath("plejliste", entry.slug)), ...PUBLIC_CATEGORIES.map(category => routePath("top-50", category)), ...PUBLIC_CATEGORIES.flatMap(category => [routePath("pesme", category), routePath("biografija", category)])]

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
  ...[
    "/vodici/kako-se-citaju-akordi-za-gitaru",
    "/vodici/vezbanje-promene-akorda",
    "/en/guides/reading-guitar-chord-diagrams",
    "/en/guides/practising-chord-changes",
  ].map(path => [publicUrl(path), "2026-12-06"] as const),
  ...CHORD_ROOTS.map(root => [publicUrl(routePath("akordi", root)), "2026-12-08"] as const),
])

const where = { artist: { category: { in: [...PUBLIC_CATEGORIES] } }, lyrics: { not: "" } }
async function songWhere() {
  const excluded = await getSitemapSongExclusions()
  return excluded.length ? { ...where, id: { notIn: excluded } } : where
}
const counts = unstable_cache(async () => {
  const songFilter = await songWhere()
  const [songs, artists] = await Promise.all([prisma.song.count({ where: songFilter }), prisma.artist.count({ where: { category: { in: [...PUBLIC_CATEGORIES] } } })])
  return { songs, artists }
}, ["seo-sitemap-counts-v2", songSearchReviewRevision], { revalidate: 300, tags: ["seo-sitemap"] })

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
  const { songs, artists } = await counts()
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapFiles(songs, artists).map(file => `<sitemap><loc>${encodeXML(publicUrl("/sitemaps/" + file))}</loc></sitemap>`).join("")}</sitemapindex>`
}

const publicPage = unstable_cache(async (kind: "songs" | "artists", page: number) => {
  if (kind === "songs") {
    const songs = await prisma.song.findMany({ where: await songWhere(), select: { slug: true, artist: { select: { slug: true, category: true } } }, orderBy: { id: "asc" }, skip: page * SITEMAP_BATCH_SIZE, take: SITEMAP_BATCH_SIZE })
    const urls = songs.flatMap(song => {
      const url = song.artist.category ? catalogUrl("pesme", song.artist.category, song.artist.slug, song.slug) : null
      return url && !redirectedSongUrls.has(url) ? [url] : []
    })
    return xmlUrlset(urls)
  }
  const artists = await prisma.artist.findMany({ where: { category: { in: [...PUBLIC_CATEGORIES] } }, select: { id: true, slug: true, category: true, bio: true, bioShort: true, discography: true, _count: { select: { songs: { where: unrestrictedArtistSong }, performances: { where: visiblePerformer } } } }, orderBy: { id: "asc" }, skip: page * SITEMAP_BATCH_SIZE, take: SITEMAP_BATCH_SIZE })
  const lastModified = new Map<string, string>()
  const urls = artists.flatMap(artist => {
    if (!artist.category) return []
    const urls: string[] = []
    const songs = catalogUrl("pesme", artist.category, artist.slug), bio = catalogUrl("biografija", artist.category, artist.slug)
    if ((artist._count.songs || artist._count.performances) && songs) urls.push(songs)
    if (hasBiographyContent(artist) && bio) {
      urls.push(bio)
      const edition = getReviewedBiography(artist)
      if (edition) {
        const english = publicUrl(edition.route.en)
        urls.push(english)
        lastModified.set(english, edition.updatedOn)
        if (reviewedSerbianBiography(artist)) lastModified.set(bio, edition.updatedOn)
      }
    }
    return urls
  })
  return xmlUrlset(urls, lastModified)
}, ["seo-sitemap-pages-v7", SITE_URL, songSearchReviewRevision, reviewedBiographyRevision], { revalidate: 300, tags: ["seo-sitemap"] })

export async function sitemapPage(file: string): Promise<string | null> {
  if (file === "pages.xml") return xmlUrlset([...sitemapStaticPaths, ...staticTranslatedRoutes.map(pair => pair.en)].map(publicUrl), staticPageLastModified)
  const match = /^(songs|artists)-(0|[1-9]\d{0,5})\.xml$/.exec(file)
  if (!match) return null
  const kind = match[1] as "songs" | "artists", page = Number(match[2]), totals = await counts()
  if (page >= Math.ceil(totals[kind] / SITEMAP_BATCH_SIZE)) return null
  return publicPage(kind, page)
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
