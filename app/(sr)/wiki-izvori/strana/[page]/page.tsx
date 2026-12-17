import { notFound, permanentRedirect } from "next/navigation"
import { allArtistWikiCredits } from "@/lib/artistWikiServer"
import { creditsPageNumber, creditsPagePath, creditsSlice } from "@/lib/seo/credits"
import { publicPageMetadata } from "@/lib/seo/metadata"
import WikiCredits from "@/app/components/WikiCredits"
export const revalidate = 1800
export function generateStaticParams() { return [] }
type Props = { params: Promise<{ page: string }> }
async function listing(props: Props) {
  const page = creditsPageNumber((await props.params).page)
  if (page === null) notFound()
  if (page === 1) permanentRedirect("/wiki-izvori")
  const result = creditsSlice(await allArtistWikiCredits(), page)
  if (!result) notFound()
  return result
}
export async function generateMetadata(props: Props) {
  const { page } = await listing(props)
  return publicPageMetadata(`Wikipedia izvori – Strana ${page}`, `Wikipedia izvori biografija i diskografija, strana ${page}. Pregledaj revizije članaka, istoriju autora, licence i zabeležene izmene za ove izvođače.`, creditsPagePath("/wiki-izvori", page))
}
export default async function Page(props: Props) {
  const result = await listing(props)
  return <WikiCredits artists={result.rows} page={result.page} pages={result.pages} />
}
