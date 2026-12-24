import { prisma } from "@/lib/prisma"
import PlaylistClient from "@/app/components/PlaylistClient"
import PlaylistCatalog from "@/app/components/PlaylistCatalog"
import { notFound } from "next/navigation"
import { playlistOrder, playlistViewerId, readablePlaylistWhere } from "@/lib/playlists/server"
import { catalogEntry } from "@/lib/playlists/catalog-model"
import { publicCatalogPage } from "@/lib/playlists/catalog-server"
import { isPublicCategory, routePath } from "@/lib/seo/site"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { getCategoryLabel } from "@/lib/categories"
import { playlistCatalogMetadata } from "@/lib/seo/playlistContent"

export const dynamic = "force-dynamic"
type Props = { params: Promise<{ id: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }

async function readCatalog(id: string, query: Awaited<Props["searchParams"]>) {
  const category = typeof query?.category === "string" && isPublicCategory(query.category) ? query.category : null
  const listing = await publicCatalogPage(id, category, query?.page)
  if (!listing) notFound()
  return { category, listing }
}

export async function generateMetadata({ params, searchParams }: Props) {
  const { id } = await params
  const entry = catalogEntry(id)
  if (!entry) return { title: "Plejlista", robots: { index: false, follow: false } }
  const { category, listing: { current, total } } = await readCatalog(id, await searchParams)
  const canonicalQuery: Record<string, string> = {}
  if (current > 1) canonicalQuery.page = String(current)
  if (category) canonicalQuery.category = category
  const copy = playlistCatalogMetadata(entry, category ? getCategoryLabel(category) : null, current)
  return {
    ...publicPageMetadata(copy.title, copy.description, routePath("plejliste", id), { canonicalQuery, shortTitle: copy.shortTitle }),
    ...(!total ? { robots: { index: false, follow: true } } : {}),
  }
}
export default async function Page({ params, searchParams }: Props) {
  const { id } = await params
  if (catalogEntry(id)) {
    const { category, listing } = await readCatalog(id, await searchParams)
    return <PlaylistCatalog slug={id} listing={listing} category={category ?? undefined} />
  }
  const viewerId = await playlistViewerId()
  const playlist = await prisma.playlist.findFirst({
    where: readablePlaylistWhere(id, viewerId),
    select: {
      id: true, name: true, userId: true, isPublic: true,
      songs: { orderBy: playlistOrder, select: {
        id: true, songId: true, playlistId: true, order: true,
        setting: { select: { userId: true, transpose: true, capo: true } },
        song: { select: { title: true, slug: true, category: true, artist: { select: { name: true, slug: true } } } },
      } },
    },
  })
  if (!playlist) notFound()
  const songs = playlist.songs.map(({ setting, ...item }) => ({ ...item, ...(playlist.userId === viewerId && setting?.userId === viewerId ? { settings: { transpose: setting.transpose, capo: setting.capo } } : {}) }))
  return <PlaylistClient
    key={JSON.stringify([playlist.id, playlist.name, playlist.isPublic, songs.map(item => [item.id, item.order, item.song.title, item.song.artist.name, item.settings])])}
    playlistId={playlist.id} name={playlist.name} initialPublic={playlist.isPublic}
    canEdit={playlist.userId === viewerId} initialSongs={songs}
  />
}
