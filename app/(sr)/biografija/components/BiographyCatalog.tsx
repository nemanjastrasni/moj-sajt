import Link from "next/link"
import ArtistImage from "@/app/components/ArtistImage"
import UiText from "@/app/components/UiText"
import GuideText from "@/app/components/GuideText"
import guide from "@/app/components/CatalogGuide.module.css"
import type { GuideText as LocalizedText } from "@/lib/guitarGuides"
import { routePath } from "@/lib/seo/site"
import { getArtistImage } from "@/lib/artistPhotos"
import { artistsForBiographyLetter, biographyLetters, type BiographyArtist } from "@/lib/biographies/catalog"
import styles from "@/app/components/ArtistMedia.module.css"

type BiographyLettersProps = {
  category: string
  artists: BiographyArtist[]
  heading: LocalizedText
  intro: LocalizedText
}

export function BiographyLetters({ category, artists, heading, intro }: BiographyLettersProps) {
  const letters = biographyLetters(artists)
  return <div className={styles.page}>
    <h1 className={styles.heading}><GuideText text={heading} /></h1>
    <p className={guide.guide}><GuideText text={intro} /></p>
    {letters.length ? <nav className={styles.letters} aria-label="A-Z">
      {letters.map(letter => <Link key={letter} href={`/biografija/${encodeURIComponent(category)}/slovo/${letter === "#" ? "num" : encodeURIComponent(letter.toLowerCase())}`} prefetch={false}>{letter}</Link>)}
    </nav> : <p><UiText text="Nema dostupnih biografija ili diskografija." /></p>}
    <div className={guide.links}>
      <Link href={routePath("pesme", category)} prefetch={false}>
        <GuideText text={{ sr: "Pesme i akordi iz ove kategorije", en: "Songs and chords in this category" }} />
      </Link>
    </div>
  </div>
}

export function BiographyArtists({ category, letter, artists }: { category: string; letter: string; artists: BiographyArtist[] }) {
  const selected = artistsForBiographyLetter(artists, letter)
  return <div className={styles.page}>
    <h1 className={styles.heading}><UiText text="Izvođači" /> - {letter.toUpperCase()}</h1>
    {selected.length ? <ul>
      {selected.map(artist => <li key={artist.id}>
        <Link href={`/biografija/${encodeURIComponent(category)}/${encodeURIComponent(artist.slug)}`} prefetch={false} className={styles.artistRow}>
          <ArtistImage src={getArtistImage(artist)} name={artist.name} />
          <span>{artist.name}</span>
        </Link>
      </li>)}
    </ul> : <p><UiText text="Nema dostupnih biografija ili diskografija." /></p>}
  </div>
}
