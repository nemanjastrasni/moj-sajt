"use client"

import { useId, useMemo, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Plus, Trash2, Save, Eye, EyeOff, ArrowLeft } from "lucide-react"
import SongSheet from "@/app/components/SongSheet"
import { parseSongSheet } from "@/lib/chords/songSheet"
import { submissionCategories } from "@/lib/submissions/validation"
import { MAX_BATCH, validateSongBatch, validateSongEdit } from "@/lib/adminSongs/validation"
import { adminSongRequest } from "@/lib/adminSongs/client"
import styles from "./AdminSongs.module.css"
import TabComposerButton from "@/app/components/TabComposerButton"
import AdminArtistPicker, { type AdminArtistOption } from "./AdminArtistPicker"
import AdminDuetEditor, { type EditableCredit } from "./AdminDuetEditor"

export type EditableAdminSong = { id: string; title: string; lyrics: string; chords: string | null; category: string; artist: AdminArtistOption; performers: EditableCredit[] }
type Draft = { key: number; title: string; lyrics: string; chords: string; preview: boolean; credits?: EditableCredit[]; creditsEdited?: boolean }
const emptySong = (key: number): Draft => ({ key, title: "", lyrics: "", chords: "", preview: false })

function SongPreview({ lyrics }: { lyrics: string }) {
  const lines = useMemo(() => parseSongSheet(lyrics), [lyrics])
  return <div className={styles.preview}><SongSheet lines={lines} transpose={0} textSize={16} chordSize={16} /></div>
}

export default function AdminSongForm({ initial, returnToSong = false, backHref = "/admin/songs" }: { initial?: EditableAdminSong; returnToSong?: boolean; backHref?: string }) {
  const router = useRouter()
  const lyricsId = useId()
  const nextKey = useRef(1)
  const [artistName, setArtistName] = useState(initial?.artist.name ?? "")
  const [artistId, setArtistId] = useState<string | undefined>(initial?.artist.id)
  const [category, setCategory] = useState(initial?.category ?? "narodne")
  const [songs, setSongs] = useState<Draft[]>(initial ? [{ key: 0, title: initial.title, lyrics: initial.lyrics, chords: initial.chords ?? "", preview: false, credits: initial.performers }] : [emptySong(0)])
  const [artistBio, setArtistBio] = useState("")
  const [artistDiscography, setArtistDiscography] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  function choose(artist: AdminArtistOption) {
    setArtistName(artist.name); setArtistId(artist.id)
    if (artist.category) setCategory(artist.category)
  }
  function update(key: number, patch: Partial<Draft>) { setSongs(current => current.map(song => song.key === key ? { ...song, ...patch } : song)) }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setError("")
    const common = { artistName, artistId, category }
    const drafts = songs.map(({ title, lyrics, chords, credits, creditsEdited }) => ({
      title, lyrics, chords,
      performers: creditsEdited ? credits?.map(({ artist, showOnArtistPage }) => ({ artistId: artist.id, showOnArtistPage })) : undefined,
    }))
    let body: unknown
    try { body = initial ? validateSongEdit({ ...common, ...drafts[0] }) : validateSongBatch({ ...common, songs: drafts, artistBio, artistDiscography }) }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Proveri podatke."); return }
    setBusy(true)
    try {
      const result = await adminSongRequest(initial ? "/api/admin/songs/" + encodeURIComponent(initial.id) : "/api/admin/songs", initial ? "PATCH" : "POST", body)
      if (returnToSong && result.href) { router.push(result.href); router.refresh(); return }
      setSaved(true); router.refresh()
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Cuvanje nije uspelo.") }
    finally { setBusy(false) }
  }

  if (saved) return <div className={styles.page}>
    <p role="status" className={styles.success}>{initial ? "Izmene su sacuvane." : `Sacuvano pesama: ${songs.length}.`}</p>
    <Link href="/admin/songs" className={styles.button}><ArrowLeft />Spisak pesama</Link>
  </div>

  return <div className={styles.page}>
    <div className={styles.heading}><h2>{initial ? "Uredi pesmu" : "Nova pesma"}</h2><Link href={backHref} className={styles.button}><ArrowLeft />{returnToSong ? "Nazad na pesmu" : "Spisak pesama"}</Link></div>
    <form onSubmit={submit} className={styles.form}>
      <fieldset disabled={busy}>
        <div className={styles.grid}>
          <AdminArtistPicker label="Glavni izvođač / grupa" value={artistName} selectedId={artistId} required
            onChange={name => { setArtistName(name); setArtistId(undefined) }} onSelect={choose} />
          <label>Kategorija<select className={styles.input} value={category} onChange={event => setCategory(event.target.value)}>{submissionCategories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        </div>
        {artistId ? <p className={styles.count}><Link href={`/admin/artists/${artistId}/edit`} className="underline">Uredi podatke izvodjaca</Link></p> : !initial && <details className={styles.details}>
          <summary>Podaci novog izvodjaca (opciono)</summary>
          <label>Biografija<textarea rows={4} maxLength={30000} className={styles.input} value={artistBio} onChange={event => setArtistBio(event.target.value)} /></label>
          <label>Diskografija<textarea rows={4} maxLength={100000} placeholder="1974 - Naziv albuma" className={`${styles.input} ${styles.lyrics}`} value={artistDiscography} onChange={event => setArtistDiscography(event.target.value)} /></label>
        </details>}
        {songs.map((song, index) => <section className={styles.song} key={song.key}>
          <div className={styles.heading}><h3>Pesma {index + 1}</h3>{!initial && songs.length > 1 && <button type="button" className={`${styles.icon} ${styles.danger}`} title={`Ukloni unos ${index + 1}`} aria-label={`Ukloni unos ${index + 1}`} onClick={() => setSongs(current => current.filter(item => item.key !== song.key))}><Trash2 /></button>}</div>
          <label>Naziv pesme<input className={styles.input} required maxLength={200} value={song.title} onChange={event => update(song.key, { title: event.target.value })} /></label>
          <div className={styles.duetContainer}>
            <AdminDuetEditor credits={song.credits ?? []} isNew={!initial}
              owner={artistId ? { id: artistId, name: artistName, category } : undefined}
              onChange={credits => update(song.key, { credits, creditsEdited: true })} />
          </div>
          <label>Tekst sa akordima / tabulatura<textarea id={`admin-lyrics${lyricsId}-${song.key}`} required className={`${styles.input} ${styles.lyrics}`} value={song.lyrics} onChange={event => update(song.key, { lyrics: event.target.value })} rows={18} maxLength={100000} wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off" /></label>
          {initial?.chords && <details className={styles.details}><summary>Zasebno polje akorda</summary><textarea className={`${styles.input} ${styles.lyrics}`} aria-label="Zasebno polje akorda" value={song.chords} onChange={event => update(song.key, { chords: event.target.value })} rows={4} maxLength={100000} wrap="off" /></details>}
          <div className={styles.actions}><span className={styles.count}>{song.lyrics.length.toLocaleString("sr-Latn")} / 100.000 znakova</span><TabComposerButton textareaId={`admin-lyrics${lyricsId}-${song.key}`} value={song.lyrics} onChange={lyrics => update(song.key, { lyrics })} maxLength={100000} disabled={busy} /><button type="button" className={styles.button} aria-expanded={song.preview} aria-controls={`song-preview-${song.key}`} onClick={() => update(song.key, { preview: !song.preview })}>{song.preview ? <EyeOff /> : <Eye />}{song.preview ? "Sakrij pregled" : "Pregled rasporeda"}</button></div>
          {song.preview && <div id={`song-preview-${song.key}`}><SongPreview lyrics={song.lyrics} /></div>}
        </section>)}
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>{!initial && <button className={styles.button} type="button" disabled={songs.length >= MAX_BATCH} onClick={() => setSongs(current => [...current, emptySong(nextKey.current++)])}><Plus />Dodaj pesmu</button>}
          <button type="submit" disabled={busy} className={`${styles.button} ${styles.primary}`}><Save />{busy ? "Cuvam..." : initial ? "Sacuvaj izmene" : "Sacuvaj pesme"}</button>
        </div>
      </fieldset>
    </form>
  </div>
}
