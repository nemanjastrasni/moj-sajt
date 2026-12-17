"use client"

import { useState } from "react"
import { Check, Plus, Search } from "lucide-react"
import { chordSearchPath, commonSearchChords, maxChordNameLength, maxSearchChords } from "@/lib/playlists/chord-search"
import { useI18n } from "./UiText"

export default function ChordSearchForm({ initialChords }: { initialChords: string[] }) {
  const { t } = useI18n()
  const [selected, setSelected] = useState(initialChords)
  const [draft, setDraft] = useState("")
  const custom = draft.trim()
  const full = selected.length >= maxSearchChords
  const extraChords = selected.filter(chord => !commonSearchChords.some(common => common === chord))

  function toggle(chord: string) {
    setSelected(current => current.includes(chord)
      ? current.filter(value => value !== chord)
      : current.length < maxSearchChords ? [...current, chord] : current)
  }

  function addCustom() {
    if (!custom || full) return
    if (!selected.includes(custom)) toggle(custom)
    setDraft("")
  }

  return <form action={chordSearchPath} method="get" className="my-6 grid gap-4">
    <fieldset className="min-w-0">
      <legend className="mb-2 font-medium">{t("Izaberi akorde")}</legend>
      <div className="flex flex-wrap gap-2">
        {[...commonSearchChords, ...extraChords].map(chord => {
          const pressed = selected.includes(chord)
          return <button key={chord} type="button" aria-pressed={pressed} translate="no"
            className={pressed ? "ui-button ui-button-primary" : "ui-button"} disabled={full && !pressed} onClick={() => toggle(chord)}>
            {pressed && <Check aria-hidden="true" />}{chord}
          </button>
        })}
      </div>
    </fieldset>

    {selected.map(chord => <input key={chord} type="hidden" name="akord" value={chord} />)}
    <div className="flex flex-wrap items-end gap-2">
      <label className="grid w-56 max-w-full gap-2 text-sm">
        {t("Drugi akord")}
        <input type="text" className="ui-input" name={custom && !selected.includes(custom) ? "akord" : undefined}
          value={draft} onChange={event => setDraft(event.target.value)} maxLength={maxChordNameLength}
          autoCapitalize="off" autoComplete="off" spellCheck={false} translate="no" placeholder="F#m" disabled={full} />
      </label>
      <button type="button" className="ui-button" disabled={full || !custom} onClick={addCustom}>
        <Plus aria-hidden="true" />{t("Dodaj akord")}
      </button>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      <button type="submit" className="ui-button ui-button-primary" disabled={!selected.length && !custom}>
        <Search aria-hidden="true" />{t("Pronađi pesme")}
      </button>
      {(selected.length > 0 || draft) && <a href={chordSearchPath} className="ui-button">{t("Očisti izbor")}</a>}
      <span className="text-sm text-[var(--control-muted)]" role="status">
        {full ? t("Možeš izabrati do {count} akorda.", { count: maxSearchChords }) : t("Izabrano akorda: {count}", { count: selected.length })}
      </span>
    </div>
  </form>
}
