import PageSchema from "@/app/components/PageSchema"
import Link from "@/app/components/LocalizedLink"
import GuideText from "@/app/components/GuideText"
import MetronomeButton from "@/app/components/MetronomeButton"
import { publicPageMetadata } from "@/lib/seo/metadata"
import styles from "@/app/components/GuitarSchool.module.css"

export const metadata = publicPageMetadata("Škola gitare — akordi, skale i vežbe", "Od prvog akorda do prvog sola: dijagrami akorda, interaktivne skale sa zvukom, vežbe za gitaru, štimer i metronom.", "/skola-gitare")
const sections = [
  {href:"/akordi",number:"01",title:{sr:"Akordi",en:"Chords"},description:{sr:"Osnovni hvatovi, prstored i varijante akorda po osnovnom tonu.",en:"Basic shapes, suggested fingering and chord variations by root."}},
  {href:"/skale",number:"02",title:{sr:"Skale",en:"Scales"},description:{sr:"Tonovi na vratu gitare, osnovne i džez skale, slušanje i vežbanje u tempu.",en:"Notes on the neck, basic and jazz scales, listening and practice in time."}},
  {href:"/vodici",number:"03",title:{sr:"Vežbe i lekcije",en:"Exercises and lessons"},description:{sr:"Čitanje dijagrama, promene akorda, capo i pravljenje sopstvenog repertoara.",en:"Reading diagrams, chord changes, capo and building your own repertoire."}},
]
export default function GuitarSchoolPage() {
  return <div className={styles.page}>
      <PageSchema sr={{ title: "Škola gitare", path: "/skola-gitare" }} en={{ title: "Guitar school", path: "/en/guitar-school" }} article={true} />
    <header className={styles.heading}><p className={styles.eyebrow}>GITARAKORDI</p><h1><GuideText text={{sr:"Škola gitare",en:"Guitar school"}} /></h1><p><GuideText text={{sr:"Od prvog akorda do prvog sola.",en:"From your first chord to your first solo."}} /></p></header>
    <nav className={styles.cards} aria-label="Škola gitare">{sections.map(section=><Link className={styles.card} href={section.href} key={section.href} prefetch={false}><span className={styles.number}>{section.number}</span><h2><GuideText text={section.title} /></h2><p><GuideText text={section.description} /></p><span className={styles.cardLink}><GuideText text={{sr:"Otvori →",en:"Explore →"}} /></span></Link>)}</nav>
    <section className={styles.lesson} aria-labelledby="school-start"><h2 id="school-start"><GuideText text={{sr:"Kreni ovim redom",en:"Start here"}} /></h2><ol>
      <li><Link href="/vodici/kako-se-citaju-akordi-za-gitaru" prefetch={false}><GuideText text={{sr:"Nauči da pročitaš dijagram i postaviš prvi hvat.",en:"Learn to read a diagram and form your first chord."}} /></Link></li>
      <li><Link href="/vodici/vezbanje-promene-akorda" prefetch={false}><GuideText text={{sr:"Vežbaj čiste promene akorda u sporom tempu.",en:"Practise clean chord changes at a slow tempo."}} /></Link></li>
      <li><Link href="/skale" prefetch={false}><GuideText text={{sr:"Probaj molsku pentatoniku i sastavi svoju prvu kratku frazu.",en:"Try minor pentatonic and make your first short phrase."}} /></Link></li>
    </ol></section>
    <section className={styles.tools} aria-labelledby="school-tools"><div><h2 id="school-tools"><GuideText text={{sr:"Alati za vežbanje",en:"Practice tools"}} /></h2><p><GuideText text={{sr:"Naštimuj gitaru, izaberi spor tempo i dodaj brzinu tek kada tonovi zvuče čisto.",en:"Tune your guitar, choose a slow tempo and build speed only when the notes sound clean."}} /></p></div><Link className="ui-button" href="/stimer" prefetch={false}><GuideText text={{sr:"Otvori štimer",en:"Open guitar tuner"}} /></Link><div className={styles.metronome}><MetronomeButton /><GuideText text={{sr:"Metronom",en:"Metronome"}} /></div></section>
  </div>
}
