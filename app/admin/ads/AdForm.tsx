"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { adCooperations, adFormats, adPositions, positionKeys, type AdCooperation, type AdFormat, type AdPlacement, type PublicAd } from "@/lib/partnerAds/model"
import { saveAdAction } from "./actions"
import styles from "./AdminAds.module.css"

export type AdDraft = {
  id: string; version: number; advertiser: string; title: string; description: string; buttonText: string
  destinationUrl: string; cooperation: AdCooperation; format: AdFormat; imageAlt: string; image: PublicAd["image"]
  startsAt: string; endsAt: string; active: boolean; notes: string; placements: AdPlacement[]
}

export default function AdForm({ ad, imageUpload }: { ad: AdDraft | null; imageUpload: boolean }) {
  const router = useRouter()
  const formElement = useRef<HTMLFormElement>(null)
  const [format, setFormat] = useState<AdFormat>(ad?.format ?? "TEXT")
  const [placements, setPlacements] = useState(() => new Set((ad?.placements ?? []).map(place => place.position)))
  const [preview, setPreview] = useState<{ advertiser: string; title: string; description: string; button: string } | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [filePreview, setFilePreview] = useState("")
  const [uploaded, setUploaded] = useState<{ receipt: string; file: File } | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    if (filePreview) return () => URL.revokeObjectURL(filePreview)
  }, [filePreview])

  function updateFormat(next: AdFormat) {
    setFormat(next)
    setFile(null)
    setUploaded(null)
    setRemoveImage(false)
    setFilePreview("")
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const fields = new FormData(event.currentTarget)
    setError("")
    setNotice("")
    setPending(true)
    try {
      let receipt = uploaded?.file === file ? uploaded.receipt : ""
      if (file && !receipt) {
        if (file.size > 2 * 1024 * 1024) throw new Error("Slika mora biti manja od 2 MiB.")
        const upload = await fetch("/api/admin/ads/images?format=" + format, {
          method: "POST", body: file, signal: AbortSignal.timeout(35_000),
        })
        const result = await upload.json().catch(() => null)
        if (!upload.ok || typeof result?.receipt !== "string") throw new Error(result?.error ?? "Slika nije otpremljena.")
        receipt = result.receipt
        setUploaded({ receipt, file })
      }
      const result = await saveAdAction({
        id: ad?.id, version: ad?.version, format, cooperation: fields.get("cooperation"),
        advertiser: fields.get("advertiser"), title: fields.get("title"), description: fields.get("description"),
        buttonText: fields.get("buttonText"), destinationUrl: fields.get("destinationUrl"),
        imageAlt: fields.get("imageAlt") ?? "", notes: fields.get("notes"),
        startsAt: fields.get("startsAt"), endsAt: fields.get("endsAt"), active: fields.has("active"),
        placements: positionKeys.filter(position => placements.has(position)).map(position => ({
          position, priority: Number(fields.get(position + "-priority")), sortOrder: Number(fields.get(position + "-order")),
        })),
        mediaReceipt: receipt, removeMedia: removeImage && !file,
      })
      if (!result.ok) {
        setError(result.error)
        if (receipt) setUploaded(null)
        return
      }
      setNotice("Kampanja je sačuvana.")
      if (ad) router.refresh()
      else router.replace("/admin/ads?edit=" + encodeURIComponent(result.id) + "#ad-editor", { scroll: false })
    } catch (error) {
      setError(error instanceof Error ? error.message : "Čuvanje nije uspelo.")
    } finally { setPending(false) }
  }

  const retainedImage = !removeImage && ad?.format === format ? ad.image?.small.url : null
  const imageUrl = format === "TEXT" ? null : file ? filePreview : retainedImage
  return <form ref={formElement} id="ad-editor" onSubmit={save} className={`admin-form ${styles.form}`}>
    <h2>{ad ? "Uredi kampanju" : "Nova kampanja"}</h2>
    <fieldset disabled={pending} className={styles.fields}>
      <div className={styles.twoColumns}>
        <label>Oglašivač <input name="advertiser" className="ui-input" maxLength={100} required defaultValue={ad?.advertiser} /></label>
        <label>Naslov reklame <input name="title" className="ui-input" maxLength={120} required defaultValue={ad?.title} /></label>
      </div>
      <label>Kratak opis <textarea name="description" className="ui-input" rows={2} maxLength={280} defaultValue={ad?.description} /></label>
      <div className={styles.twoColumns}>
        <label>Adresa sajta oglašivača <input name="destinationUrl" type="url" className="ui-input" placeholder="https://" maxLength={1000} required defaultValue={ad?.destinationUrl} /></label>
        <label>Tekst dugmeta <input name="buttonText" className="ui-input" maxLength={50} required defaultValue={ad?.buttonText ?? "Pogledaj ponudu"} /></label>
      </div>
      <div className={styles.twoColumns}>
        <label>Tip saradnje <select name="cooperation" className="ui-input" defaultValue={ad?.cooperation ?? "FREE_PROMOTION"}>
          {Object.entries(adCooperations).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Tip reklame <select name="format" className="ui-input" value={format} onChange={event => updateFormat(event.target.value as AdFormat)}>
          {Object.entries(adFormats).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
      </div>
      {format !== "TEXT" && <div className={styles.fields}>
        {imageUpload ? <label>{format === "LOGO" ? "Logo partnera" : "Slika banera"}
          <input key={format} type="file" accept="image/jpeg,image/png,image/webp" className="ui-input"
            onChange={event => {
              const selected = event.target.files?.[0] ?? null
              setFile(selected)
              setFilePreview(selected ? URL.createObjectURL(selected) : "")
              setUploaded(null)
            }} />
          <span className="admin-muted">JPEG, PNG ili WebP, do 2 MiB. Sajt priprema dve WebP veličine.</span>
        </label> : <p className="admin-muted">Otpremanje slika biće dostupno kada se podesi skladište.</p>}
        {retainedImage && !file && <button type="button" className="ui-button justify-self-start" onClick={() => setRemoveImage(true)}>Ukloni postojeću sliku</button>}
        {removeImage && <button type="button" className="ui-button justify-self-start" onClick={() => setRemoveImage(false)}>Zadrži postojeću sliku</button>}
        <label>Alternativni opis slike <input name="imageAlt" className="ui-input" maxLength={150} placeholder="Opiši poruku slike ako nije u tekstu reklame" defaultValue={ad?.imageAlt} /></label>
      </div>}
      <fieldset className={styles.positions}>
        <legend>Pozicije</legend>
        <p className="admin-muted">Veći prioritet ide prvi. Ako je prioritet isti, prvi ide manji redosled.</p>
        {positionKeys.map(position => {
          const existing = ad?.placements.find(place => place.position === position)
          const checked = placements.has(position)
          return <div key={position} className={styles.position}>
            <label className={styles.check}><input type="checkbox" checked={checked} onChange={event => {
              const next = new Set(placements)
              if (event.target.checked) next.add(position)
              else next.delete(position)
              setPlacements(next)
            }} />{adPositions[position].label}</label>
            <label>Prioritet <input aria-label={`Prioritet · ${adPositions[position].label}`} className="ui-input" type="number" min={0} max={9999} name={position + "-priority"} defaultValue={existing?.priority ?? 0} disabled={!checked} /></label>
            <label>Redosled <input aria-label={`Redosled · ${adPositions[position].label}`} className="ui-input" type="number" min={0} max={9999} name={position + "-order"} defaultValue={existing?.sortOrder ?? 0} disabled={!checked} /></label>
          </div>
        })}
      </fieldset>
      <div className={styles.twoColumns}>
        <label>Početak <input name="startsAt" type="datetime-local" className="ui-input" defaultValue={ad?.startsAt} /></label>
        <label>Kraj <input name="endsAt" type="datetime-local" className="ui-input" defaultValue={ad?.endsAt} /></label>
      </div>
      <p className="admin-muted">Vreme Srbije. Prazan početak omogućava prikaz odmah po aktiviranju. Prazan kraj znači da nema zakazanog isteka.</p>
      <label className={styles.check}><input name="active" type="checkbox" defaultChecked={ad?.active ?? false} /> Aktivna</label>
      <label>Interne napomene <textarea name="notes" className="ui-input" rows={3} maxLength={2000} defaultValue={ad?.notes} /></label>
      <div className="admin-row-actions">
        <button type="submit" className="ui-button ui-button-primary">{pending ? "Čuvam…" : "Sačuvaj reklamu"}</button>
        <button type="button" className="ui-button" onClick={() => {
          if (!formElement.current) return
          const data = new FormData(formElement.current)
          setPreview({
            advertiser: String(data.get("advertiser")), title: String(data.get("title")),
            description: String(data.get("description")), button: String(data.get("buttonText")),
          })
        }}>Pregled izgleda</button>
        <Link href="/admin/ads" prefetch={false} className="ui-button">Zatvori izmenu</Link>
      </div>
    </fieldset>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {preview && <div className={styles.preview} aria-label="Pregled reklame">
      <p className="admin-muted">Promotivni sadržaj</p>
      {/* Uploaded samples and local file previews are already sized by CSS. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {imageUrl && <img src={imageUrl} alt="" referrerPolicy="no-referrer" />}
      <p className="admin-muted">{preview.advertiser}</p>
      <p><strong>{preview.title}</strong></p>
      <p>{preview.description}</p>
      <span className="ui-button">{preview.button}</span>
    </div>}
  </form>
}
