import { persistSongAssessment } from "@/lib/music/assessment"
import { storedAssessment } from "@/lib/music/storedAssessment"
import { randomUUID } from "node:crypto"
import { Prisma } from "@prisma/client"
import { revalidatePath, revalidateTag } from "next/cache"
import { clearPublicSongCache } from "@/lib/publicPages"
import { prisma } from "@/lib/prisma"
import { slugify } from "@/lib/until/slug"
import { submissionUser } from "@/lib/submissions/server"
import { SubmissionError } from "@/lib/submissions/validation"
import { readLimitedJson, RequestBodyError } from "@/lib/auth/request"
import { isSameOrigin } from "@/lib/auth/origin.cjs"
import { NextResponse } from "next/server"
import { ADMIN_PAGE_SIZE, adminSongWhere, escapeAdminLike, type AdminSongFilters } from "./query"
import { isPublicCategory } from "@/lib/seo/site"
import { indexNowArtistPaths, indexNowSongPath, queueIndexNow } from "@/lib/seo/indexnow"
import type { AdminPerformerCredit, ArtistChoice, SongBatch, validateSongEdit } from "./validation"

export const requireSongAdmin = () => submissionUser(true)
export function adminSameOrigin(request: Request) {
  if (!isSameOrigin(request)) throw new SubmissionError(403, "Nije dozvoljeno.")
}
export async function adminSongBody(request: Request) {
  adminSameOrigin(request)
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new SubmissionError(415, "Ocekuju se JSON podaci.")
  try { return await readLimitedJson(request, 600000) }
  catch (error) { if (error instanceof RequestBodyError) throw new SubmissionError(error.status, error.status === 413 ? "Podaci su preveliki. Smanji broj pesama u jednom unosu." : "Neispravni podaci."); throw error }
}
export function adminSongFailure(error: unknown) {
  if (error instanceof SubmissionError) return NextResponse.json({ error: error.message }, { status: error.status })
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return NextResponse.json({ error: "Pesma ili izvodjac sa istom oznakom vec postoji. Osvezi spisak i proveri duplikate." }, { status: 409 })
    if (error.code === "P2025") return NextResponse.json({ error: "Pesma nije pronadjena. Osvezi spisak." }, { status: 404 })
  }
  return NextResponse.json({ error: "Baza trenutno nije dostupna. Pokusaj ponovo kasnije." }, { status: 503 })
}
async function transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try { return await prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 15000 }) }
    catch (error) { if (attempt < 2 && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") continue; throw error }
  }
}
async function chooseArtist(tx: Prisma.TransactionClient, input: ArtistChoice, allowCreate: boolean, metadata?: SongBatch) {
  const matches = input.artistId ? [] : await tx.artist.findMany({ where: { name: { equals: escapeAdminLike(input.artistName), mode: "insensitive" } }, take: 2 })
  if (matches.length > 1) throw new SubmissionError(409, "Vise izvodjaca ima taj naziv. Izaberi tacnog iz liste.")
  let artist = input.artistId ? await tx.artist.findUnique({ where: { id: input.artistId } }) : matches[0]
  if (!artist && (input.artistId || !allowCreate)) throw new SubmissionError(404, "Izvodjac nije pronadjen. Izaberi ga ponovo.")
  if (artist && artist.category !== input.category) throw new SubmissionError(409, "Kategorija pesme mora odgovarati kategoriji izvodjaca. Promenu izvodjaca uradi u njegovom panelu.")
  if (!artist) artist = await tx.artist.create({ data: { name: input.artistName, slug: slugify(input.artistName) || "izvodjac-" + randomUUID(), category: input.category, bio: metadata?.artistBio || null, ...(metadata?.artistDiscography.trim() ? { discography: metadata.artistDiscography.split(/\r?\n/).map(line => line.trim()).filter(Boolean) } : {}) } })
  return artist
}
async function duplicateTitle(tx: Prisma.TransactionClient, artistId: string, title: string, except?: string) {
  if (await tx.song.findFirst({ where: { artistId, title: { equals: escapeAdminLike(title), mode: "insensitive" }, ...(except ? { id: { not: except } } : {}) } })) throw new SubmissionError(409, `Pesma "${title}" vec postoji kod ovog izvodjaca.`)
}
async function savePerformerCredits(tx: Prisma.TransactionClient, songId: string, credits: AdminPerformerCredit[]) {
  if (credits.length) {
    const artists = await tx.artist.findMany({
      where: { id: { in: credits.map(credit => credit.artistId) } },
      select: { id: true, category: true },
    })
    if (artists.length !== credits.length || artists.some(artist => !artist.category || !isPublicCategory(artist.category))) {
      throw new SubmissionError(409, "Izaberi postojeće izvođače koji imaju javni profil.")
    }
  }
  await tx.songPerformer.deleteMany({ where: { songId } })
  if (credits.length) {
    await tx.songPerformer.createMany({ data: credits.map((credit, position) => ({ songId, position, ...credit })) })
  }
}
export async function createAdminSongs(input: SongBatch, actorId: string) {
  const { artist, songs } = await transaction(async tx => {
    const actor = await tx.user.findUnique({ where: { id: actorId }, select: { role: true, banned: true } })
    if (!actor || actor.banned || actor.role !== "admin") throw new SubmissionError(403, "Nije dozvoljeno.")
    const artist = await chooseArtist(tx, input, true, input)
    const songs = []
    for (const draft of input.songs) {
      await duplicateTitle(tx, artist.id, draft.title)
      const base = slugify(draft.title) || "pesma-" + randomUUID()
      let slug = base, suffix = 2
      while (await tx.song.findFirst({ where: { artistId: artist.id, slug } })) {
        if (suffix > 50) throw new SubmissionError(409, "Previse slicnih oznaka. Promeni naziv pesme.")
        slug = `${base}-${suffix++}`
      }
      const { performers, ...content } = draft
      if (performers?.length && !performers.some(credit => credit.artistId === artist.id)) {
        throw new SubmissionError(400, "U duet za novu pesmu uključi i glavnog izvođača.")
      }
      const song = await tx.song.create({ data: { ...content, slug, category: input.category, artistId: artist.id }, select: { id: true, title: true, slug: true } })
      if (performers?.length) await savePerformerCredits(tx, song.id, performers)
      await persistSongAssessment(tx, song.id, draft)
      await tx.songReview.create({ data: { songId: song.id, status: "manually_corrected", reviewedById: actorId, updatedAt: new Date() } })
      songs.push(song)
    }
    return { songs, artist }
  })
  queueIndexNow([...indexNowArtistPaths(artist), ...songs.map(song => indexNowSongPath(artist, song.slug))])
  return { songs, artist: { id: artist.id, name: artist.name, slug: artist.slug }, category: input.category }
}
export async function updateAdminSong(id: string, input: ReturnType<typeof validateSongEdit>) {
  const result = await transaction(async tx => {
    const before = await tx.song.findUnique({ where: { id }, include: { artist: true } })
    if (!before) throw new SubmissionError(404, "Pesma nije pronadjena.")
    const artist = await chooseArtist(tx, input, false)
    await duplicateTitle(tx, artist.id, input.title, id)
    if (await tx.song.findFirst({ where: { artistId: artist.id, slug: before.slug, id: { not: id } } })) throw new SubmissionError(409, "Ova oznaka pesme vec postoji kod izabranog izvodjaca.")
    // An untouched empty form field must not turn NULL into a content change.
    const chords = before.chords === null && input.chords === "" ? null : input.chords
    const song = await tx.song.update({ where: { id }, data: { title: input.title, lyrics: input.lyrics, chords, artistId: artist.id, category: input.category } })
    if (input.performers !== undefined) await savePerformerCredits(tx, id, input.performers)
    if (before.lyrics !== input.lyrics || before.chords !== chords || !storedAssessment(before.musicAssessment)) {
      await persistSongAssessment(tx, id, { lyrics: input.lyrics, chords })
    }
    return { song, artist, before }
  })
  const { song, artist, before } = result
  if (song.title !== before.title || song.lyrics !== before.lyrics || song.chords !== before.chords ||
      song.artistId !== before.artistId || song.category !== before.category || input.performers !== undefined) {
    queueIndexNow([
      indexNowSongPath(before.artist, before.slug), indexNowSongPath(artist, song.slug),
      indexNowSongPath(before.artist), indexNowSongPath(artist),
    ])
  }
  return result
}
export async function deleteAdminSong(id: string, title: string) {
  const song = await transaction(async tx => {
    const song = await tx.song.findUnique({ where: { id }, include: { artist: true } })
    if (!song) throw new SubmissionError(404, "Pesma nije pronadjena. Osvezi spisak.")
    if (song.title !== title) throw new SubmissionError(409, "Pesma je u medjuvremenu izmenjena. Osvezi spisak pre brisanja.")
    await tx.favorite.deleteMany({ where: { songId: id } })
    await tx.playlistSong.deleteMany({ where: { songId: id } })
    await tx.songSubmission.updateMany({ where: { publishedSongId: id }, data: { publishedSongId: null } })
    await tx.song.delete({ where: { id } })
    return song
  })
  queueIndexNow([indexNowSongPath(song.artist, song.slug), indexNowSongPath(song.artist)])
  return song
}
export async function listAdminSongs(filters: AdminSongFilters) {
  const where = adminSongWhere(filters)
  const total = await prisma.song.count({ where })
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
  const page = Math.min(filters.page, totalPages)
  const orderBy: Prisma.SongOrderByWithRelationInput[] = filters.sort === "title" ? [{ title: "asc" }, { id: "asc" }] : filters.sort === "artist" ? [{ artist: { name: "asc" } }, { title: "asc" }, { id: "asc" }] : [{ createdAt: "desc" }, { id: "desc" }]
  const songs = await prisma.song.findMany({ where, select: { id: true, title: true, slug: true, category: true, review: { select: { status: true } }, artist: { select: { id: true, name: true, slug: true } } }, orderBy, skip: (page - 1) * ADMIN_PAGE_SIZE, take: ADMIN_PAGE_SIZE })
  return { songs, total, totalPages, page }
}
export function refreshAdminSongs() {
  clearPublicSongCache()
  // Database work has committed; cache errors must not report a failed write.
  try { revalidateTag("playlist-catalog") } catch {}
  try { revalidateTag("public-artist-index"); revalidateTag("public-artist-songs") } catch {}
  try { revalidateTag("seo-sitemap"); revalidateTag("public-home-songs"); revalidateTag("admin-catalog-stats") } catch {}
  try { for (const path of ["/pesme", "/biografija", "/admin/songs", "/favorite", "/profile", "/plejliste", "/moji-predlozi"]) revalidatePath(path, "layout"); revalidatePath("/") } catch {}
}
