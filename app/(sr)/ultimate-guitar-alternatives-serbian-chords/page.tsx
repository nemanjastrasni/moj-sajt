import GuitarAlternativePage from "@/app/components/GuitarAlternativePage"
import { guitarAlternative } from "@/lib/guitarAlternative"
import { guitarAlternativeRoute } from "@/lib/i18n/routes"
import { publicPageMetadata } from "@/lib/seo/metadata"

export const metadata = publicPageMetadata(guitarAlternative.title.sr, guitarAlternative.description.sr, guitarAlternativeRoute.sr, { shortTitle: "Ultimate Guitar alternative za akorde domaćih pesama", openGraphType: "article" })

export default function SerbianGuitarAlternative() {
  return <GuitarAlternativePage locale="sr" />
}
