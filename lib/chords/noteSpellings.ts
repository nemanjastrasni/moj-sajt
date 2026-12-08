export const flatBySharp: Readonly<Record<string, string>> = {
  "C#": "Db",
  "D#": "Eb",
  "F#": "Gb",
  "G#": "Ab",
  "A#": "Bb",
}

// The same pitch is written H in German and some regional notation.
export const alternateChordRoot: Readonly<Record<string, string>> = { ...flatBySharp, B: "H" }

export const sharpByFlat: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(flatBySharp).map(([sharp, flat]) => [flat, sharp]),
)
