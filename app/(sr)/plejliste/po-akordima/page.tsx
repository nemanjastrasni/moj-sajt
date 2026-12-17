import Link from "next/link"
import ChordSearchForm from "@/app/components/ChordSearchForm"
import PublicCatalogSongLink from "@/app/components/PublicCatalogSongLink"
import SongDifficulty from "@/app/components/SongDifficulty"
import UiText from "@/app/components/UiText"
import styles from "@/app/components/PlaylistClient.module.css"
import { playlistSongHref } from "@/lib/navigation/parent"
import { catalogPageNumber, exactChordCatalogPage } from "@/lib/playlists/catalog-server"
import { chordSearchHref, chordSearchPath, readChordSelection } from "@/lib/playlists/chord-search"
import { publicPageMetadata } from "@/lib/seo/metadata"

export const dynamic = "force-dynamic"
export const metadata = {
  ...publicPageMetadata("Pesme po akordima", "Izaberi akorde i pronađi pesme koje se sviraju samo sa tim akordima.", chordSearchPath),
  robots: { index: false, follow: true },
}

export default async function Page({ searchParams }: { searchParams: Promise<{ akord?: string | string[]; page?: string | string[] }> }) {
  const query = await searchParams
  const selection = readChordSelection(query.akord)
  const chords = selection ?? []
  const listing = chords.length ? await exactChordCatalogPage(chords, catalogPageNumber(query.page)) : null
  const invalid = query.akord !== undefined && !listing

  return <section className={styles.page}>
    <h1 className={styles.title}><UiText text="Pesme po akordima" /></h1>
    <p className={styles.notice}><UiText text="Izaberi akorde koje znaš. Prikazaće se zapisi koji koriste tačno te akorde." /></p>
    <ChordSearchForm key={JSON.stringify(chords)} initialChords={chords} />
    {invalid && <p className={styles.error} role="alert"><UiText text="Proveri izabrane akorde. Primeri ispravnih oznaka su Am, F#m i C/E." /></p>}
    {listing && <section aria-labelledby="chord-results">
      <h2 id="chord-results" className="text-lg font-medium"><UiText text="Rezultati pretrage" /> · <span translate="no">{chords.join(" · ")}</span></h2>
      <p className={styles.notice}><UiText text="Pronadjeno {count} pesama." values={{ count: listing.total }} /></p>
      {!listing.total && <p><UiText text="Nema pesama sa tačno tim akordima. Probaj drugu kombinaciju." /></p>}
      {listing.songs.map(song => <div key={song.id} className={styles.row}>
        <PublicCatalogSongLink hrefWithContext={playlistSongHref(song, chordSearchHref(chords, listing.current))} translate="no">
          <span className={styles.muted}>{song.artist.name}</span>{" – "}{song.title}
        </PublicCatalogSongLink>
        <span className={styles.level}><SongDifficulty level={song.level} /></span>
      </div>)}
      {listing.pages > 1 && <nav className={styles.pagination} aria-label="Stranice">
        {listing.current > 1 && <Link prefetch={false} className={styles.button} href={chordSearchHref(chords, listing.current - 1)}><UiText text="Prethodna" /></Link>}
        <span>{listing.current} / {listing.pages}</span>
        {listing.current < listing.pages && <Link prefetch={false} className={styles.button} href={chordSearchHref(chords, listing.current + 1)}><UiText text="Sledeca" /></Link>}
      </nav>}
    </section>}
  </section>
}
