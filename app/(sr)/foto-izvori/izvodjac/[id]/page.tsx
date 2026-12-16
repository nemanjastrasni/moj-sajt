import manifest from "@/public/artist-photos/manifest.json"
import { notFound } from "next/navigation"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { artistCreditPath } from "@/lib/seo/credits"
import PhotoCredits from "@/app/components/PhotoCredits"
type Props = { params: Promise<{ id: string }> }
export const revalidate = false
export function generateStaticParams() { return [] }
async function read({ params }: Props) { const { id } = await params; const photo = manifest.photos.find(row => row.artistId === id); if (!photo) notFound(); return photo }
export async function generateMetadata(props: Props) {
  const photo = await read(props)
  return publicPageMetadata(photo.artistName + " – Izvor fotografije", "Fotografija izvođača " + photo.artistName + ": autor, izvor, licenca i zabeležene izmene. Pogledaj izvornu fotografiju i uslove njenog korišćenja.", artistCreditPath("/foto-izvori", photo.artistId))
}
export default async function Page(props: Props) { const photo = await read(props); return <PhotoCredits photos={[photo]} pagePath={artistCreditPath("/foto-izvori", photo.artistId)} /> }
