import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { contentAdmin } from "@/lib/adminContent/server"
import { isReviewStatus, type ReviewStatus } from "@/lib/songReview/model"
import SongReviewBadge from "./SongReviewBadge"
import styles from "./ArtistSongList.module.css"
import type { Difficulty } from "@/lib/music/difficultyModel"
import SongDifficulty from "./SongDifficulty"
import UiText from "./UiText"
import { difficultyExplanation } from "@/lib/music/difficultyModel"
import SongPerformers from "./SongPerformers"
import { listedPerformerArtists, performerArtists, type SongPerformerView } from "@/lib/artists/performers"
import exactSongRedirects from "@/lib/seo/exact-song-redirects.json"
import legacyRedirects from "@/lib/seo/legacy-redirects.json"

type Song = { id: string; slug: string; title: string; lyrics?: string; chords?: string | null; difficulty?: string; assessment?: { level: Difficulty | null; hasChords: boolean }; artist?: { slug: string; category: string | null }; performers?: { artist: SongPerformerView; showOnArtistPage?: boolean }[] }
type Props = { category: string; artist: string; songs: Song[]; artistId?: string }
// Earlier rules in Next's configuration take precedence.
const songRedirects = new Map([...exactSongRedirects, ...legacyRedirects].map(rule => [rule.source, rule.destination]))

function songListRows({ category, artist, songs }: Props, isAdmin: boolean) {
  const rows = songs.map(song => ({
    song,
    path: `/pesme/${encodeURIComponent(song.artist?.category ?? category)}/${encodeURIComponent(song.artist?.slug ?? artist)}/${encodeURIComponent(song.slug)}`,
  }))
  // Admin review badges correspond to the original database records.
  if (isAdmin) return rows

  const knownPaths = new Set(rows.map(row => row.path))
  return rows.flatMap(row => {
    const target = songRedirects.get(row.path)
    if (!target) return [row]
    if (knownPaths.has(target)) return []
    knownPaths.add(target)
    return [{ ...row, path: target }]
  })
}

export default async function ArtistSongList({ category, artist, songs, artistId }: Props) {
  const admin = songs.length ? await contentAdmin() : null
  const statuses = new Map<string, ReviewStatus>()
  if (admin) {
    const reviews = await prisma.songReview.findMany({
      where: { songId: { in: songs.map(song => song.id) } },
      select: { songId: true, status: true },
    })
    for (const review of reviews) if (isReviewStatus(review.status)) statuses.set(review.songId, review.status)
  }
  return <ArtistSongRows category={category} artist={artist} artistId={artistId} songs={songs} statuses={admin ? statuses : undefined} />
}

export function ArtistSongRows({ category, artist, songs, statuses, artistId }: Props & { statuses?: Map<string, ReviewStatus> }) {
  const rows = songListRows({ category, artist, songs }, Boolean(statuses))
  return <><ul className={styles.list}>
    {rows.map(({ song, path }) => {
      const artists = performerArtists(song.performers)
      const listed = listedPerformerArtists(song.performers)
      // The first listed performer is the default back target.
      const artistContext = artistId && listed[0]?.id !== artistId && listed.some(item => item.id === artistId) ? "?artist=" + encodeURIComponent(artistId) : ""
      const assessment = song.assessment ?? (() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports -- Server-only compatibility for legacy callers without supplied assessments.
        const { estimateDifficulty } = require("../../lib/music/difficulty") as typeof import("../../lib/music/difficulty")
        const result = estimateDifficulty(song)
        return { level: result.level, hasChords: result.chords.length > 0 }
      })()
      return <li key={song.id} className={styles.row}>
      <Link href={path + artistContext} prefetch={false} className={styles.link}>
        {assessment.hasChords ? "\uD83C\uDFB8 " : "\uD83C\uDFB5 "}
        {song.title}
        <span className={styles.difficulty}>{" \u2022 "}<SongDifficulty level={assessment.level} /></span>
      </Link>
      {statuses && <span className={styles.status}><SongReviewBadge status={statuses.get(song.id) ?? "unreviewed"} /></span>}
      <SongPerformers artists={artists} compact />
    </li>})}
  </ul>{rows.length > 0 && <p className={styles.note}><UiText text={difficultyExplanation} /></p>}</>
}
