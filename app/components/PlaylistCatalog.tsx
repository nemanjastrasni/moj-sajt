import StructuredData from "./StructuredData"
import { itemListData } from "@/lib/seo/structured-data"
import { routePath } from "@/lib/seo/site"
import Link from "next/link"
import { catalogEntries, catalogEntry } from "@/lib/playlists/catalog-model"
import type { catalogPage } from "@/lib/playlists/catalog-server"
import { difficultyExplanation } from "@/lib/music/difficultyModel"
import { playlistSongHref } from "@/lib/navigation/parent"
import UiText, { CategoryLabel } from "./UiText"
import SongDifficulty from "./SongDifficulty"
import styles from "./PlaylistClient.module.css"
import difficultyStyles from "./SongDifficulty.module.css"
import { playlistCatalogContent } from "@/lib/seo/playlistContent"
import { catalogBrowseHref } from "@/lib/playlists/catalog-url"
import GuideText from "./GuideText"
import PublicCatalogSongLink from "./PublicCatalogSongLink"

export default function PlaylistCatalog({ slug, listing, category }: { slug: string; listing: Awaited<ReturnType<typeof catalogPage>>; category?: string }) {
  const entry = catalogEntry(slug)!
  const copy = playlistCatalogContent(slug)
  const selectedCategory = category
  const { songs, total, pages, current } = listing
  const href = (p: number, cat?: string) => catalogBrowseHref(slug, p, cat)
  return <section className={styles.page}>
    <StructuredData data={itemListData(entry.title, songs.map(song => ({ name: song.title + " – " + song.artist.name, path: routePath("pesme", song.category, song.artist.slug, song.slug) })), (current - 1) * 50)} />
    <h1 className={entry.level ? `${styles.title} ${difficultyStyles.label}` : styles.title} data-difficulty={entry.level ?? undefined}>{copy ? <GuideText text={copy.heading} /> : <UiText text={entry.title} />}</h1>
    {copy && <p className={styles.notice}><GuideText text={copy.intro} /></p>}
    <p className={styles.notice}><UiText text={difficultyExplanation} /></p>
    <nav className={styles.actions} aria-label="Kategorije">
      <Link prefetch={false} className={styles.button} href="/plejliste">Sve plejliste</Link>
      {[undefined, "domace", "strane", "narodne"].map(cat => <Link key={cat ?? "all"} prefetch={false} className={styles.button} aria-current={cat === selectedCategory ? "page" : undefined} href={href(1, cat)}>
        {cat ? <CategoryLabel value={cat} /> : <UiText text="Sve kategorije" />}
      </Link>)}
    </nav>
    <nav className={styles.actions} aria-label="Plejliste po težini">
      {catalogEntries.filter(other => other.level).map(other => <Link key={other.slug} prefetch={false} className={styles.button} aria-current={other.slug === slug ? "page" : undefined} href={catalogBrowseHref(other.slug, 1, selectedCategory)}><UiText text={other.title} /></Link>)}
    </nav>
    {slug === "beginner" && current === 1 && !selectedCategory && (
      <p className={styles.notice}>
        <GuideText text={{
          sr: "Za prvu vežbu izaberi pesmu čije hvatove možeš odsvirati pojedinačno. Izdvoji dva akorda iz strofe i menjaj ih polako, pa ih odsviraj u pesmi.",
          en: "Choose a song whose chord shapes you can play individually. Pick two chords from a verse, practise switching slowly, then play them in the song.",
        }} />{" "}
        <Link href="/akordi#tabela-akorda" prefetch={false} className="underline underline-offset-2"><GuideText text={{ sr: "Proveri osnovne hvatove", en: "Check the basic chord shapes" }} /></Link>.
      </p>
    )}
    <p className={styles.notice}><UiText text="Pronadjeno {count} pesama." values={{ count: total }} /></p>
    {!songs.length && <p><UiText text="Nema pesama u ovom izboru." /></p>}
    {songs.map(song => <div key={song.id} className={styles.row}>
      <PublicCatalogSongLink hrefWithContext={playlistSongHref(song, href(current, selectedCategory))} translate="no">
        <span className={styles.muted}>{song.artist.name}</span>{" - "}{song.title}
      </PublicCatalogSongLink>
      <span className={styles.level}><SongDifficulty level={song.level} /></span>
    </div>)}
    {pages > 1 && <nav className={styles.pagination} aria-label="Stranice">
      {current > 1 && <Link prefetch={false} className={styles.button} href={href(current - 1, selectedCategory)}><UiText text="Prethodna" /></Link>}
      <span>{current} / {pages}</span>
      {current < pages && <Link prefetch={false} className={styles.button} href={href(current + 1, selectedCategory)}><UiText text="Sledeca" /></Link>}
    </nav>}
    {copy && <nav className={styles.actions} aria-label="Vodiči za sviranje">
      <Link href="/akordi" prefetch={false} className={styles.button}><GuideText text={{ sr: "Dijagrami akorda", en: "Chord diagrams" }} /></Link>
      <Link href="/vodici/kako-se-citaju-akordi-za-gitaru" prefetch={false} className={styles.button}><GuideText text={{ sr: "Kako se čitaju akordi", en: "How to read chords" }} /></Link>
      <Link href="/vodici/vezbanje-promene-akorda" prefetch={false} className={styles.button}><GuideText text={{ sr: "Vežbanje promene hvatova", en: "Practise chord changes" }} /></Link>
    </nav>}
  </section>
}
