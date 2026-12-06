"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { createPortal } from "react-dom"
import dynamic from "next/dynamic"
import { Headphones,X } from "lucide-react"
import { useMusic } from "./MusicContext"
import UiText from "./UiText"
const MusicChooser=dynamic(()=>import("./MusicChooser"),{loading:()=> <p role="status"><UiText text="Ucitavam muziku..."/></p>})
const YouTubeDock=dynamic(()=>import("./MusicYouTubeDock"),{loading:()=> <div role="status"><UiText text="Ucitavam muziku..."/></div>})
import { useI18n } from "./UiText"
import styles from "./Music.module.css"
import { useMusicPictureInPicture } from "./useMusicPictureInPicture"
import type { MusicPlayback } from "@/lib/music/youtubePlayer"

export default function MusicWorkspace({children}:{children:ReactNode}){
  const music=useMusic(),open=Boolean(music.queue||music.loading||music.error),{t}=useI18n()
  const floating=useMusicPictureInPicture(Boolean(music.queue))
  const playback=useRef<MusicPlayback|null>(null)
  useEffect(()=>{if(!music.queue)playback.current=null},[music.queue])
  const control=<>
    <label className={styles.check}><input type="checkbox" checked={Boolean(floating.pipWindow)} disabled={!music.queue||!floating.supported||floating.busy} onChange={event=>{if(event.target.checked)void floating.open(t("Plutajuci plejer"));else floating.close()}} />{t("Plutajuci plejer")}</label>
    {!floating.supported&&<p className={styles.notice}>{t("Za plutajuci plejer koristi Chrome ili Edge na racunaru.")}</p>}
    {floating.error&&<p role="alert" className={styles.error}>{t("Plutajuci prozor nije otvoren. Pokusaj ponovo.")}</p>}
  </>
  const dock=<aside className={styles.dock+(floating.pipWindow?" "+styles.floatingDock:"")} aria-label={t("YouTube plejer")}>
    <div className={styles.dockHeading}><Headphones aria-hidden="true" /><span>{music.queue?.list.name||t("Moja muzika")}</span><button type="button" className={styles.icon} onClick={music.stop} title={t("Zaustavi i zatvori muziku")} aria-label={t("Zaustavi i zatvori muziku")}><X /></button></div>
    {music.loading&&<p role="status">{t("Ucitavam muziku...")}</p>}
    {music.error&&<p role="alert" className={styles.error}>{t(music.error)}</p>}
    {music.queue&&<YouTubeDock playback={playback} />}
    {!music.queue&&<button type="button" className="ui-button" onClick={music.openChooser}>{t("Izaberi muziku")}</button>}
    {music.queue&&control}
  </aside>
  return <div className={styles.workspace+(open?" "+styles.open:"")} data-music-workspace data-music-open={open}>
    {open&&(floating.pipWindow?<>
      <aside className={styles.dock} aria-label={t("Plutajuci plejer")}>
        <p role="status" className={styles.notice}>{t("Plejer je u plutajucem prozoru. Ostavi ovu karticu otvorenu.")}</p>
        {control}
      </aside>
      {createPortal(dock,floating.pipDocument!.body)}
    </>:dock)}
    <div className={styles.content}>{children}</div>
    {music.chooser&&<MusicChooser />}
  </div>
}
