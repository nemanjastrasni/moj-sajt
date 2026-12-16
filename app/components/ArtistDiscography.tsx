import StructuredData from "./StructuredData"
import { albumListData } from "@/lib/seo/structured-data"
import DiscographyTable from "./DiscographyTable"
import ArtistWikiCredit from "./ArtistWikiCredit"
import UiText from "./UiText"
import styles from "./ArtistDiscography.module.css"

export default function ArtistDiscography({ artistId, value }: { artistId: string; value: unknown }) {
  const headingId = `discography-${artistId}`
  const albums = albumListData(value)
  return (
    <section className={styles.section} aria-labelledby={headingId}>
      {albums.length > 0 && <StructuredData data={{ "@context": "https://schema.org", "@type": "ItemList", itemListElement: albums.map((album, index) => ({ "@type": "ListItem", position: index + 1, item: album })) }} />}
      <h2 id={headingId}><UiText text="Diskografija" /></h2>
      <DiscographyTable value={value} />
      <ArtistWikiCredit artistId={artistId} field="discography" value={value} />
    </section>
  )
}
