import { notFound } from "next/navigation"
import { cache } from "react"
import { allArtistWikiCredits } from "@/lib/artistWikiServer"
import { artistCreditPath } from "@/lib/seo/credits"
import { publicPageMetadata } from "@/lib/seo/metadata"
import WikiCredits from "@/app/components/WikiCredits"
export const revalidate = 1800
export function generateStaticParams() { return [] }
type Props = { params: Promise<{ id: string }> }
const read = cache(async (id: string) => {
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) notFound()
  const artist = (await allArtistWikiCredits()).find(row => row.artistId === id)
  if (!artist) notFound()
  return artist
})
export async function generateMetadata({ params }: Props) {
  const artist = await read((await params).id)
  return publicPageMetadata(`${artist.artistName} – Wikipedia izvori`, `Izvori za ${artist.artistName}: Wikipedia revizije biografije i diskografije, autori, licence i napomene o izmenama objavljenog sadržaja.`, artistCreditPath("/wiki-izvori", artist.artistId))
}
export default async function Page({ params }: Props) { const artist = await read((await params).id); return <WikiCredits artists={[artist]} pagePath={artistCreditPath("/wiki-izvori", artist.artistId)} /> }
