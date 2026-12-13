"use client"

import { useRef, useState } from "react"
import PlaylistDialog from "@/app/components/PlaylistDialog"
import { adLocalDate } from "@/lib/partnerAds/model"
import { renewalDays, renewedAdEnd } from "@/lib/partnerAds/expiry"
import { renewAdAction } from "./actions"
import styles from "./AdminAds.module.css"

export type RenewableAd = { id: string; version: number; title: string; active: boolean; startsAt: string | null; endsAt: string | null; expired?: boolean }
export default function AdRenewDialog({ ad, close, renewed }: { ad: RenewableAd; close: () => void; renewed: (endsAt: string) => void }) {
  const [days, setDays] = useState(90), [now] = useState(() => new Date())
  const [pending, setPending] = useState(false), [error, setError] = useState("")
  const [saved, setSaved] = useState<string | null>(null)
  const running = useRef(false)
  const preview = renewedAdEnd(ad.endsAt, days, now)
  const scheduled = Boolean(ad.startsAt && new Date(ad.startsAt) > now)
  const futureEnd = Boolean(ad.endsAt && new Date(ad.endsAt) > now)
  const dismiss = () => saved ? renewed(saved) : close()
  return <PlaylistDialog title={saved ? "Reklama je obnovljena" : "Obnovi reklamu"} busy={pending} close={dismiss}>
    {saved ? <div className={styles.renewForm}><p role="status">Novi kraj: <strong><time dateTime={saved}>{adLocalDate(saved).replace("T", " ")}</time></strong> (vreme Srbije).</p><button type="button" className="ui-button" onClick={dismiss}>Zatvori</button></div> : <form className={styles.renewForm} onSubmit={async event => {
      event.preventDefault()
      if (running.current) return
      running.current = true; setPending(true); setError("")
      try {
        const result = await renewAdAction({ id: ad.id, version: ad.version, days, confirmed: true })
        if (!result.ok) setError(result.error)
        else if (result.id !== ad.id || !Number.isFinite(Date.parse(result.endsAt))) setError("Obnova nije potvrđena. Osveži stranicu i proveri rok.")
        else setSaved(result.endsAt)
      } catch { setError("Obnova nije potvrđena. Osveži stranicu i proveri rok kampanje.") }
      finally { running.current = false; setPending(false) }
    }}>
      <p><strong>{ad.title}</strong></p>
      <p>Trenutni kraj: <strong>{adLocalDate(ad.endsAt).replace("T", " ")}</strong></p>
      <label>Produži za <select className="ui-input" value={days} disabled={pending} onChange={event => setDays(Number(event.target.value))}>{renewalDays.map(value => <option key={value} value={value}>{value} dana</option>)}</select></label>
      <p>{futureEnd ? "Dani se dodaju na postojeći rok, pa ne gubiš preostalo vreme." : "Oglas je istekao. Novo trajanje računa se od trenutka potvrde."}</p>
      <p>Novi kraj{futureEnd ? "" : " (približno)"}: <strong><time dateTime={preview.toISOString()}>{adLocalDate(preview).replace("T", " ")}</time></strong></p>
      <p className="admin-muted">Vreme Srbije. {scheduled ? "Zakazani početak ostaje isti; oglas će biti aktivan od tog trenutka." : "Potvrdom se oglas aktivira."} Link, pozicije, prioritet i dosadašnja statistika ostaju sačuvani.</p>
      {error && <p role="alert">{error}</p>}
      <div className="admin-row-actions">
        <button type="button" className="ui-button" disabled={pending} onClick={close}>Otkaži</button>
        <button type="submit" className="ui-button ui-button-primary" disabled={pending}>{pending ? "Obnavljam…" : scheduled ? "Produži zakazanu reklamu" : ad.active && futureEnd ? "Produži trajanje" : "Obnovi i aktiviraj"}</button>
      </div>
    </form>}
  </PlaylistDialog>
}
