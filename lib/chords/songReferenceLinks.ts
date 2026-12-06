import { basicGuitarChords } from "../guitarBasics"
import { routePath } from "../seo/site"
import { getChordAssetName } from "./chordAssets"
import { getUsedChords, parseSongSheet } from "./songSheet"

const basicShapesByAsset = new Map(basicGuitarChords.map(({ name }) => [getChordAssetName(name), name]))

export function songReferenceLinks(source: string, practiceChords?: readonly string[]) {
  if (!source) return []

  const used = getUsedChords(parseSongSheet(source))
  // Keep the public shortcut list short, even for charts with many chord variations.
  const candidates = practiceChords ? practiceChords.filter(chord => used.includes(chord)) : used.slice(0, 24)
  const links = new Map<string, string>()

  for (const chord of candidates) {
    const asset = getChordAssetName(chord)
    const root = asset?.match(/^[A-G]#?/)?.[0]
    if (!asset || !root) continue

    const basicShape = practiceChords ? undefined : basicShapesByAsset.get(asset)
    const href = basicShape ? `/akordi#hvat-${basicShape}` : `${routePath("akordi", root)}#hvat-${encodeURIComponent(asset)}`
    if (!links.has(href)) links.set(href, chord)
    if (!practiceChords && links.size === 6) break
  }

  return [...links].map(([href, chord]) => ({ chord, href }))
}
