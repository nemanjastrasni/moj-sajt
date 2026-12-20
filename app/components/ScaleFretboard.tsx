"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { fretboardRows, fretboardGutter, fretCellWidth } from "@/lib/scales/fretboard-layout"
import { noteLocation, type PositionNote } from "@/lib/scales/positions"
import styles from "./ScaleExplorer.module.css"

export type ScaleNoteLabels = "notes" | "degrees" | "fingers"
export type ActiveScaleSpot = Pick<PositionNote, "string" | "fret" | "finger">

type Props = {
  first: number
  last: number
  notes: readonly PositionNote[]
  root: number
  labels: ScaleNoteLabels
  canFinger: boolean
  connection: { shared: Set<string>; secondKeys: Set<string> } | null
  activeSpot: ActiveScaleSpot | null
  activeMidi: number | null
  playNote: (note: PositionNote) => void
  copy: (sr: string, en: string) => string
}

const strings = ["E", "B", "G", "D", "A", "E"]
const fretMarkers = new Set([3, 5, 7, 9, 12, 15, 17, 19, 21, 24])

export default function ScaleFretboard({
  first, last, notes, root, labels, canFinger, connection, activeSpot, activeMidi, playNote, copy,
}: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number | null>(null)
  useEffect(() => {
    const element = container.current
    if (!element) return
    const measure = () => setWidth(element.clientWidth)
    measure()
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure)
      return () => window.removeEventListener("resize", measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const rows = fretboardRows(first, last, width)
  const cells = new Map(notes.map(note => [noteLocation(note), note]))

  return <div ref={container} className={styles.fretboard} data-scale-fretboard
    role="group" aria-label={copy("Vrat gitare, tanka žica je gore", "Guitar fretboard, thin string at top")}>
    {rows.map(({ start, end, frets }) => <div key={start} className={styles.boardSection} data-scale-board>
      {rows.length > 1 && <div className={styles.boardCaption}>{copy("Pragovi", "Frets")} {start}–{end}</div>}
      <div className={styles.boardScroll} data-ready={width !== null}
        style={{ "--frets": frets.length, "--initial-width": `${fretboardGutter + frets.length * fretCellWidth}px` } as CSSProperties}>
        <div className={styles.board}>
          <div className={styles.row}>
            <span aria-hidden="true" />
            {frets.map(fret => <span className={styles.fretNumber} key={fret}>{fret}</span>)}
          </div>
          {strings.map((name, index) => {
            const string = index + 1
            return <div className={styles.row} key={string}>
              <span className={styles.stringLabel}>{name}<small>{string}</small></span>
              {frets.map(fret => {
                const location = noteLocation({ string, fret })
                const note = cells.get(location)
                const atActiveSpot = activeSpot?.string === string && activeSpot.fret === fret
                const finger = atActiveSpot ? activeSpot.finger : note?.finger
                const shared = connection?.shared.has(location)
                return <div key={fret} className={styles.cell} data-nut={fret === 0 || undefined} data-marker={fretMarkers.has(fret) || undefined}>
                  {note && <button type="button" className={styles.note} data-root={note.pitch === root}
                    data-shared={shared || undefined} data-second={connection?.secondKeys.has(location) || undefined}
                    data-playing={activeSpot ? atActiveSpot : activeMidi === note.midi}
                    aria-label={`${note.name}, ${copy("žica", "string")} ${string}, ${copy("prag", "fret")} ${fret}, ${copy("stepen", "degree")} ${note.degree}${canFinger && finger != null ? `, ${copy("prst", "finger")} ${finger}` : ""}${shared ? copy(", zajednički ton pozicija", ", shared position note") : ""}`}
                    onClick={() => playNote(note)}>
                    <span className={styles.noteDot}>{labels === "degrees" ? note.degree : labels === "fingers" && canFinger ? finger : note.name}</span>
                  </button>}
                </div>
              })}
            </div>
          })}
        </div>
      </div>
    </div>)}
  </div>
}
