import { publicPageMetadata } from "@/lib/seo/metadata"
import { CHORD_ROOTS } from "@/lib/seo/catalog"
import { flatBySharp } from "@/lib/chords/noteSpellings"
import UiText from "@/app/components/UiText"
import Link from "@/app/components/LocalizedLink"
import styles from "@/app/components/CatalogGuide.module.css"
import BasicGuitarChords from "@/app/components/BasicGuitarChords"
import GuideText from "@/app/components/GuideText"
import { basicGuitarChords } from "@/lib/guitarBasics"
import { guitarPracticeSectionId, guitarPracticeSongs } from "@/lib/guitarPracticeSongs"

export const metadata = publicPageMetadata("Akordi za gitaru – dijagrami i osnovni hvatovi", "Uporedi osam otvorenih gitarskih akorda u tabeli pragova i na dijagramima. Pronađi druge hvatove po osnovnom tonu i pesme sa akordima za vežbanje.", "/akordi")

const openStrings = ["E", "A", "D", "G", "B", "E"]

export default function AkordiPage() {
  const roots = CHORD_ROOTS

  return (
    <div className="p-6">
      <header className={styles.chordIntro}>
        <h1 className="text-3xl font-bold"><UiText text="Akordi za gitaru" /></h1>
        <p><GuideText text={{ sr: "Izaberi osnovni ton za više varijanti hvata. Ako tek počinješ, uporedi otvorene akorde u tabeli i isprobaj ih u pesmama za vežbanje.", en: "Choose a root note for more chord shapes. If you are starting out, compare the open chords in the table and try them in the practice songs." }} /></p>
        <nav className={styles.links}>
          <a href="#svi-akordi"><GuideText text={{ sr: "Izaberi osnovni ton", en: "Choose a root note" }} /></a>
          <a href="#tabela-akorda"><GuideText text={{ sr: "Tabela osnovnih akorda", en: "Basic chord chart" }} /></a>
          <a href={`#${guitarPracticeSectionId}`}><GuideText text={{ sr: "Pesme za vežbanje", en: "Practice songs" }} /></a>
        </nav>
      </header>
      <section aria-labelledby="svi-akordi" className={styles.guide}>
      <h2 id="svi-akordi" className={styles.chordAnchor}><GuideText text={{ sr: "Pregled akorda po osnovnom tonu", en: "Browse chords by root note" }} /></h2>
      <div className="grid grid-cols-3 gap-4 sm:grid-cols-4">
        {roots.map((r) => (
          <a
            key={r}
            href={`/akordi/${encodeURIComponent(r)}`}
            className="flex min-h-[76px] flex-col items-center justify-center rounded-xl bg-gray-900 px-2 py-3 text-center text-xl hover:bg-gray-800"
          >
            <span>{r}</span>
            {flatBySharp[r] && <span className="text-sm">{flatBySharp[r]}</span>}
          </a>
        ))}
      </div>
      </section>
      <section className={styles.guide} aria-labelledby="osnovni-akordi">
        <h2 id="osnovni-akordi" className={styles.chordAnchor}><GuideText text={{ sr: "Osnovni akordi za gitaru", en: "Basic guitar chords" }} /></h2>
        <p id="oznaka-pragova"><GuideText text={{ sr: "Brojevi pokazuju pragove u standardnom štimovanju E–A–D–G–B–E. Čitaj od najdeblje ka najtanjoj žici. X znači da žicu izostaviš, a 0 da je sviraš praznu. Klikni na naziv akorda da vidiš njegov dijagram.", en: "The numbers show frets in standard E–A–D–G–B–E tuning. Read from the thickest string to the thinnest. X means omit the string and 0 means play it open. Select a chord name to see its diagram." }} /></p>
        <table id="tabela-akorda" className={`${styles.fretTable} ${styles.chordAnchor}`} aria-describedby="oznaka-pragova">
          <caption><GuideText text={{ sr: "Tabela hvatova od šeste do prve žice", en: "Chord shapes from string six to string one" }} /></caption>
          <thead>
            <tr>
              <th scope="col"><GuideText text={{ sr: "Akord", en: "Chord" }} /></th>
              {openStrings.map((note, i) => <th key={i} scope="col"><span>{6 - i}</span><span>{note}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {basicGuitarChords.map(({ name, frets }) => <tr key={name}>
              <th scope="row"><a href={`#hvat-${name}`}>{name}</a></th>
              {frets.map((fret, i) => <td key={i}>{fret < 0 ? "X" : fret}</td>)}
            </tr>)}
          </tbody>
        </table>
        <BasicGuitarChords />
      </section>
      <section className={styles.guide} aria-labelledby={guitarPracticeSectionId}>
        <h2 id={guitarPracticeSectionId} className={styles.chordAnchor}>
          <GuideText text={{ sr: "Pesme za vežbanje akorda", en: "Songs for practising guitar chords" }} />
        </h2>
        <ul className={styles.practiceSongs}>
          {guitarPracticeSongs.map(song => (
            <li key={song.path}>
              <h3><Link href={song.path} prefetch={false}>{song.title} – {song.artist}</Link></h3>
              <p><strong>{song.chords.join(" · ")}</strong></p>
              <p><GuideText text={song.exercise} /></p>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.guide} aria-labelledby="reading-chords">
        <h2 id="reading-chords"><UiText text="Kako se čitaju oznake akorda?" /></h2>
        <p><UiText text="Slovo označava osnovni ton: C je C-dur, a dodatak m označava mol, kao u Am ili Dm. Znak # povisuje ton za polustepen. Brojevi i druge oznake, poput 7, maj7 i sus4, označavaju drugačiji sastav akorda." /></p>
        <h2><UiText text="Šta znače oznake na dijagramu?" /></h2>
        <p><GuideText text={{ sr: "Na dijagramu je najdeblja žica levo. Tačke pokazuju gde pritiskaš žicu. Ako je označen početni prag, od njega čitaš mrežu. Isti oblik pomeren uz vrat gitare može dati drugi akord.", en: "On the diagram, the thickest string is on the left. Dots show where to fret a string. If the diagram labels a starting fret, read the grid from that fret. Moving the same shape along the neck can produce a different chord." }} /></p>
        <h2><UiText text="Akordi za početnike" /></h2>
        <p><UiText text="Za prve vežbe možeš krenuti od otvorenih hvatova Em, Am, C, G i D. Vežbaj polako prelazak između dva hvata i proveri da li se potrebne žice jasno čuju, pa tek onda povećaj tempo." /></p>
        <nav className={styles.links} aria-labelledby="reading-chords">
          <Link href="/stimer" prefetch={false}><GuideText text={{ sr: "Online štimer za gitaru", en: "Online guitar tuner" }} /></Link>
          <Link href="/vodici/kako-se-citaju-akordi-za-gitaru" prefetch={false}><UiText text="Vodič za čitanje akorda i dijagrama" /></Link>
          <Link href="/plejliste/acoustic" prefetch={false}><UiText text="Pesme sa osnovnim otvorenim akordima" /></Link>
          <Link href="/plejliste/beginner" prefetch={false}><UiText text="Pesme za početnike" /></Link>
          <Link href="/pesme" prefetch={false}><UiText text="Pronađi pesme sa akordima" /></Link>
        </nav>
      </section>
    </div>
  )
}
