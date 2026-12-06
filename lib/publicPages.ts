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

type PublicSongCacheEntry = {
  expiresAt: number
  result: ReturnType<typeof readPublicSong>
}

const songCacheTtlMs = 60_000
const songCacheMaxEntries = 128
const songCacheMaxChartLength = 16_384

// Next.js can bundle readers and admin mutations into separate route modules.
const songCacheGlobal = globalThis as typeof globalThis & {
  gitarAkordiPublicSongs?: Map<string, PublicSongCacheEntry>
}
const publicSongs = songCacheGlobal.gitarAkordiPublicSongs ??= new Map()

export function clearPublicSongCache() {
  publicSongs.clear()
}

export const getPublicSong = cache(async (category: string, artist: string, slug: string) => {
  if (!isPublicCategory(category)) return null

  const key = JSON.stringify([category, artist, slug])
  const now = Date.now()
  const cached = publicSongs.get(key)
  publicSongs.delete(key)
  if (cached && cached.expiresAt > now) {
    publicSongs.set(key, cached)
    return cached.result
  }

  const entry: PublicSongCacheEntry = {
    expiresAt: now + songCacheTtlMs,
    result: readPublicSong(category, artist, slug),
  }
  const forget = () => {
    if (publicSongs.get(key) === entry) publicSongs.delete(key)
  }
  entry.result = entry.result.then(song => {
    // Keep misses and unusually long charts out of the cache.
    if (!song || (song.lyrics?.length ?? 0) + (song.chords?.length ?? 0) > songCacheMaxChartLength) forget()
    return song
  }, error => {
    forget()
    throw error
  })

  const oldest = publicSongs.keys().next().value
  if (publicSongs.size >= songCacheMaxEntries && oldest !== undefined) publicSongs.delete(oldest)
  publicSongs.set(key, entry)
  return entry.result
})

export const getPublicArtist = cache(async (category: string, slug: string) => {
  if (!isPublicCategory(category)) return null
  return prisma.artist.findFirst({ where: { category, slug } })
})
