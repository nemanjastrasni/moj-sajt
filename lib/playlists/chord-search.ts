export const chordSearchSlug = "po-akordima"
export const chordSearchPath = "/plejliste/" + chordSearchSlug
export const maxSearchChords = 12
export const maxChordNameLength = 32

export const commonSearchChords = ["C", "D", "E", "F", "G", "A", "Am", "Bm", "Dm", "Em", "E7", "G7"] as const

export function readChordSelection(value: string | readonly string[] | undefined) {
  const values = typeof value === "string" ? [value] : value ?? []
  if (values.length > maxSearchChords) return null
  const chords = values.map(value => value.trim())
  if (chords.some(chord => chord.length > maxChordNameLength || !/^[A-Ha-h][A-Za-z0-9#♯♭°øΔ+(),./-]*$/.test(chord))) return null
  return [...new Set(chords)]
}

export function chordSearchHref(chords: readonly string[], page = 1) {
  const query = new URLSearchParams()
  for (const chord of chords) query.append("akord", chord)
  if (page > 1) query.set("page", String(page))
  return query.size ? chordSearchPath + "?" + query : chordSearchPath
}

export function chordSearchUrlQuery(query: URLSearchParams) {
  if ([...query.keys()].some(key => key !== "akord" && key !== "page") || query.getAll("page").length > 1) return null
  const chords = readChordSelection(query.getAll("akord"))
  const page = query.get("page")
  if (!chords || (page !== null && !/^[1-9]\d{0,5}$/.test(page))) return null
  return chordSearchHref(chords, page ? Number(page) : 1)
}
