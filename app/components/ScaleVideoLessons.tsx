"use client"

import { useId, useState } from "react"
import { ExternalLink, Video } from "lucide-react"
import PlaylistDialog from "./PlaylistDialog"
import styles from "./ScaleExplorer.module.css"

const lessons = [
  {
    id: "alRkYkuNFWU",
    start: 122,
    chapter: "2:02",
    title: { sr: "Pet pozicija molske pentatonike", en: "Five minor pentatonic positions" },
    credit: "Marty Schwartz · GuitarJamz",
  },
  {
    id: "lOOUbkiuQ0k",
    start: 822,
    chapter: "13:42",
    title: { sr: "Kako povezati pozicije", en: "How to connect positions" },
    credit: "Marty Schwartz · Marty Music",
  },
] as const

export default function ScaleVideoLessons({ locale, onOpen }: { locale: "sr" | "en"; onOpen: () => void }) {
  const id = useId()
  const [active, setActive] = useState<typeof lessons[number] | null>(null)
  const copy = (sr: string, en: string) => locale === "en" ? en : sr

  return <section className={styles.lessons} aria-labelledby={id}>
    <h3 id={id}><Video size={20} aria-hidden="true" />{copy("Video lekcije", "Video lessons")}</h3>
    <p>{copy("Za drugu lekciju izaberi G molsku pentatoniku i „Poveži pozicije“.", "For the second lesson, select G minor pentatonic and Connect positions.")}</p>
    <div className={styles.lessonButtons}>
      {lessons.map(lesson => <button type="button" key={lesson.id} className="ui-button" aria-haspopup="dialog"
        onClick={() => { onOpen(); setActive(lesson) }}>
        <Video aria-hidden="true" />{lesson.title[locale]}
      </button>)}
    </div>
    {active && <PlaylistDialog title={active.title[locale]} close={() => setActive(null)}>
      <p className={styles.lessonCredit}>
        <span translate="no">{active.credit}</span>{" · "}{copy("Na engleskom", "In English")}{" · "}{copy("Počinje od", "Starts at")} {active.chapter}
      </p>
      <iframe className={styles.lessonPlayer}
        src={`https://www.youtube-nocookie.com/embed/${active.id}?playsinline=1&start=${active.start}`}
        title={active.title[locale]} allow="encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      <a className="ui-button" href={`https://www.youtube.com/watch?v=${active.id}&t=${active.start}s`} target="_blank" rel="noopener noreferrer">
        <ExternalLink aria-hidden="true" />{copy("Otvori na YouTube-u", "Open in YouTube")}
      </a>
    </PlaylistDialog>}
  </section>
}
