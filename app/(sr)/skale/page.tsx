import PageSchema from "@/app/components/PageSchema"
import Link from "@/app/components/LocalizedLink"
import GuideText from "@/app/components/GuideText"
import ScaleExplorer from "@/app/components/ScaleExplorer"
import { publicPageMetadata } from "@/lib/seo/metadata"
import styles from "@/app/components/GuitarSchool.module.css"

export const metadata = publicPageMetadata("Skale za gitaru — interaktivni vrat i vežbe sa zvukom", "Istraži osnovne i džez skale u svih 12 tonova. Slušaj tonove, pogledaj pozicije na gitari i vežbaj uz metronom.", "/skale")
export default function ScalesPage() {
  return <div className={styles.page}>
      <PageSchema sr={{ title: "Skale za gitaru", path: "/skale" }} en={{ title: "Guitar scales", path: "/en/guitar-scales" }} article={false} />
    <nav className={styles.breadcrumb} aria-label="Putanja stranice"><Link href="/skola-gitare" prefetch={false}><GuideText text={{sr:"Škola gitare",en:"Guitar school"}} /></Link><span aria-hidden="true">/</span><GuideText text={{sr:"Skale",en:"Scales"}} /></nav>
    <header className={styles.heading}><h1><GuideText text={{sr:"Skale za gitaru",en:"Guitar scales"}} /></h1><p><GuideText text={{sr:"Pronađi tonove na vratu, čuj njihov odnos i vežbaj svojim tempom.",en:"Find notes on the neck, hear their relationships and practise at your own pace."}} /></p></header>
    <ScaleExplorer />
    <section className={styles.lesson} aria-labelledby="scale-first-practice"><h2 id="scale-first-practice"><GuideText text={{sr:"Prva vežba: ton, kratka fraza, pauza",en:"First exercise: note, short phrase, pause"}} /></h2>
      <ol><li><GuideText text={{sr:"Izaberi A i molsku pentatoniku. Otvori jednu poziciju i pronađi zelene osnovne tonove.",en:"Choose A minor pentatonic. Open one position and find the green root notes."}} /></li><li><GuideText text={{sr:"Počni na 60 BPM. Odsviraj po jedan ton na udarac; čist zvuk je važniji od brzine.",en:"Start at 60 BPM. Play one note per beat; a clean sound matters more than speed."}} /></li><li><GuideText text={{sr:"Sastavi frazu od tri tona, napravi pauzu i odgovori drugom frazom. Završi na A i poslušaj osećaj završetka.",en:"Make a three-note phrase, pause, then answer with another phrase. Finish on A and listen to its sense of resolution."}} /></li></ol>
      <p><GuideText text={{sr:"Isti skup tonova ne odgovara automatski svakoj pesmi. Slušaj akorde i mesto tona u frazi; preporuke uz pesme ovde još nisu uključene.",en:"A pitch collection does not automatically fit every song. Listen to the chords and each note's place in the phrase; song-specific recommendations are not included here yet."}} /></p>
      <Link href="/akordi" prefetch={false}><GuideText text={{sr:"Pogledaj i akorde za gitaru →",en:"Explore guitar chords too →"}} /></Link>
    </section>
  </div>
}
