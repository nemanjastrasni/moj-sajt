import { cache } from "react"
import { unstable_cache } from "next/cache"
import { prisma } from "@/lib/prisma"
import { reviewedSongIds, songSearchReviewRevision, songReviewRule, songVersionRule, songSearchReviewSelect, resolveSongSearchReview, type SearchReviewSong } from "./song-search-review"

export const getSongSearchReview = cache(async (song: SearchReviewSong) => {
  const rule = songReviewRule(song)
  if (rule && !rule.target) return resolveSongSearchReview(song, [])
  const targetId = rule?.target?.id ?? songVersionRule(song)?.target.snapshot.id
  if (!targetId) return null
  try {
    const target = await prisma.song.findFirst({ where: { id: targetId }, select: songSearchReviewSelect })
    return resolveSongSearchReview(song, target ? [target] : [])
  } catch {
    // Optional cross-reference failure must not make a readable song fail.
    // A confirmed fragment remains incomplete even if its alternative is unavailable.
    return resolveSongSearchReview(song, [])
  }
})

export const getSitemapSongExclusions = unstable_cache(async () => {
  const songs = await prisma.song.findMany({ where: { id: { in: reviewedSongIds } }, select: songSearchReviewSelect })
  return songs.filter(song => {
    const review = resolveSongSearchReview(song, songs)
    return review && review.kind !== "version"
  }).map(song => song.id).sort()
}, ["song-search-review-exclusions-v3", songSearchReviewRevision], { revalidate: 300, tags: ["seo-sitemap"] })
