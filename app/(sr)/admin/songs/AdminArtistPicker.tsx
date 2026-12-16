"use client"

import { useEffect, useId, useState } from "react"
import { submissionCategories } from "@/lib/submissions/validation"
import styles from "./AdminSongs.module.css"

export type AdminArtistOption = { id: string; name: string; category: string | null }

export default function AdminArtistPicker({ label, value, selectedId, required, onChange, onSelect, exclude = [] }: {
  label: string
  value: string
  selectedId?: string
  required?: boolean
  onChange: (value: string) => void
  onSelect: (artist: AdminArtistOption) => void
  exclude?: string[]
}) {
  const id = useId()
  const [suggestions, setSuggestions] = useState<AdminArtistOption[]>([])
  const [active, setActive] = useState(-1)
  const [error, setError] = useState("")
  const options = suggestions.filter(artist => !exclude.includes(artist.id))

  useEffect(() => {
    if (selectedId || value.trim().length < 2) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/admin/artists?search=" + encodeURIComponent(value.trim()), { signal: controller.signal })
        if (!response.ok) throw Error()
        const data: AdminArtistOption[] = await response.json()
        if (!Array.isArray(data)) throw Error()
        if (!controller.signal.aborted) setSuggestions(data)
      } catch {
        if (!controller.signal.aborted) setError("Pretraga izvođača trenutno nije dostupna.")
      }
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [value, selectedId])

  function close() { setSuggestions([]); setActive(-1) }
  function choose(artist: AdminArtistOption) { close(); setError(""); onSelect(artist) }

  return <div className={styles.artistPicker} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close() }}>
    <label htmlFor={id}>{label}</label>
    <input id={id} className={styles.input} required={required} maxLength={200} autoComplete="off" role="combobox"
      aria-expanded={options.length > 0} aria-controls={options.length ? id + "-results" : undefined} aria-autocomplete="list"
      aria-activedescendant={options[active] ? id + "-" + active : undefined}
      value={value} onChange={event => { close(); setError(""); onChange(event.target.value) }}
      onKeyDown={event => {
        if (event.key === "Escape") close()
        if (options.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
          event.preventDefault()
          const step = event.key === "ArrowDown" ? 1 : -1
          setActive(previous => previous < 0 ? (step === 1 ? 0 : options.length - 1) : (previous + step + options.length) % options.length)
        }
        if (event.key === "Enter" && options[active]) { event.preventDefault(); choose(options[active]) }
      }} />
    {options.length > 0 && <div id={id + "-results"} className={styles.suggestions} role="listbox">{options.map((artist, index) =>
      <button type="button" key={artist.id} id={id + "-" + index} role="option" aria-selected={active === index} onClick={() => choose(artist)}>
        {artist.name} · {submissionCategories.find(item => item.value === artist.category)?.label ?? "Bez kategorije"}
      </button>
    )}</div>}
    {error && <p role="status" className={styles.count}>{error}</p>}
  </div>
}
