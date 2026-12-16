
import Link from "next/link"
import type { Metadata } from "next"
import { readArtistCards } from "@/lib/artists/publicCatalog"
import GuideText from "@/app/components/GuideText"
import { categoryContent } from "@/lib/seo/categoryContent"
import guide from "@/app/components/CatalogGuide.module.css"
import ArtistMosaic from "@/app/components/ArtistMosaic"
import styles from "@/app/components/ArtistMedia.module.css"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { isPublicCategory, routePath } from "@/lib/seo/site"
import { notFound } from "next/navigation"
import { artistCatalogLetters } from "@/lib/artists/catalogLetters"
import Breadcrumbs from "@/app/components/Breadcrumbs"
import { getCategoryLabel } from "@/lib/categories"
import { guitarPracticeSongs } from "@/lib/guitarPracticeSongs"

export const revalidate = 300

export function generateStaticParams() {
  // Generate these public pages on first visit, so builds don't depend on catalog reads.
  return []
}

export async function generateMetadata(
  { params }: { params: Promise<{ category: string }> }
): Promise<Metadata> {
  const { category } = await params
  if (!isPublicCategory(category)) notFound()
  const copy = categoryContent[category]
  return publicPageMetadata(copy.title, copy.description, routePath("pesme", category))
}


export default async function CategoryPage(
  { params }: { params: Promise<{ category: string }> }
) {
  const { category } = await params
  if (!isPublicCategory(category)) notFound()
  const copy = categoryContent[category]

  const artists = await readArtistCards(category)

  const letters = artistCatalogLetters(artists)
  const practice = guitarPracticeSongs.filter(song => song.path.startsWith(routePath("pesme", category) + "/"))

  return (
    <div className={styles.page}>
      <Breadcrumbs items={[
        { name: "Početna", path: "/" },
        { name: "Pesme", path: "/pesme" },
        { name: getCategoryLabel(category), path: routePath("pesme", category) },
      ]} />
      <h1 className={styles.heading}><GuideText text={copy.heading} /></h1>
      <p className={guide.guide}><GuideText text={copy.intro} /></p>
      <nav className={styles.letters} aria-label="A-Z">
        {letters.map(letter => (
          <Link
            prefetch={false}
            key={letter}
            href={`/pesme/${category}/slovo/${letter === "#" ? "num" : letter.toLowerCase()}`}
          >
            {letter}
          </Link>
        ))}
      </nav>
      <ArtistMosaic artists={artists} category={category} />

      {practice.length > 0 && <section className={guide.guide} aria-labelledby="katalog-vezbanje">
        <h2 id="katalog-vezbanje"><GuideText text={{ sr: "Predlozi za vežbanje po pesmama", en: "Songs to practise with" }} /></h2>
        <ul className={guide.practiceSongs}>
          {practice.map(song => <li key={song.path}>
            <h3><Link href={song.path} prefetch={false} translate="no">{song.title} – {song.artist}</Link></h3>
            <p><GuideText text={song.exercise} /></p>
          </li>)}
        </ul>
      </section>}

      <div className={guide.guide}>
        <nav className={guide.links} aria-label="Pesme i vežbanje">
          <Link href={routePath("top-50", category)} prefetch={false}>Top 50 – {getCategoryLabel(category)}</Link>
          <Link href={routePath("biografija", category)} prefetch={false}><GuideText text={{ sr: "Biografije i diskografije izvođača", en: "Artist biographies and discographies" }} /></Link>
          <Link href={`/plejliste/${category}`} prefetch={false}><GuideText text={{ sr: "Izbor pesama za vežbanje", en: "Songs for practice" }} /></Link>
          <Link href="/akordi" prefetch={false}><GuideText text={{ sr: "Dijagrami i oznake akorda", en: "Chord diagrams and symbols" }} /></Link>
          <Link href="/vodici" prefetch={false}><GuideText text={{ sr: "Uputstva za gitaru i plejliste", en: "Guitar and playlist guides" }} /></Link>
        </nav>
      </div>
    </div>
  )
}
