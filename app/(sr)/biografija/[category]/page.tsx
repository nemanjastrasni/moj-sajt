import { notFound } from "next/navigation"
import { BiographyLetters } from "@/app/(sr)/biografija/components/BiographyCatalog"
import { readBiographyArtists } from "@/lib/biographies/server"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { isPublicCategory, routePath } from "@/lib/seo/site"
import type { GuideText } from "@/lib/guitarGuides"

export const revalidate = 300

export function generateStaticParams() {
  // Keep catalog reads out of the build, as on the song category pages.
  return []
}

const categoryCopy: Record<string, { heading: GuideText; intro: GuideText }> = {
  domace: {
    heading: {
      sr: "Domaći i ex-Yu izvođači – biografije i diskografije",
      en: "Domestic and ex-Yu artists – biographies and discographies",
    },
    intro: {
      sr: "Pronađi domaće i ex-Yu pop i rok izvođače po početnom slovu. Na profilu pogledaj kako su započeli karijeru i koja su izdanja objavili, gde su ti podaci dostupni.",
      en: "Browse domestic and ex-Yu pop and rock artists by initial. Artist profiles cover career beginnings and releases where information is available.",
    },
  },
  narodne: {
    heading: {
      sr: "Izvođači narodne muzike – biografije i diskografije",
      en: "Folk music artists – biographies and discographies",
    },
    intro: {
      sr: "Pregledaj pevače i grupe narodne muzike. Izaberi prvo slovo imena izvođača da pronađeš profil sa dostupnom biografijom i izdanjima.",
      en: "Browse folk singers and groups. Choose the first letter of an artist’s name to find a profile with available biography and release information.",
    },
  },
  strane: {
    heading: {
      sr: "Strani izvođači – biografije i diskografije",
      en: "International artists – biographies and discographies",
    },
    intro: {
      sr: "Potraži strane muzičare i bendove po početnom slovu. Na profilu možeš da pročitaš o izvođaču i pronađeš dostupne podatke o albumima i singlovima.",
      en: "Find international musicians and bands by initial. Open an artist profile for background information and available album and single listings.",
    },
  },
}

type Props = { params: Promise<{ category: string }> }

export async function generateMetadata({ params }: Props) {
  const { category } = await params
  if (!isPublicCategory(category)) notFound()
  const { heading, intro } = categoryCopy[category]
  return publicPageMetadata(heading.sr, intro.sr, routePath("biografija", category))
}

export default async function BioCategory({ params }: Props) {
  const { category } = await params
  if (!isPublicCategory(category)) notFound()
  const { heading, intro } = categoryCopy[category]
  return <BiographyLetters
    category={category}
    artists={await readBiographyArtists(category)}
    heading={heading}
    intro={intro}
  />
}
