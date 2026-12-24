import { notFound, permanentRedirect } from "next/navigation"
import Link from "next/link"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { routePath } from "@/lib/seo/site"
import { CHORD_ROOTS, chordRoot, decodeCatalogSegment } from "@/lib/seo/catalog"
import { alternateChordRoot, flatBySharp } from "@/lib/chords/noteSpellings"
import { chordPositions } from "@/lib/chords/chordPositions"
import { standardGuitarStrings } from "@/lib/guitarBasics"
import Breadcrumbs from "@/app/components/Breadcrumbs"
import GuideText from "@/app/components/GuideText"
import styles from "@/app/components/CatalogGuide.module.css"
import fs from "fs"
import path from "path"

// Movable shapes supplement the natural-root positions already used in song charts.
const movableShapes: Readonly<Record<string, string>> = {
  "A#": "x13331", "A#m": "x13321", "A#7": "x13131",
  "C#": "x46664", "C#m": "x46654", "C#7": "x46464",
  "D#": "x68886", "D#m": "x68876", "D#7": "x68686",
  "F#": "244322", "F#m": "244222", "F#7": "242322",
  "G#": "466544", "G#m": "466444", "G#7": "464544",
}

function formatChordName(ch: string) {
  return ch
    .replace(/^([A-G]#?)maj$/, "$1")
    .replace("-major", "")
    .replace("-minor", "m")
    .replace("-diminished", "dim")
    .replace("-augmented", "aug")
    .replace("-suspended-2nd-4th", "sus2sus4")
    .replace("-suspended-2nd", "sus2")
    .replace("-suspended-4th", "sus4")
    .replace("-suspended", "sus")
    .replace("-add-9", "add9")
    .replace("-add-11", "add11")
    .replace("-6th", "6")
    .replace("-7th", "7")
    .replace("-9th", "9")
    .replace("-11th", "11")
    .replace("-13th", "13")
    .replace("-flat-", "b")
    .replace("-sharp-", "#")
    .replace(/-over-/g, "/")
    .replace(/_([a-g]#?)/gi, "/$1")
    .replace(/-/g, "")
}

type Props = { params: Promise<{ root: string }> }

export function generateStaticParams() {
  return CHORD_ROOTS.map(root => ({ root }))
}

async function readRoot(params: Props["params"]) {
  const { root: raw } = await params
  const root = chordRoot(raw)
  if (!root) notFound()
  if (decodeCatalogSegment(raw) !== root) permanentRedirect(routePath("akordi", root))
  return root
}

function displayRoot(root: string) {
  const alternate = alternateChordRoot[root]
  return alternate ? `${root} (${alternate})` : root
}

export async function generateMetadata({ params }: Props) {
  const root = await readRoot(params)
  const titleRoot = displayRoot(root)
  const equivalent = alternateChordRoot[root] ?? root
  const namedRoot = root === "B" ? equivalent : root
  const names = `${equivalent}-dur (${root}), ${equivalent}-mol (${root}m) i ${equivalent}7`
  return publicPageMetadata(
    `${titleRoot} akordi za gitaru – ${namedRoot}-dur, ${namedRoot}-mol i ${namedRoot}7`,
    `Pogledaj pragove po žicama i dijagrame za ${names}. Pronađi više hvatova sa osnovnim tonom ${titleRoot}.`,
    routePath("akordi", root),
    { shortTitle: `${titleRoot} akordi za gitaru – dijagrami` },
  )
}

export default async function RootPage({ params }: Props) {
  const root = await readRoot(params)
  const flat = flatBySharp[root]
  const titleRoot = displayRoot(root)

  const dir = path.join(process.cwd(), "public/chords_final")
  const files = fs.readdirSync(dir)

  const chords = files.filter(file => file.endsWith("_v1.png"))
  .filter(f => {
    const name = f.toLowerCase()
    const r = root.toLowerCase()

    // 🔥 sprečava C da hvata C#
    return name.startsWith(r)
  })
  .map(f => f.replace("_v1.png", ""))
  .filter(ch => !ch.toLowerCase().startsWith(root.toLowerCase() + "#"))
  .sort((a, b) => {
    const getSuffix = (ch: string) => {
  const name = formatChordName(ch)

  // 🔥 A (major) tretiraj kao ""
  if (name === root) return ""

  return name.replace(root, "")
}

    const sa = getSuffix(a)
    const sb = getSuffix(b)
      if (sa === "") return -1
      if (sb === "") return 1

    const order = [
      "", "m", "dim", "dim7",
      "sus", "sus2", "sus4", "sus2sus4",

      "alt", "aug", "5", "6", "69",

      "7", "7b5", "aug7", "9", "9b5", "aug9", "7b9",

      "7#9", "11", "9#11", "13", "maj7", "maj7b5", "maj7#5",

      "maj7sus2", "maj9", "maj11", "maj13",

      "m6", "m7", "m7b5", "m9", "m69", "m11",
      "mmaj7", "mmaj7b5", "mmaj9", "mmaj11",

      "add9", "add11", "madd9"
    ]

    // slash NA KRAJ
    if (sa.includes("/")) return 1
    if (sb.includes("/")) return -1

    const ai = order.indexOf(sa)
    const bi = order.indexOf(sb)

    if (ai === -1 && bi === -1) return sa.localeCompare(sb)
    if (ai === -1) return 1
    if (bi === -1) return -1

    return ai - bi
  })

  const commonShapes = [
    { asset: `${root}maj`, symbol: root, label: `${root}-dur (${root})` },
    { asset: `${root}m`, symbol: `${root}m`, label: `${root}-mol (${root}m)` },
    { asset: `${root}7`, symbol: `${root}7`, label: `${root}7` },
  ].filter(({ asset }) => chords.includes(asset))

  return (
    <div className="p-6">
      <Breadcrumbs items={[{ name: "Početna", path: "/" }, { name: "Akordi za gitaru", path: "/akordi" }, { name: `${root} akordi`, path: routePath("akordi", root) }]} />
      <h1 className="text-3xl font-bold">{titleRoot} akordi za gitaru</h1>
      {root === "B" && <p className="my-2">H-dur, H-mol (Hm) i H7 ovde su označeni kao B, Bm i B7. Za polustepen niži ton pogledaj <Link href="/akordi/A%23" prefetch={false}>B♭ (A#) akorde</Link>.</p>}
      {flat && <p className="my-2">{root} i {flat} su dve oznake za isti osnovni ton na gitari. Hvatovi za {flat}, {flat}m i {flat}7 prikazani su kao {root}, {root}m i {root}7.</p>}
      {root === "A#" && <p className="my-2">Ako tražiš ton H, on je polustepen iznad B♭. Pogledaj <Link href="/akordi/B" prefetch={false}>B (H) akorde</Link>.</p>}
      <nav aria-label={`Hvatovi za ${root} akorde`} className={`${styles.links} mb-6`}>
        {commonShapes.map(({ asset, label }) => <a key={asset} href={`#hvat-${encodeURIComponent(asset)}`}>{label}</a>)}
        <Link href="/akordi#tabela-akorda" prefetch={false}>Tabela osnovnih akorda</Link>
      </nav>

      <section className={styles.guide} aria-labelledby="pragovi-hvatova">
        <h2 id="pragovi-hvatova" className={styles.chordAnchor}>
          <GuideText text={{ sr: `Pragovi za ${titleRoot} akorde`, en: `Frets for ${titleRoot} guitar chords` }} />
        </h2>
        <p id="citanje-pragova"><GuideText text={{
          sr: "Tabela pokazuje po jedan hvat za dur, mol i dominantni septakord (7). Čitaj od najdeblje do najtanje žice. Broj je prag, 0 znači prazna žica, a X znači da žicu preskačeš.",
          en: "The table gives one shape each for major, minor and dominant seventh (7). Read from the thickest string to the thinnest. A number is a fret, 0 is an open string and X means skip the string.",
        }} /></p>
        <table className={styles.fretTable} aria-describedby="citanje-pragova">
          <caption><GuideText text={{ sr: "Standardno štimovanje, od šeste do prve žice", en: "Standard tuning, from string six to string one" }} /></caption>
          <thead><tr>
            <th scope="col"><GuideText text={{ sr: "Akord", en: "Chord" }} /></th>
            {standardGuitarStrings.map((note, index) => <th key={index} scope="col"><span>{6 - index}</span><span>{note}</span></th>)}
          </tr></thead>
          <tbody>
            {commonShapes.map(({ asset, symbol }) => <tr key={asset}>
              <th scope="row"><a href={`#hvat-${encodeURIComponent(asset)}`}>{symbol}</a></th>
              {[...(chordPositions[symbol] ?? movableShapes[symbol])].map((fret, index) => <td key={index}>{fret.toUpperCase()}</td>)}
            </tr>)}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {chords.map(ch => (
          <div key={ch} id={`hvat-${ch}`} className={`${styles.chordAnchor} flex flex-col items-center gap-2 target:outline target:outline-2 target:outline-offset-4`}>
            <img
              src={`/chords_final/${encodeURIComponent(ch)}_v1.png`}
              width={100}
              height={100}
              alt={`${formatChordName(ch)} – hvat za gitaru`}
              loading="lazy"
            />
            <span className="text-xs text-gray-400">
              {formatChordName(ch)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
