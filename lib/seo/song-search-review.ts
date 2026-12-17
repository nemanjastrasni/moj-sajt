import { createHash } from "node:crypto"
import reviews from "./song-search-review-rules.json"
import versionPairs from "./song-version-pairs.json"
import { routePath } from "./site"

export type SearchReviewSong = { id: string; title: string; slug: string; lyrics: string | null; chords: string | null; artist: { id: string; slug: string; category: string | null } }
type Snapshot = typeof reviews[number]["source"]
type SongLocation = Pick<Snapshot, "slug" | "artistId" | "artistSlug">
type Version = typeof versionPairs[number]["first"]
type ReviewedVersion = {
  kind: "version"
  alternativePath: string
  canonicalPath: null
  label: Version["label"]
  alternativeLabel: Version["label"]
}
export type SongSearchReview = { kind: "incomplete" | "duplicate" | "transposed"; alternativePath: string | null; canonicalPath: string | null } | ReviewedVersion
export const reviewedSongIds = [...new Set(reviews.flatMap(({ source, target }) => target ? [source.id, target.id] : [source.id]))]
export const songSearchReviewRevision = createHash("sha256").update(JSON.stringify(reviews)).digest("hex")
export const songSearchReviewSelect = { id: true, title: true, slug: true, lyrics: true, chords: true, artist: { select: { id: true, slug: true, category: true } } } as const
const versionsById = new Map<string, { source: Version; target: Version }>(
  versionPairs.flatMap(({ first, second }) => [
    [first.snapshot.id, { source: first, target: second }],
    [second.snapshot.id, { source: second, target: first }],
  ]),
)
const fingerprint = (song: SearchReviewSong) => createHash("sha256").update(JSON.stringify([song.lyrics, song.chords])).digest("hex")
function matchesLocation(location: SongLocation, song: SearchReviewSong) {
  return location.slug === song.slug && location.artistId === song.artist.id && location.artistSlug === song.artist.slug
}
function matches(snapshot: Snapshot, song: SearchReviewSong, afterArtistMerge?: SongLocation) {
  return snapshot.id === song.id && snapshot.title === song.title && snapshot.category === song.artist.category &&
    (matchesLocation(snapshot, song) || !!afterArtistMerge && matchesLocation(afterArtistMerge, song)) &&
    snapshot.fingerprint === fingerprint(song)
}
export function songReviewRule(song: SearchReviewSong) {
  return reviews.find(review => matches(review.source, song, review.sourceAfterArtistMerge)) ?? null
}
export function songVersionRule(song: SearchReviewSong) {
  const rule = versionsById.get(song.id)
  return rule && matches(rule.source.snapshot, song) ? rule : null
}
function resolveSongVersion(song: SearchReviewSong, candidates: SearchReviewSong[]): ReviewedVersion | null {
  const rule = songVersionRule(song)
  if (!rule) return null
  const target = candidates.find(candidate => matches(rule.target.snapshot, candidate))
  if (!target?.artist.category || target.artist.id !== song.artist.id) return null
  return {
    kind: "version", canonicalPath: null,
    alternativePath: routePath("pesme", target.artist.category, target.artist.slug, target.slug),
    label: rule.source.label, alternativeLabel: rule.target.label,
  }
}
export function resolveSongSearchReview(song: SearchReviewSong, candidates: SearchReviewSong[]): SongSearchReview | null {
  const rule = songReviewRule(song)
  if (!rule) return resolveSongVersion(song, candidates)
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
