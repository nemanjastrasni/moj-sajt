import { unstable_cache } from "next/cache"
import { cache } from "react"
import { gzip, gunzip } from "node:zlib"
import { promisify } from "node:util"
import { createHash } from "node:crypto"
import { performance } from "node:perf_hooks"
import { prisma } from "@/lib/prisma"
import { difficultyLevels, type Difficulty } from "../music/difficultyModel"
import { catalogEntries, catalogEntry, matchesCatalog } from "./catalog-model"
import { assessMissingSongs } from "../music/readDifficulty"
import { assessmentRevision, storedAssessment } from "../music/storedAssessment"
import { Prisma } from "@prisma/client"
import { readChordSelection } from "./chord-search"

type CatalogSong = {
  id: string; title: string; slug: string; category: string
  artist: { name: string; slug: string }; level: Difficulty | null
}
type CatalogCard = CatalogSong & { catalogs: string[]; chartSymbols: string[] }
const compress = promisify(gzip), decompress = promisify(gunzip)
const PUBLIC_CATEGORIES = ["domace", "strane", "narodne"]
const CATALOG_PAGE_SIZE = 50
type CatalogIndex = { version: string; encoded: string; counts: Record<string, Record<string, number>> }
type CatalogSource = Omit<CatalogSong, "level"> & { musicAssessment: unknown }
const songCard = ({ id, title, slug, category, artist, level }: CatalogSong) => ({ id, title, slug, category, artist, level })

function reportSlowCatalog(phase: "build" | "read", started: number, timings: Record<string, number>) {
  const durationMs = Math.round(performance.now() - started)
  if (durationMs >= 1000) console.warn("[playlist-catalog]", JSON.stringify({ phase, durationMs, ...timings }))
}

// Read stored public assessments once for all categories for thirty minutes.
// Compression keeps the metadata index comfortably below the data-cache size limit.
// Full lyrics, chord bodies, accounts and personal settings never enter this cache.
async function buildCatalog(): Promise<CatalogIndex> {
  const started = performance.now()
  // Keep metadata/assessment and changed source reads in one consistent snapshot.
  // Parsing happens after the transaction has released its connection.
  const { rows, sources } = await prisma.$transaction(async tx => {
    const rows = await tx.$queryRaw<CatalogSource[]>(Prisma.sql`
      SELECT s.id,s.title,s.slug,s.category,s."musicAssessment",
        jsonb_build_object('name',a.name,'slug',a.slug) AS artist
      FROM public."Song" s JOIN public."Artist" a ON a.id=s."artistId"
      WHERE s.category IN (${Prisma.join(PUBLIC_CATEGORIES)})
      ORDER BY s.popularity DESC,s.title ASC,s.id ASC`)
    const changed = rows.filter(song => !storedAssessment(song.musicAssessment)).map(song => song.id)
    const sources = changed.length ? await tx.song.findMany({
      where: { id: { in: changed } }, select: { id: true, lyrics: true, chords: true },
    }) : []
    return { rows, sources }
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, maxWait: 5000, timeout: 15000 })
  const databaseFinished = performance.now()
  const changedAssessments = await assessMissingSongs(sources)
  const cards: CatalogCard[] = rows.map(song => {
    const assessment = storedAssessment(song.musicAssessment) ?? changedAssessments.get(song.id)
    if (!assessment) throw Error("Catalog source snapshot is incomplete")
    return { id: song.id, title: song.title, slug: song.slug, category: song.category, artist: { name: song.artist.name, slug: song.artist.slug }, level: assessment.level,
      catalogs: catalogEntries.filter(entry => matchesCatalog(song, entry.slug, assessment)).map(entry => entry.slug),
      chartSymbols: assessment.chords }
  })
  const counts: CatalogIndex["counts"] = Object.fromEntries(["all", ...PUBLIC_CATEGORIES].map(category => [category, {}]))
  for (const card of cards) {
    const selections = [...card.catalogs, ...difficultyLevels.flatMap((_, maximum) => card.level !== null && difficultyLevels.indexOf(card.level) <= maximum ? ["skill:" + maximum] : [])]
    for (const category of ["all", card.category]) for (const selection of selections) counts[category][selection] = (counts[category][selection] ?? 0) + 1
  }
  const processingFinished = performance.now()
  // Favor lower CPU cost when rebuilding this server-side cache.
  const zipped = await compress(JSON.stringify(cards), { level: 3 })
  const result = { version: createHash("sha256").update(zipped).digest("hex"), encoded: zipped.toString("base64"), counts }
  reportSlowCatalog("build", started, {
    databaseMs: Math.round(databaseFinished - started),
    processingMs: Math.round(processingFinished - databaseFinished),
    encodingMs: Math.round(performance.now() - processingFinished),
    songs: rows.length, sourceReads: sources.length, compressedBytes: zipped.length,
  })
  return result
}

// Share only work currently in progress, including background cache refreshes.
// Completed snapshots remain governed by Next's TTL and admin invalidation tag.
let building: Promise<CatalogIndex> | null = null
function sharedBuild() {
  if (!building) {
    const pending = buildCatalog()
    building = pending
    const completed = () => { if (building === pending) building = null }
    void pending.then(completed, completed)
  }
  return building
}
const encodedCatalog = unstable_cache(sharedBuild, ["playlist-catalog-index-v7", assessmentRevision, JSON.stringify(catalogEntries)], { revalidate: 1800, tags: ["playlist-catalog"] })
const catalogIndex = cache(encodedCatalog)
const pageCount = (total: number) => Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE))

async function decodeCatalog(index: CatalogIndex): Promise<CatalogCard[]> {
  return JSON.parse((await decompress(Buffer.from(index.encoded, "base64"))).toString("utf8"))
}

async function chordPositions(index: CatalogIndex) {
  // Ordinary catalog requests never load the chord parser for stored assessments.
  // All chord searches share one lookup per catalog revision.
  return unstable_cache(async () => {
    const { chartChordKey } = await import("./chart-chords")
    const identities = new Map<string, string | null>()
    const positions: Record<string, number[]> = {}
    const cards = await decodeCatalog(index)
    for (const [position, card] of cards.entries()) {
      const key = chartChordKey(card.chartSymbols, identities)
      if (key) (positions[key] ??= []).push(position)
    }
    return (await compress(JSON.stringify(positions))).toString("base64")
  }, ["playlist-chord-index-v1", index.version], { revalidate: 1800, tags: ["playlist-catalog"] })()
}

export const exactChordCatalogPage = cache(async (chords: readonly string[], page: number) => {
  const selection = readChordSelection(chords)
  if (!selection?.length) return null
  const { chartChordKey } = await import("./chart-chords")
  const key = chartChordKey(selection)
  if (!key) return null

  const index = await catalogIndex()
  const encoded = await chordPositions(index)
  const positions: Record<string, number[]> = JSON.parse((await decompress(Buffer.from(encoded, "base64"))).toString("utf8"))
  const matches = positions[key] ?? []
  const pages = pageCount(matches.length)
  const current = Math.min(pages, Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1)
  const cards = matches.length ? await decodeCatalog(index) : []
  return { total: matches.length, pages, current, songs: matches.slice((current - 1) * CATALOG_PAGE_SIZE, current * CATALOG_PAGE_SIZE).map(position => songCard(cards[position])) }
})

export const catalogPage = cache(async (slug: string, category: string | null, page: number, maximumSkill: number | null = null) => {
  if (category !== null && !PUBLIC_CATEGORIES.includes(category) || maximumSkill === null && !catalogEntry(slug) || maximumSkill !== null && (!Number.isInteger(maximumSkill) || maximumSkill < 0 || maximumSkill >= difficultyLevels.length)) return { total: 0, pages: 1, current: 1, songs: [] as CatalogSong[] }
  const started = performance.now()
  const selection = maximumSkill === null ? slug : "skill:" + maximumSkill
  // Read the shared index outside the page cache: nested unstable_cache calls
  // bypass the inner cache in Next 15 and would repeat the expensive assessment.
  const index = await catalogIndex()
  const indexFinished = performance.now()
  const total = index.counts[category ?? "all"][selection] ?? 0, pages = pageCount(total)
  const current = Math.min(pages, Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1)
  // Include the source revision so a refreshed index cannot serve an older page.
  // Only finite public filters and the actual clamped page enter the cache key.
  const result = await unstable_cache(async () => {
    const cards = await decodeCatalog(index)
    const filtered = cards.filter(song => (category === null || song.category === category) && (maximumSkill === null ? song.catalogs.includes(slug) : song.level !== null && difficultyLevels.indexOf(song.level) <= maximumSkill))
    return { total, pages, current, songs: filtered.slice((current - 1) * CATALOG_PAGE_SIZE, current * CATALOG_PAGE_SIZE).map(songCard) }
  }, ["playlist-catalog-page-v1", index.version, selection, category ?? "all", String(current)], { revalidate: 1800, tags: ["playlist-catalog"] })()
  reportSlowCatalog("read", started, {
    indexReadMs: Math.round(indexFinished - started),
    pageReadMs: Math.round(performance.now() - indexFinished),
  })
  return result
})

export async function publicCatalogPage(slug: string, category: string | null, value: unknown) {
  if (value !== undefined && (typeof value !== "string" || !/^[1-9]\d*$/.test(value))) return null
  const page = value === undefined ? 1 : Number(value)
  if (!Number.isSafeInteger(page) || !catalogEntry(slug) || (category !== null && !PUBLIC_CATEGORIES.includes(category))) return null

  if (page > 1) {
    const index = await catalogIndex()
    if (page > pageCount(index.counts[category ?? "all"][slug] ?? 0)) return null
  }
  return catalogPage(slug, category, page)
}

export function catalogPageNumber(value: unknown) {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Math.min(1000, Number(value)) : 1
}
