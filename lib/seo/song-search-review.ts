import { createHash } from "node:crypto"
import reviews from "./song-search-review-rules.json"
import { routePath } from "./site"

export type SearchReviewSong = { id: string; title: string; slug: string; lyrics: string | null; chords: string | null; artist: { id: string; slug: string; category: string | null } }
type Snapshot = typeof reviews[number]["source"]
export type SongSearchReview = { kind: "incomplete" | "duplicate" | "transposed"; alternativePath: string | null; canonicalPath: string | null }
export const reviewedSongIds = [...new Set(reviews.flatMap(({ source, target }) => target ? [source.id, target.id] : [source.id]))]
export const songSearchReviewRevision = createHash("sha256").update(JSON.stringify(reviews)).digest("hex")
export const songSearchReviewSelect = { id: true, title: true, slug: true, lyrics: true, chords: true, artist: { select: { id: true, slug: true, category: true } } } as const
const fingerprint = (song: SearchReviewSong) => createHash("sha256").update(JSON.stringify([song.lyrics, song.chords])).digest("hex")
function matches(snapshot: Snapshot, song: SearchReviewSong) {
  return snapshot.id === song.id && snapshot.title === song.title && snapshot.slug === song.slug &&
    snapshot.artistId === song.artist.id && snapshot.artistSlug === song.artist.slug && snapshot.category === song.artist.category &&
    snapshot.fingerprint === fingerprint(song)
}
export function songReviewRule(song: SearchReviewSong) {
  return reviews.find(review => review.source.id === song.id && matches(review.source, song)) ?? null
}
export function resolveSongSearchReview(song: SearchReviewSong, candidates: SearchReviewSong[]): SongSearchReview | null {
  const rule = songReviewRule(song)
  if (!rule) return null
  const targetSnapshot = rule.target
  const target = targetSnapshot ? candidates.find(candidate => candidate.id === targetSnapshot.id && matches(targetSnapshot, candidate)) : null
  const path = target?.artist.category ? routePath("pesme", target.artist.category, target.artist.slug, target.slug) : null
  if (rule.kind === "incomplete") return { kind: "incomplete", alternativePath: path, canonicalPath: null }
  if (!target || !path || target.artist.id !== song.artist.id) return null

  const identical = targetSnapshot?.fingerprint === rule.source.fingerprint
  if (rule.kind === "duplicate" && identical) return { kind: "duplicate", alternativePath: null, canonicalPath: path }
  // A transposition is reviewed against both complete charts and expires when either chart changes.
  if (rule.kind === "transposed" && !identical && target.title === song.title) return { kind: "transposed", alternativePath: path, canonicalPath: path }
  return null
}
