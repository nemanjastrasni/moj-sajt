import GuitarAlternativePage from "@/app/components/GuitarAlternativePage"
import { guitarAlternative } from "@/lib/guitarAlternative"
import { guitarAlternativeRoute } from "@/lib/i18n/routes"
import { publicPageMetadata } from "@/lib/seo/metadata"

export const metadata = publicPageMetadata(guitarAlternative.title.en, guitarAlternative.description.en, guitarAlternativeRoute.en, { shortTitle: "Ultimate Guitar alternatives for Serbian chords", openGraphType: "article" })

export default function EnglishGuitarAlternative() {
  return <GuitarAlternativePage locale="en" />
}
