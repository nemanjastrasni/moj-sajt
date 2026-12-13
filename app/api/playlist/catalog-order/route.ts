import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { submissionUser } from "@/lib/submissions/server"
import { SubmissionError } from "@/lib/submissions/errors"
import { playlistId } from "@/lib/playlists/validation"
import { personalPlaylistOrder } from "@/lib/playlists/personal-order"
import { playlistBody, playlistFailure, playlistTransaction, privateHeaders } from "@/lib/playlists/server"

const sameOrder = (left: string[], right: string[]) => left.length === right.length && left.every((id, index) => id === right[index])
const conflict = () => new SubmissionError(409, "Plejliste su se promenile. Proveri novi redosled i pokusaj ponovo.")

export async function PUT(request: Request) {
  try {
    const actor = await submissionUser(), { previous, items } = await playlistBody(request)
    if (!Array.isArray(previous) || !Array.isArray(items) || items.length > 2000 || previous.length !== items.length) throw new SubmissionError(400, "Proveri redosled plejlista.")
    const before = previous.map(playlistId), after = items.map(playlistId), ids = new Set(before)
    if (ids.size !== before.length || new Set(after).size !== after.length || after.some(id => !ids.has(id))) throw new SubmissionError(400, "Proveri redosled plejlista.")
    const saved = await playlistTransaction(async tx => {
      const user = await tx.user.findUnique({ where: { id: actor.id }, select: { banned: true } })
      if (!user || user.banned) throw new SubmissionError(403, "Nije dozvoljeno.")
      const rows = await tx.playlist.findMany({ where: { userId: actor.id }, orderBy: personalPlaylistOrder, select: { id: true } })
      const current = rows.map(row => row.id)
      if (sameOrder(current, after)) return current
      if (!sameOrder(current, before)) throw conflict()
      const changed = await tx.$executeRaw`
        UPDATE public."Playlist" AS playlist
        SET "position" = ordered.ordinality::integer - 1
        FROM jsonb_array_elements_text(${JSON.stringify(after)}::jsonb)
          WITH ORDINALITY AS ordered(id, ordinality)
        WHERE playlist.id = ordered.id AND playlist."userId" = ${actor.id}`
      if (changed !== after.length) throw conflict()
      return after
    })
    try { revalidatePath("/profile/plejliste") } catch {}
    return NextResponse.json({ items: saved }, { headers: privateHeaders })
  } catch (error) { return playlistFailure(error) }
}
