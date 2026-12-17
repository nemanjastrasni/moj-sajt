import { parseChordSymbol } from "../chords/chordSymbols"

const naturalPitch: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

function pitch(note: string) {
  const root = naturalPitch[note[0]]
  const accidental = [...note.slice(1)].reduce((shift, char) => shift + (char === "#" ? 1 : char === "x" ? 2 : -1), 0)
  return (root + accidental + 12) % 12
}

export function chartChordKey(symbols: readonly string[], identities: Map<string, string | null> = new Map()) {
  if (!symbols.length) return null
  const keys = new Set<string>()
  for (const symbol of symbols) {
    if (!identities.has(symbol)) {
      const chord = parseChordSymbol(symbol)?.normalized
      identities.set(symbol, chord
        ? JSON.stringify([pitch(chord.rootNote), [...chord.semitones].sort((a, b) => a - b), chord.bassNote ? pitch(chord.bassNote) : null])
        : null)
    }
    const key = identities.get(symbol)
    if (!key) return null
    keys.add(key)
  }
  return [...keys].sort().join("|")
}
