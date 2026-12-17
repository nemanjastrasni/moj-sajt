import PageSchema from "@/app/components/PageSchema"
import { publicPageMetadata } from "@/lib/seo/metadata"
import Link from "next/link"
import UiText from "@/app/components/UiText"
import { catalogEntries } from "@/lib/playlists/catalog-model"
import { difficultyExplanation } from "@/lib/music/difficultyModel"
import styles from "@/app/components/PlaylistClient.module.css"
import difficultyStyles from "@/app/components/SongDifficulty.module.css"
import GuideText from "@/app/components/GuideText"
import { Headphones } from "lucide-react"
import { chordSearchPath } from "@/lib/playlists/chord-search"

export const metadata = publicPageMetadata("Plejliste za gitaru – Pesme po težini i akordima", "Izaberi pesme prema težini sviranja, broju akorda i kategoriji. Pronađi repertoar za vežbanje i svoje plejliste.", "/plejliste")

export default function PlaylistsPage() {
  return <section className={styles.page}>
    <PageSchema sr={{ title: "Plejliste za gitaru", path: "/plejliste" }}  />
    <div className={styles.header}><h1><UiText text="Plejliste" /></h1><Link className={styles.button} href="/profile/plejliste" prefetch={false}><UiText text="Moje plejliste" /></Link></div>
    <section className={styles.listening} aria-labelledby="playlist-listening">
      <div className={styles.listeningHeader}>
        <Headphones aria-hidden="true" size={28} />
        <div>
          <h2 id="playlist-listening"><UiText text="Za slušanje" /></h2>
          <p><UiText text="Slušaj YouTube snimke i napravi svoje muzičke liste." /></p>
        </div>
        <Link className={styles.listeningAction} href="/listening-playlist" prefetch={false}><UiText text="Moja muzika" /></Link>
      </div>
      <div className={styles.actions}>
        <Link className={styles.button} href="/public-listening-playlists" prefetch={false}><UiText text="Javne muzičke liste" /></Link>
        {["domace", "strane", "narodne", "mix"].map(slug => <Link className={styles.button} key={slug} href={`/top-listening-playlists/${slug}`} prefetch={false}><UiText text={{ domace: "20 najslušanijih zabavnih", strane: "20 najslušanijih stranih", narodne: "20 najslušanijih narodnih", mix: "20 najslušanijih Mix plejlisti" }[slug]!} /></Link>)}
      </div>
    </section>
    <section className={styles.band} aria-labelledby="playlist-repertoire">
      <h2 id="playlist-repertoire"><GuideText text={{ sr: "Repertoar za gitaru i PDF pesmarica", en: "Guitar repertoire and PDF songbooks" }} /></h2>
      <p><GuideText text={{ sr: "Izaberi javni pregled pesama po težini, akordima ili kategoriji. Za svoj repertoar prijavi se i dodaj pesme u ličnu plejlistu, uredi redosled za probu, koristi režim sviranja ili izvezi PDF pesmaricu.", en: "Browse public song selections by difficulty, chords or category. For a personal repertoire, sign in and add songs to your own playlist, arrange a rehearsal order, use performance mode or export a PDF songbook." }} /></p>
      <Link className={styles.button} href="/vodici/plejliste-za-gitaru-i-pdf-pesmarica" prefetch={false}><GuideText text={{ sr: "Korak po korak: napravi plejlistu i PDF", en: "Step by step: create a playlist and PDF" }} /></Link>
    </section>
    <section className={styles.band}>
      <h2><UiText text="Po težini" /></h2>
      <p className={styles.notice}><UiText text={difficultyExplanation} /></p>
      <div className={styles.actions}>{catalogEntries.filter(entry => entry.level).map(entry => <Link className={`${styles.button} ${difficultyStyles.label}`} data-difficulty={entry.level} key={entry.slug} href={`/plejliste/${entry.slug}`} prefetch={false}><UiText text={entry.title} /></Link>)}</div>
    </section>
    <section className={styles.band}><h2><UiText text="Po akordima" /></h2><div className={styles.actions}>
      {catalogEntries.filter(entry => ["4-akorda", "acoustic"].includes(entry.slug)).map(entry => <Link className={styles.button} key={entry.slug} href={`/plejliste/${entry.slug}`} prefetch={false}><UiText text={entry.title} /></Link>)}
    </div></section>
    <section className={styles.band}><h2><UiText text="Kategorije" /></h2><div className={styles.actions}>
      {["domace", "strane", "narodne"].map(slug => <Link key={slug} className={styles.button} href={`/plejliste/${slug}`} prefetch={false}><UiText text={catalogEntries.find(entry => entry.slug === slug)!.title} /></Link>)}
    </div></section>
    <section className={styles.band}><h2><UiText text="Izbor pesama" /></h2><div className={styles.actions}>
      <Link className={styles.button} href={chordSearchPath} prefetch={false}><UiText text="Pesme po akordima" /></Link>
      <Link className={styles.button} href="/plejliste/beginner" prefetch={false}><GuideText text={{ sr: "Lake pesme za gitaru za početnike", en: "Easy guitar songs for beginners" }} /></Link>
      <Link className={styles.button} href="/plejliste/pesme-koje-znam" prefetch={false}><UiText text="Pesme koje mogu da sviram" /></Link>
      {["domace", "strane", "narodne"].map(slug => <Link className={styles.button} key={slug} href={`/top-50/${slug}`} prefetch={false}><UiText text={{ domace: "Top 50 zabavnih", strane: "Top 50 stranih", narodne: "Top 50 narodnih" }[slug]!} /></Link>)}
    </div></section>
  </section>
}
