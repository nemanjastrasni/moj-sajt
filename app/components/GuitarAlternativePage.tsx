import Link from "next/link"
import Breadcrumbs from "./Breadcrumbs"
import StructuredData from "./StructuredData"
import styles from "./GuitarGuides.module.css"
import { guitarAlternative as copy } from "@/lib/guitarAlternative"
import { guitarAlternativeRoute, localizedHref } from "@/lib/i18n/routes"
import type { Locale } from "@/lib/i18n"
import { articleData } from "@/lib/seo/structured-data"

function Destination({ path, locale, label }: { path: string; locale: Locale; label: string }) {
  const href = localizedHref(path, locale)
  const language = href.startsWith("/en/") ? "en" : "sr-Latn"
  return <Link href={href} hrefLang={language} prefetch={false}>{label}{locale === "en" && language === "sr-Latn" ? " (Serbian)" : ""}</Link>
}

export default function GuitarAlternativePage({ locale }: { locale: Locale }) {
  const english = locale === "en"
  const t = (sr: string, en: string) => english ? en : sr
  const path = guitarAlternativeRoute[locale]
  const language = english ? "en" : "sr-Latn"
  const title = copy.title[locale]
  return <article className={styles.page}>
    <Breadcrumbs label={t("Putanja stranice", "Page path")} items={[
      { name: t("Početna", "Home"), path: t("/", "/en") },
      { name: t("Vodiči za gitaru", "Guitar guides"), path: t("/vodici", "/en/guides") },
      { name: title, path },
    ]} />
    <StructuredData data={{ ...articleData(title, path, language), description: copy.answer[locale] }} />
    <h1>{title}</h1>
    <p className={styles.intro}>{copy.answer[locale]}</p>
    <section className={styles.section} aria-labelledby="alternative-catalog">
      <h2 id="alternative-catalog">{t("Gde pronaći akorde za regionalne pesme?", "Where can you find chords for regional songs?")}</h2>
      <p>{t("Ako znaš naslov ili izvođača, upiši ga u pretragu sajta. Za pregled repertoara kreni od domaćih i ex-Yu zabavnih ili narodnih pesama. Strane pesme su u zasebnoj kategoriji.", "If you know the title or artist, type it into the site search. To browse the repertoire, start with Serbian and ex-Yugoslav pop and rock or folk songs. International songs have their own category.")}</p>
      <nav className={styles.links} aria-label={t("Kategorije pesama", "Song categories")}>
        {copy.catalog.map(item => <Destination key={item.href} path={item.href} locale={locale} label={item.name[locale]} />)}
      </nav>
    </section>
    <section className={styles.section} aria-labelledby="alternative-features">
      <h2 id="alternative-features">{t("Šta možeš da koristiš na GitarAkordiju?", "What can you use on GitarAkordi?")}</h2>
      <div className={styles.example}>
        <table>
          <caption>{t("Alati i sadržaj za vežbanje i pripremu repertoara.", "Tools and resources for practice and building a repertoire.")}</caption>
          <thead><tr><th scope="col">{t("Funkcija", "Feature")}</th><th scope="col">{t("Kako se koristi", "How it works")}</th></tr></thead>
          <tbody>{copy.features.map(feature => <tr key={feature.name.en}>
            <th scope="row">{feature.name[locale]}</th>
            <td>{feature.description[locale]}{"href" in feature && <>{" "}<Destination path={feature.href} locale={locale} label={feature.link[locale]} /></>}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
    <section className={styles.section} aria-labelledby="alternative-compare">
      <h2 id="alternative-compare">{t("Kako da odlučiš koji zapis ti odgovara?", "How do you choose a chart that suits you?")}</h2>
      <p>{t("Uporedi zapise za istu izvedbu. Odsviraj deo strofe i refrena uz snimak i proveri na kojim rečima se menjaju akordi.", "Compare charts for the same performance. Play part of the verse and chorus along with the recording and check which words the chord changes fall on.")}</p>
      <ol className={styles.steps}>
        <li>{t("Pronađi isti naslov i izvođača ovde i na sajtu ", "Find the same title and artist on GitarAkordi and ")}<a href="https://www.ultimate-guitar.com/">Ultimate Guitar</a>{t(". Obrati pažnju na oznake poput „uživo“ ili „akustična verzija“ kada su navedene.", ". Look for labels such as “live” or “acoustic version” when available.")}</li>
        <li>{t("Ako sviraš uz snimak, proveri tonalitet i položaj capoa pre sviranja. Isti hvat sa capoom može da zvuči u drugom tonalitetu.", "If you are playing along with the recording, check the key and capo position first. The same shape can sound in a different key with a capo.")}</li>
        <li>{t("Izaberi zapis čiji raspored možeš da pratiš tokom sviranja. Proveri i prelaz iz strofe u refren.", "Choose a chart whose layout you can follow while playing. Check the transition from verse to chorus as well.")}</li>
      </ol>
    </section>
    {copy.practiceAnswers.map(({ id, question, answer }) => (
      <section key={id} className={styles.section} aria-labelledby={id}>
        <h2 id={id}>{question[locale]}</h2>
        <p>{answer[locale]}</p>
      </section>
    ))}
  </article>
}
