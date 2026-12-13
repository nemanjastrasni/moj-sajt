import { guitarTuning, pitchClass, scaleById, scaleNotes } from "./model"

export type PositionNote = { pitch: number; degree: string; name: string; string: number; fret: number; midi: number; finger: number | null }
export const pentatonicPositionCount = 5
// Offsets from the root on string 6; each pair is [fret offset, finger].
// These are original, movable practice fingerings. Pattern 3 shifts the hand.
const boxes: readonly (readonly (readonly (readonly [number, number])[])[])[] = [
  [[[0,1],[3,4]],[[0,1],[2,3]],[[0,1],[2,3]],[[0,1],[2,3]],[[0,1],[3,4]],[[0,1],[3,4]]],
  [[[3,2],[5,4]],[[2,1],[5,4]],[[2,1],[5,4]],[[2,1],[4,3]],[[3,2],[5,4]],[[3,2],[5,4]]],
  [[[5,1],[7,3]],[[5,1],[7,3]],[[5,1],[7,3]],[[4,1],[7,4]],[[5,1],[8,4]],[[5,1],[7,3]]],
  [[[7,1],[10,4]],[[7,1],[10,4]],[[7,1],[9,3]],[[7,1],[9,3]],[[8,2],[10,4]],[[7,1],[10,4]]],
  [[[10,2],[12,4]],[[10,2],[12,4]],[[9,1],[12,4]],[[9,1],[12,4]],[[10,2],[12,4]],[[10,2],[12,4]]],
]
export const noteLocation = (note: Pick<PositionNote, "string" | "fret">) => note.string + ":" + note.fret
export function pentatonicPosition(root: number, index = 0) {
  if (!Number.isInteger(index) || index < 0 || index >= boxes.length) throw Error("Invalid pentatonic position")
  // A closed shape on frets 1–24 in every key, including E and F.
  const base = pitchClass(root - 4) || 12
  const notes = scaleNotes(root, scaleById("minor-pentatonic"))
  const positions: PositionNote[] = boxes[index].flatMap((row, string) => row.map(([offset, finger]) => {
    const fret = base + offset, midi = guitarTuning[string] + fret
    const note = notes.find(note => note.pitch === pitchClass(midi))!
    return { ...note, string: 6 - string, fret, midi, finger }
  }))
  return { first: Math.min(...positions.map(n=>n.fret)), last: Math.max(...positions.map(n=>n.fret)), positions, fingering: true, box: index + 1 }
}
export function positionSequence<T extends { midi: number }>(positions: readonly T[], direction: "up" | "down" | "both", loop = false): T[] {
  const up = [...positions]
  if (direction === "down") return up.reverse()
  if (direction === "up") return up
  const both = [...up, ...up.slice(0, -1).reverse()]
  return loop ? both.slice(0, -1) : both
}
export function connectedPositions(root: number, index = 0) {
  const first = pentatonicPosition(root, index), second = pentatonicPosition(root, (index + 1) % boxes.length)
  // Pattern 5 connects to the next octave of pattern 1, never backwards.
  if (index === 4) second.positions = second.positions.map(n=>({...n, fret:n.fret+12, midi:n.midi+12}))
  const shift = Math.max(...first.positions.map(n=>n.fret),...second.positions.map(n=>n.fret)) > 24 ? -12 : 0
  for (const box of [first,second]) {
    box.positions = box.positions.map(n=>({...n,fret:n.fret+shift,midi:n.midi+shift}))
    box.first = Math.min(...box.positions.map(n=>n.fret)); box.last = Math.max(...box.positions.map(n=>n.fret))
  }
  const firstKeys = new Set(first.positions.map(noteLocation)), secondKeys = new Set(second.positions.map(noteLocation))
  const shared = new Set([...firstKeys].filter(key=>secondKeys.has(key)))
  const positions = [...new Map([...first.positions,...second.positions].map(note=>[noteLocation(note),note])).values()]
  return { first:Math.min(first.first,second.first), last:Math.max(first.last,second.last), positions, boxes:[first,second], shared, secondKeys }
}
export function connectionSequence(connection: ReturnType<typeof connectedPositions>) {
  const [first,second] = connection.boxes
  return [...first.positions.map(note=>({...note,box:first.box})), ...[...second.positions].reverse().map(note=>({...note,box:second.box}))]
}
