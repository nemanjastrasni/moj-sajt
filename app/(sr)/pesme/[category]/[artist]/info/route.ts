import { artistInfoHref, mergedArtistHref } from "@/lib/artists/mergeRedirect"
import { getPublicArtist } from "@/lib/publicPages"

type Props = { params: Promise<{ category: string; artist: string }> }

export async function GET(request: Request, { params }: Props) {
  const { category, artist } = await params
  const current = await getPublicArtist(category, artist)
  const href = current ? artistInfoHref(category, current) : await mergedArtistHref(category, artist, "info")

  if (!href) {
    return new Response("Izvođač nije pronađen.", { status: 404, headers: { "Cache-Control": "no-store" } })
  }

  return new Response(null, {
    status: 308,
    headers: { Location: href + new URL(request.url).search, "Cache-Control": "private, max-age=300" },
  })
}
