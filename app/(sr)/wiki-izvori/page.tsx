import { publicPageMetadata } from "@/lib/seo/metadata"
import { allArtistWikiCredits } from "@/lib/artistWikiServer"
import { creditsSlice } from "@/lib/seo/credits"
import WikiCredits from "@/app/components/WikiCredits"
export const metadata = publicPageMetadata("Wikipedia – Izvori biografija i diskografija", "Proveri izvore biografija i diskografija izvođača: Wikipedia revizije, istoriju autora, licence CC BY-SA i napomene o izmenama teksta.", "/wiki-izvori")
export const revalidate = 1800
export default async function WikiCreditsPage() {
  const listing = creditsSlice(await allArtistWikiCredits(), 1)!
  return <WikiCredits artists={listing.rows} page={listing.page} pages={listing.pages} />
}
