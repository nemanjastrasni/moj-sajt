import GuideText from "./GuideText"
import styles from "./GuitarGuides.module.css"

const stringX = (index: number) => 30 + index * 24
const fretLines = "M30 74h120 M30 108h120 M30 142h120 M30 176h120"

export function GuideChordDiagram({ name, frets }: { name: string; frets: readonly number[] }) {
  const fingering = frets.map(fret => fret < 0 ? "X" : fret).join(" ")
  const stringLines = frets.map((_, index) => `M${stringX(index)} 40v136`).join(" ")

  return <figure className={styles.diagram}>
    <figcaption>{name}</figcaption>
    <svg viewBox="0 0 180 220" role="img" aria-label={`${name}: ${fingering}`}>
      <g fill="none" stroke="currentColor">
        <path d="M30 40h120" strokeWidth={5} />
        <path d={fretLines} />
        <path d={stringLines} />
      </g>
      <g fill="currentColor" textAnchor="middle">
        {frets.map((fret, index) => fret <= 0
          ? <text key={index} x={stringX(index)} y="25" fontSize="18">{fret < 0 ? "X" : "0"}</text>
          : <circle key={index} cx={stringX(index)} cy={40 + (fret - .5) * 34} r="9" />)}
        {frets.map((_, index) =>
          <text key={index} x={stringX(index)} y="202" fontSize="14">{6 - index}</text>
        )}
      </g>
    </svg>
    <code>{fingering}</code>
  </figure>
}

export default function GuitarGuideExamples({ kind }: { kind: "diagrams" | "practice" | "capo" }) {
  if (kind === "diagrams") return <div className={styles.diagrams}><GuideChordDiagram name="Em" frets={[0, 2, 2, 0, 0, 0]} /><GuideChordDiagram name="Am" frets={[-1, 0, 2, 2, 1, 0]} /></div>
  if (kind === "practice") return <div className={styles.example}>
    <p><strong><GuideText text={{ sr: "Vežba u 4/4: jedan trzaj na početku svakog takta", en: "4/4 exercise: one strum at the start of each bar" }} /></strong></p>
    <div className={styles.bars}>{["Em", "Am", "Em", "Am"].map((chord, index) => <div className={styles.bar} key={index}><strong>{chord}</strong><span>1 · 2 · 3 · 4</span></div>)}</div>
    <p><GuideText text={{ sr: "Menjaj na sledeću jedinicu. Brojevi su dobe; nisu brojevi pragova ili prstiju.", en: "Change on the next beat one. These numbers are beats, not frets or fingers." }} /></p>
  </div>
  return <div className={styles.example}><table>
    <caption><GuideText text={{ sr: "Standardno štimovanje, capo preko svih žica", en: "Standard tuning, capo across all strings" }} /></caption>
    <thead><tr><th scope="col"><GuideText text={{ sr: "Oblik hvata", en: "Chord shape" }} /></th><th scope="col"><GuideText text={{ sr: "Zvuk bez capoa", en: "Sound without capo" }} /></th><th scope="col"><GuideText text={{ sr: "Zvuk uz capo 2", en: "Sound with capo 2" }} /></th></tr></thead>
    <tbody>{[["C", "D"], ["G", "A"], ["Am", "Bm"], ["F", "G"]].map(([shape, sound]) => <tr key={shape}><th scope="row">{shape}</th><td>{shape}</td><td>{sound}</td></tr>)}</tbody>
  </table></div>
}
