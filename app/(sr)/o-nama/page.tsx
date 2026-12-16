import PageSchema from "@/app/components/PageSchema"
import { publicPageMetadata } from "@/lib/seo/metadata"
import Link from "@/app/components/LocalizedLink"
import { ArrowRight, AudioLines, BookOpen, FileDown, Flag, Guitar, ListMusic, Maximize, Music2, Palette, type LucideIcon } from "lucide-react"
import UiText from "@/app/components/UiText"
import { aboutAccountNote, aboutAppearance, aboutContactNote, aboutIntro, aboutSections } from "@/lib/about"
import { PUBLIC_OPERATOR_NAME } from "@/lib/site-contact"
import styles from "./page.module.css"
import AboutScreenshot from "@/app/components/AboutScreenshot"

export const metadata = publicPageMetadata("O nama: akordi za gitaru i tekstovi pesama", "GitarAkordi je pesmarica sa akordima za gitaru, tekstovima pesama i dijagramima hvatova. Upoznaj plejliste, capo, PDF pesmarice, štimer i metronom.", "/o-nama")

const icons: Record<typeof aboutSections[number]["id"], LucideIcon> = {
  pesme: Music2, repertoar: ListMusic, tonalitet: Guitar, sviranje: Maximize,
  pdf: FileDown, alati: AudioLines, doprinos: Flag, biografije: BookOpen,
}

export default function AboutPage() {
  return <article className={styles.page}>
    <PageSchema sr={{ title: "O nama", path: "/o-nama" }} en={{ title: "About us", path: "/en/about" }} />
    <header className={styles.intro}>
      <h1><UiText text="O nama" /></h1>
      <p className={styles.lead}><UiText text={aboutIntro} /></p>
      <p><UiText text={aboutAccountNote} /></p>
      <Link href="/login" className="ui-button"><UiText text="Prijava i nalog" /><ArrowRight aria-hidden="true" /></Link>
    </header>

    <nav className={styles.contents} aria-labelledby="about-contents">
      <h2 id="about-contents"><UiText text={"Mogu\u0107nosti sajta"} /></h2>
      <ul>{aboutSections.map(section=><li key={section.id}><a href={"#" + section.id}><UiText text={section.title} /><ArrowRight aria-hidden="true" /></a></li>)}</ul>
    </nav>

    {aboutSections.map(section=>{
      const Icon=icons[section.id]
      return <section id={section.id} key={section.id} className={styles.section} aria-labelledby={section.id + "-title"}>
        <Icon className={styles.sectionIcon} aria-hidden="true" />
        <div>
          <h2 id={section.id + "-title"}><UiText text={section.title} /></h2>
          {section.paragraphs.map(paragraph=><p key={paragraph}><UiText text={paragraph} /></p>)}
          {section.id === "repertoar" && <AboutScreenshot kind="playlist" />}
          {section.id === "tonalitet" && <AboutScreenshot kind="capo" />}
          {section.id === "sviranje" && <AboutScreenshot kind="controls" />}
          {section.id === "biografije" && <AboutScreenshot kind="music" />}
          {section.links.length>0&&<ul className={styles.links}>{section.links.map(link=><li key={link.href}><Link href={link.href} prefetch={false}><UiText text={link.label} /><ArrowRight aria-hidden="true" /></Link></li>)}</ul>}
        </div>
      </section>
    })}

    <section className={styles.section} aria-labelledby="about-appearance">
      <Palette className={styles.sectionIcon} aria-hidden="true" />
      <div><h2 id="about-appearance"><UiText text="Izgled i jezik" /></h2><p><UiText text={aboutAppearance} /></p></div>
    </section>
    <footer className={styles.owner}>
      <h2><UiText text="Ko stoji iza sajta" /></h2>
      <p><UiText text="Sajt vodi" /> <span translate="no">{PUBLIC_OPERATOR_NAME}</span>. <UiText text="Fizicko lice, Srbija." /></p>
      <p><UiText text={aboutContactNote} /></p>
      <Link href="/kontakt" className="ui-button"><UiText text="Kontakt i podaci o sajtu" /><ArrowRight aria-hidden="true" /></Link>
    </footer>
  </article>
}
