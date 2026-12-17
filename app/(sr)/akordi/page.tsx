import PageSchema from "@/app/components/PageSchema"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { CHORD_ROOTS } from "@/lib/seo/catalog"
import { alternateChordRoot } from "@/lib/chords/noteSpellings"
import UiText from "@/app/components/UiText"
import Link from "@/app/components/LocalizedLink"
import styles from "@/app/components/CatalogGuide.module.css"
import BasicGuitarChords from "@/app/components/BasicGuitarChords"
import GuideText from "@/app/components/GuideText"
import { basicGuitarChords, standardGuitarStrings } from "@/lib/guitarBasics"
import { guitarPracticeSectionId, guitarPracticeSongs } from "@/lib/guitarPracticeSongs"
import PublicPartnerAds from "@/app/components/PublicPartnerAds"

export const metadata = publicPageMetadata("Akordi za gitaru – dijagrami i osnovni hvatovi", "Pogledaj dijagrame, pragove i prstored za osam osnovnih akorda za gitaru. Pronađi hvatove po osnovnom tonu i isprobaj ih u pesmama za vežbanje.", "/akordi")

export default function AkordiPage() {
  const roots = CHORD_ROOTS

  return (
    <div className="p-6">
      <PageSchema sr={{ title: "Akordi za gitaru", path: "/akordi" }} en={{ title: "Guitar chords", path: "/en/guitar-chords" }} article={true} />
      <header className={styles.chordIntro}>
        <h1 className="text-3xl font-bold"><UiText text="Akordi za gitaru" /></h1>
        <p><GuideText text={{ sr: "Izaberi osnovni ton za više varijanti hvata. Ako tek počinješ, uporedi otvorene akorde u tabeli i isprobaj ih u pesmama za vežbanje.", en: "Choose a root note for more chord shapes. If you are starting out, compare the open chords in the table and try them in the practice songs." }} /></p>
        <nav className={styles.links}>
          <Link href="/skola-gitare" prefetch={false}><GuideText text={{sr:"Škola gitare",en:"Guitar school"}} /></Link>
          <Link href="/skale" prefetch={false}><GuideText text={{sr:"Skale sa zvukom",en:"Scales with audio"}} /></Link>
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
            {alternateChordRoot[r] && <span className="text-sm">{alternateChordRoot[r]}</span>}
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
              {standardGuitarStrings.map((note, i) => <th key={i} scope="col"><span>{6 - i}</span><span>{note}</span></th>)}
            </tr>
          </thead>
          <tbody>
            {basicGuitarChords.map(({ name, frets }) => <tr key={name}>
              <th scope="row"><a href={`#hvat-${name}`}>{name}</a></th>
              {frets.map((fret, i) => <td key={i}>{fret < 0 ? "X" : fret}</td>)}
            </tr>)}
          </tbody>
        </table>
        <p id="prstored"><GuideText text={{
          sr: "Ispod svakog dijagrama je jedan predlog prstoreda, od šeste do prve žice. Brojevi 1–4 označavaju kažiprst, srednji, domali i mali prst. Crtica znači da žicu ne pritiskaš.",
          en: "Below each diagram is one suggested fingering, from the sixth string to the first. Numbers 1–4 mean index, middle, ring and little finger. A dash means you do not fret that string.",
        }} /></p>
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
        <h2 id="oznake-h-b" className={styles.chordAnchor}><GuideText text={{ sr: "Šta znače H, B i B♭?", en: "What do H, B and B♭ mean?" }} /></h2>
        <p><GuideText text={{
          sr: "U oznakama na ovom sajtu B odgovara tonu H iz nemačkog sistema. Zato su H-dur i B-dur isti hvat, a Hm je Bm. Ako tvoja pesmarica uz H koristi i slovo B, to B označava polustepen niži ton, koji ovde pišemo Bb ili A#.",
          en: "This site uses B for the note called H in German notation. H major and B major use the same shape, and Hm is Bm. If your songbook uses both H and B, its B is one semitone lower and is written Bb or A# here.",
        }} /></p>
        <div className={styles.links}>
          <Link href="/akordi/B" prefetch={false}><GuideText text={{ sr: "H-dur, H-mol i H7", en: "B major, B minor and B7 (H)" }} /></Link>
          <Link href="/akordi/A%23" prefetch={false}><GuideText text={{ sr: "B♭-dur, B♭-mol i B♭7", en: "B♭ major, B♭ minor and B♭7" }} /></Link>
        </div>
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
      <PublicPartnerAds position="CHORD_CATALOG" />
    </div>
  )
}
