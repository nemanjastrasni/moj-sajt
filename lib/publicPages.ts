import { cache } from "react"
import { prisma } from "@/lib/prisma"
import { performerSelect } from "@/lib/artists/performers"
import { isPublicCategory } from "@/lib/seo/site"

async function readPublicSong(category: string, artist: string, slug: string) {
  return prisma.song.findFirst({
    where: { slug, artist: { slug: artist, category } },
    select: { id: true, title: true, slug: true, lyrics: true, chords: true, category: true,
      artist: { select: { id: true, name: true, slug: true, category: true } }, tutorial: { select: { videoId: true, title: true } }, performers: performerSelect },
  })
}

type PublicPageCache<T> = Map<string, {
  expiresAt: number
  result: Promise<T | null>
}>

type PublicSong = NonNullable<Awaited<ReturnType<typeof readPublicSong>>>
type PublicArtist = NonNullable<Awaited<ReturnType<typeof readPublicArtist>>>
const publicCacheTtlMs = 60_000
const maxCachedTextLength = 16_384

// Next.js can bundle readers and admin mutations into separate route modules.
const publicCacheGlobal = globalThis as typeof globalThis & {
  gitarAkordiPublicSongs?: PublicPageCache<PublicSong>
  gitarAkordiPublicArtists?: PublicPageCache<PublicArtist>
}
const publicSongs = publicCacheGlobal.gitarAkordiPublicSongs ??= new Map()
const publicArtists = publicCacheGlobal.gitarAkordiPublicArtists ??= new Map()

export function clearPublicSongCache() {
  publicSongs.clear()
}

export function clearPublicArtistCache() {
  publicArtists.clear()
}

function readCachedPublicPage<T>(
  entries: PublicPageCache<T>, key: string, maxEntries: number,
  read: () => Promise<T | null>, fitsInCache: (value: T) => boolean,
) {
  const now = Date.now()
  const cached = entries.get(key)
  entries.delete(key)
  if (cached && cached.expiresAt > now) {
    entries.set(key, cached)
    return cached.result
  }

  const entry = { expiresAt: now + publicCacheTtlMs, result: read() }
  const forget = () => {
    if (entries.get(key) === entry) entries.delete(key)
  }
  entry.result = entry.result.then(value => {
    if (value === null || !fitsInCache(value)) forget()
    return value
  }, error => {
    forget()
    throw error
  })

  const oldest = entries.keys().next().value
  if (entries.size >= maxEntries && oldest !== undefined) entries.delete(oldest)
  entries.set(key, entry)
  return entry.result
}

export const getPublicSong = cache(async (category: string, artist: string, slug: string) => {
  if (!isPublicCategory(category)) return null
  return readCachedPublicPage(publicSongs, JSON.stringify([category, artist, slug]), 128,
    () => readPublicSong(category, artist, slug),
    song => (song.lyrics?.length ?? 0) + (song.chords?.length ?? 0) <= maxCachedTextLength)
})

async function readPublicArtist(category: string, slug: string) {
  return prisma.artist.findFirst({
    where: { category, slug },
    select: { id: true, name: true, slug: true, category: true, image: true, bio: true, bioShort: true, discography: true },
  })
}

export const getPublicArtist = cache(async (category: string, slug: string) => {
  if (!isPublicCategory(category)) return null
  return readCachedPublicPage(publicArtists, JSON.stringify([category, slug]), 64,
    () => readPublicArtist(category, slug),
    artist => (artist.bio?.length ?? 0) + (artist.bioShort?.length ?? 0) +
      (JSON.stringify(artist.discography)?.length ?? 0) <= maxCachedTextLength)
})
