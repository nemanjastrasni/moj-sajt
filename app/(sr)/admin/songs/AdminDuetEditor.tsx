"use client"

import { useState } from "react"
import { MAX_SONG_PERFORMERS } from "@/lib/adminSongs/validation"
import AdminArtistPicker, { type AdminArtistOption } from "./AdminArtistPicker"
import styles from "./AdminSongs.module.css"

export type EditableCredit = { artist: AdminArtistOption; showOnArtistPage: boolean }

export default function AdminDuetEditor({ credits, owner, isNew, onChange }: {
  credits: EditableCredit[]
  owner?: AdminArtistOption
  isNew: boolean
  onChange: (credits: EditableCredit[]) => void
}) {
  const [open, setOpen] = useState(credits.length > 0)
  const [search, setSearch] = useState("")
  const visibleCount = credits.filter(credit => credit.showOnArtistPage).length

  function start() {
    setOpen(true)
    if (owner) onChange([{ artist: owner, showOnArtistPage: true }])
  }

  function add(artist: AdminArtistOption) {
    const existing = isNew && owner && !credits.length ? [{ artist: owner, showOnArtistPage: true }] : credits
    if (existing.some(credit => credit.artist.id === artist.id)) return
    onChange([...existing, { artist, showOnArtistPage: true }])
    setSearch("")
  }

  function remove(id: string) {
    const remaining = credits.filter(credit => credit.artist.id !== id)
    if (remaining.length && !remaining.some(credit => credit.showOnArtistPage)) {
      remaining[0] = { ...remaining[0], showOnArtistPage: true }
    }
    onChange(remaining)
  }

  if (!open) return <button type="button" className={styles.button} onClick={start}>Dodaj duet</button>

  return <fieldset className={styles.duet}>
    <legend>Duet ili saradnja</legend>
    <p className={styles.duetHint}>Svi izabrani izvođači biće potpisani na pesmi. Označi profile na kojima će se pesma pojaviti.</p>
    {credits.map(credit => <div className={styles.credit} key={credit.artist.id}>
      <label>
        <input type="checkbox" checked={credit.showOnArtistPage} disabled={credit.showOnArtistPage && visibleCount === 1}
          onChange={event => onChange(credits.map(row => row.artist.id === credit.artist.id ? { ...row, showOnArtistPage: event.target.checked } : row))} />
        Prikaži kod {credit.artist.name}
      </label>
      {(!isNew || credit.artist.id !== owner?.id) && <button type="button" className={styles.button} aria-label={`Ukloni izvođača ${credit.artist.name}`}
        onClick={() => remove(credit.artist.id)}>Ukloni</button>}
    </div>)}
    {isNew && !owner ? <p className={styles.duetHint}>Prvo izaberi glavnog izvođača iz rezultata pretrage iznad.</p>
      : credits.length < MAX_SONG_PERFORMERS && <AdminArtistPicker label="Dodaj izvođača dueta" value={search} onChange={setSearch} onSelect={add}
        exclude={[...credits.map(credit => credit.artist.id), ...(isNew && owner ? [owner.id] : [])]} />}
    <button type="button" className={styles.button} onClick={() => { onChange([]); setSearch(""); setOpen(false) }}>Ukloni duet</button>
  </fieldset>
}
