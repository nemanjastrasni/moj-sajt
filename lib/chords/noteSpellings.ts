export const flatBySharp: Readonly<Record<string, string>> = {
  "C#": "Db",
  "D#": "Eb",
  "F#": "Gb",
  "G#": "Ab",
  "A#": "Bb",
}

export const sharpByFlat: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(flatBySharp).map(([sharp, flat]) => [flat, sharp]),
)
