import manifest from "@/public/artist-photos/manifest.json"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { creditsSlice } from "@/lib/seo/credits"
import PhotoCredits from "@/app/components/PhotoCredits"
export const metadata = publicPageMetadata("Izvori fotografija i autori", "Pregledaj autore, izvore i licence fotografija izvođača na sajtu GitarAkordi, uz veze ka izvornim fotografijama i napomene o izmenama.", "/foto-izvori")
export default function PhotoCreditsPage() {
  const listing = creditsSlice(manifest.photos, 1)!
  return <PhotoCredits photos={listing.rows} page={listing.page} pages={listing.pages} />
}
