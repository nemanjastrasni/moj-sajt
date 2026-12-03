export type SongPerformerView = { id: string; name: string; slug: string; category: string | null }
type PerformerRow = { artist: SongPerformerView; showOnArtistPage?: boolean }
export const visiblePerformer = { showOnArtistPage: true }
export const unrestrictedArtistSong = { performers: { none: { showOnArtistPage: false } } }
export const performerSelect = { orderBy: { position: "asc" as const }, select: { showOnArtistPage: true, artist: { select: { id: true, name: true, slug: true, category: true } } } }
export function performerArtists(rows: PerformerRow[] | undefined) {
  return rows?.map(row => row.artist) ?? []
}
export function listedPerformerArtists(rows: PerformerRow[] | undefined) {
  return rows?.filter(row => row.showOnArtistPage !== false).map(row => row.artist) ?? []
}
export function performerHref(artist: SongPerformerView) {
  return `/pesme/${encodeURIComponent(artist.category ?? "domace")}/${encodeURIComponent(artist.slug)}`
}
export function isResolvedCollaboration(songs: { performers: { artistId: string }[] }[], ownerId?: string) {
  return songs.length > 0 && songs.every(song =>
    new Set(song.performers.map(row => row.artistId)).size >= 2 &&
    !song.performers.some(row => row.artistId === ownerId))
}
