import manifest from "@/public/artist-photos/manifest.json"
import { notFound, permanentRedirect } from "next/navigation"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { CREDITS_PAGE_SIZE, creditsPageNumber, creditsPagePath, creditsSlice } from "@/lib/seo/credits"
import PhotoCredits from "@/app/components/PhotoCredits"
type Props = { params: Promise<{ page: string }> }
export const dynamicParams = false
export function generateStaticParams() { return Array.from({ length: Math.max(1, Math.ceil(manifest.photos.length / CREDITS_PAGE_SIZE)) }, (_, index) => ({ page: String(index + 1) })) }
async function listing({ params }: Props) {
  const page = creditsPageNumber((await params).page)
  if (page === 1) permanentRedirect("/foto-izvori")
  const result = page && creditsSlice(manifest.photos, page)
  if (!result) notFound()
  return result
}
export async function generateMetadata(props: Props) {
  const { page } = await listing(props)
  return publicPageMetadata("Izvori fotografija – Strana " + page, "Autori i licence fotografija, strana " + page + ". Proveri izvorne fotografije izvođača, uslove korišćenja i zabeležene izmene na sajtu GitarAkordi.", creditsPagePath("/foto-izvori", page))
}
export default async function Page(props: Props) { const data = await listing(props); return <PhotoCredits photos={data.rows} page={data.page} pages={data.pages} /> }
