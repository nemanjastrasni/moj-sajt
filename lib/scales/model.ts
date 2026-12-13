export type ScaleText = { sr: string; en: string }
type Scale = { id: string; name: ScaleText; group: "basic" | "blues" | "jazz" | "extra"; intervals: readonly number[]; degrees: readonly string[]; tip: ScaleText }
const text = (sr: string, en: string): ScaleText => ({ sr, en })
export const scales: readonly Scale[] = [
  { id: "minor-pentatonic", name: text("Molska pentatonika", "Minor pentatonic"), group: "basic", intervals: [0,3,5,7,10], degrees: ["1","♭3","4","5","♭7"], tip: text("Pet tonova. Počni sporim sviranjem i završavaj kratke fraze na osnovnom tonu.", "Five notes. Start slowly and finish short phrases on the root.") },
  { id: "major", name: text("Durska skala", "Major scale"), group: "basic", intervals: [0,2,4,5,7,9,11], degrees: ["1","2","3","4","5","6","7"], tip: text("Uporedi zvuk svakog stepena sa osnovnim tonom. Sedmi stepen je pola tona ispod sledećeg osnovnog tona.", "Compare each degree with the root. The seventh is a semitone below the next root.") },
  { id: "natural-minor", name: text("Prirodna molska", "Natural minor"), group: "basic", intervals: [0,2,3,5,7,8,10], degrees: ["1","2","♭3","4","5","♭6","♭7"], tip: text("Uporedi je sa molskom pentatonikom: dodati su drugi i sniženi šesti stepen.", "Compare it with minor pentatonic: the second and flat sixth have been added.") },
  { id: "major-pentatonic", name: text("Durska pentatonika", "Major pentatonic"), group: "basic", intervals: [0,2,4,7,9], degrees: ["1","2","3","5","6"], tip: text("Pet tonova bez četvrtog i sedmog stepena durske skale. Vežbaj kratke odgovore na jednu frazu.", "Five notes without the fourth and seventh of the major scale. Practise short answering phrases.") },
  { id: "minor-blues", name: text("Molska bluz skala", "Minor blues"), group: "blues", intervals: [0,3,5,6,7,10], degrees: ["1","♭3","4","♭5","5","♭7"], tip: text("Snižena kvinta je dodatni prolazni ton. Isprobaj kretanje 4–♭5–5, pa povratak na osnovni ton.", "The flat fifth is an added passing tone. Try 4–♭5–5, then return to the root.") },
  { id: "major-blues", name: text("Durska bluz skala", "Major blues"), group: "blues", intervals: [0,2,3,4,7,9], degrees: ["1","2","♭3","3","5","6"], tip: text("Durskoj pentatonici dodat je sniženi treći stepen kao prolazni ton. Poslušaj kretanje 2–♭3–3, pa uporedi sa molskom bluz skalom na istom osnovnom tonu.", "Major pentatonic with a flat third passing note. Listen to 2–♭3–3, then compare it with minor blues over the same root.") },
  { id: "dorian", name: text("Dorska", "Dorian"), group: "jazz", intervals: [0,2,3,5,7,9,10], degrees: ["1","2","♭3","4","5","6","♭7"], tip: text("Molski modus sa velikom sekstom. Uporedi šesti stepen sa prirodnim molom.", "A minor mode with a major sixth. Compare its sixth with natural minor.") },
  { id: "mixolydian", name: text("Miksolidijska", "Mixolydian"), group: "jazz", intervals: [0,2,4,5,7,9,10], degrees: ["1","2","3","4","5","6","♭7"], tip: text("Durski zvuk sa malom septimom. Poslušaj razliku između 7 u duru i ♭7 ovde.", "A major sound with a minor seventh. Hear the difference between major's 7 and ♭7 here.") },
  { id: "jazz-minor", name: text("Džez molska (melodijska)", "Jazz melodic minor"), group: "jazz", intervals: [0,2,3,5,7,9,11], degrees: ["1","2","♭3","4","5","6","7"], tip: text("Ovde se ista melodijska molska koristi u oba smera, kao u džez praksi. Klasični silazni oblik često se vraća na prirodni mol.", "Here the ascending melodic minor form is used in both directions, as in jazz practice. Classical descending melodic minor often returns to natural minor.") },
  { id: "whole-tone", name: text("Celostepena", "Whole tone"), group: "jazz", intervals: [0,2,4,6,8,10], degrees: ["1","2","3","♯4","♯5","♭7"], tip: text("Šest tonova sa razmakom od celog tona. Zbog simetrije isti skup tonova dobijaš iz više osnovnih tonova.", "Six notes a whole tone apart. Its symmetry makes several roots share the same pitch collection.") },
  { id: "diminished-half-whole", name: text("Umanjena: polustepen–stepen", "Diminished: half–whole"), group: "jazz", intervals: [0,1,3,4,6,7,9,10], degrees: ["1","♭2","♯2","3","♯4","5","6","♭7"], tip: text("Osam tonova; naizmenično pola tona i ceo ton. Ne mešaj je sa oblikom koji počinje celim tonom.", "Eight notes alternating half and whole steps. Distinguish it from the whole–half form.") },
  { id: "diminished-whole-half", name: text("Umanjena: stepen–polustepen", "Diminished: whole–half"), group: "jazz", intervals: [0,2,3,5,6,8,9,11], degrees: ["1","2","♭3","4","♭5","♭6","6","7"], tip: text("Osam tonova; naizmenično ceo ton i pola tona. Zastani na osnovnom tonu da čuješ ciklus.", "Eight notes alternating whole and half steps. Pause on the root to hear the cycle.") },
  { id: "bebop-dominant", name: text("Dominantna bebop", "Dominant bebop"), group: "jazz", intervals: [0,2,4,5,7,9,10,11], degrees: ["1","2","3","4","5","6","♭7","7"], tip: text("Miksolidijskoj je dodat veliki sedmi stepen kao prolazni ton. Položaj početka fraze utiče na to koji tonovi padaju na udarac.", "Mixolydian with a major seventh passing tone. Where a phrase starts affects which notes fall on the beat.") },
  { id: "harmonic-minor", name: text("Harmonijska molska", "Harmonic minor"), group: "extra", intervals: [0,2,3,5,7,8,11], degrees: ["1","2","♭3","4","5","♭6","7"], tip: text("Prirodnom molu je povišen sedmi stepen. Obrati pažnju na razmak od tri polustepena između ♭6 i 7.", "Natural minor with a raised seventh. Notice the three-semitone gap between ♭6 and 7.") },
  { id: "chromatic", name: text("Kromatska — svih 12 tonova", "Chromatic — all 12 notes"), group: "extra", intervals: [0,1,2,3,4,5,6,7,8,9,10,11], degrees: ["1","♯1","2","♯2","3","4","♯4","5","♯5","6","♯6","7"], tip: text("Svi polustepeni u oktavi. Izbor osnovnog tona menja početak, a skup visina ostaje isti. Ovo nije isto što i dvanaesttonska kompoziciona tehnika.", "Every semitone in the octave. Changing the root changes the starting point, not the pitch collection. This is not the same as twelve-tone composition technique.") },
  { id: "phrygian", name: text("Frigijska", "Phrygian"), group: "extra", intervals: [0,1,3,5,7,8,10], degrees: ["1","♭2","♭3","4","5","♭6","♭7"], tip: text("Molski modus sa sniženim drugim stepenom. Uporedi 1–♭2–1 sa početkom prirodnog mola.", "A minor mode with a flat second. Compare 1–♭2–1 with the opening of natural minor.") },
  { id: "lydian", name: text("Lidijska", "Lydian"), group: "extra", intervals: [0,2,4,6,7,9,11], degrees: ["1","2","3","♯4","5","6","7"], tip: text("Durski modus sa povišenim četvrtim stepenom. Na istom osnovnom tonu uporedi dursko 4–5 i lidijsko ♯4–5.", "A major mode with a raised fourth. Over the same root, compare major's 4–5 with Lydian's ♯4–5.") },
  { id: "locrian", name: text("Lokrijska", "Locrian"), group: "extra", intervals: [0,1,3,5,6,8,10], degrees: ["1","♭2","♭3","4","♭5","♭6","♭7"], tip: text("Modus sa sniženim drugim i petim stepenom. Uporedi njegovu sniženu kvintu sa čistom kvintom prirodnog mola.", "A mode with a flat second and fifth. Compare its diminished fifth with the perfect fifth of natural minor.") },
  { id: "phrygian-dominant", name: text("Frigijska dominantna", "Phrygian dominant"), group: "extra", intervals: [0,1,4,5,7,8,10], degrees: ["1","♭2","3","4","5","♭6","♭7"], tip: text("Peti modus harmonijskog mola. Od frigijske se razlikuje po velikoj terci; uporedi ♭2–3–4.", "The fifth mode of harmonic minor. Unlike Phrygian, it has a major third; compare ♭2–3–4.") },
  { id: "double-harmonic", name: text("Dvostruka harmonijska (durska)", "Double harmonic major"), group: "extra", intervals: [0,1,4,5,7,8,11], degrees: ["1","♭2","3","4","5","♭6","7"], tip: text("Durska skala sa sniženim drugim i šestim stepenom. Ima dva razmaka od tri polustepena: ♭2–3 i ♭6–7. Od frigijske dominantne razlikuje je veliki sedmi stepen.", "Major with a flat second and sixth. It has two three-semitone gaps: ♭2–3 and ♭6–7. Its major seventh distinguishes it from Phrygian dominant.") },
  { id: "hungarian-minor", name: text("Mađarska molska", "Hungarian minor"), group: "extra", intervals: [0,2,3,6,7,8,11], degrees: ["1","2","♭3","♯4","5","♭6","7"], tip: text("Harmonijski mol sa povišenim četvrtim stepenom. Vežbaj polako prelaze ♭3–♯4 i ♭6–7, uz zadržavanje osnovnog tona.", "Harmonic minor with a raised fourth. Practise ♭3–♯4 and ♭6–7 slowly while keeping the root in mind.") },
  { id: "lydian-dominant", name: text("Lidijska dominantna", "Lydian dominant"), group: "jazz", intervals: [0,2,4,6,7,9,10], degrees: ["1","2","3","♯4","5","6","♭7"], tip: text("Četvrti modus melodijskog mola. Uporedi ga sa miksolidijskom: četvrti stepen je povišen. Istraži zvuk nad dominantnim akordom sa ♯11.", "The fourth mode of melodic minor. Compare it with Mixolydian: the fourth is raised. Explore its sound over a dominant chord with a ♯11.") },
  { id: "altered", name: text("Alterovana dominantna", "Altered dominant"), group: "jazz", intervals: [0,1,3,4,6,8,10], degrees: ["1","♭2","♯2","3","♭5","♭6","♭7"], tip: text("Sedmi modus melodijskog mola, sa oznakama prilagođenim dominantnom akordu. ♭2 i ♯2 čuju se kao ♭9 i ♯9, a ♭6 kao ♭13. Posle napete fraze isprobaj razrešenje u akord tonike.", "The seventh mode of melodic minor, spelled here for dominant harmony. ♭2 and ♯2 function as ♭9 and ♯9, and ♭6 as ♭13. Follow a tense phrase with a resolution to the tonic chord.") },
]
export type ScaleId = string
export const scaleById = (id: string) => scales.find(scale => scale.id === id) ?? scales[0]
export const rootLabels = ["C","C♯ / D♭","D","D♯ / E♭","E","F","F♯ / G♭","G","G♯ / A♭","A","A♯ / B♭","B / H"] as const
export const guitarTuning = [40,45,50,55,59,64] as const // strings 6 → 1, scientific MIDI pitches
const natural = [0,2,4,5,7,9,11], letters = ["C","D","E","F","G","A","B"]
const majorRoots = ["C","Db","D","Eb","E","F","F#","G","Ab","A","Bb","B"]
const minorRoots = ["C","C#","D","D#","E","F","F#","G","G#","A","Bb","B"]
export const pitchClass = (value: number) => ((value % 12) + 12) % 12
export function rootName(root: number, scale: Scale) {
  return (scale.intervals.includes(3) && !scale.intervals.includes(4) ? minorRoots : majorRoots)[pitchClass(root)]
}
export function scaleNotes(root: number, scale: Scale) {
  const first = letters.indexOf(rootName(root, scale)[0])
  return scale.intervals.map((offset, index) => {
    const letter = (first + Number(scale.degrees[index].match(/[1-7]/)![0]) - 1) % 7
    const pitch = pitchClass(root + offset), difference = pitchClass(pitch - natural[letter] + 6) - 6
    return { pitch, degree: scale.degrees[index], name: letters[letter] + (difference < 0 ? "♭".repeat(-difference) : "♯".repeat(difference)) }
  })
}
// One movable box per basic scale, ordered string 6 → 1. These are suggested
// fingerings, not a claim that a scale has a unique way to play it.
const patterns: Record<string, readonly (readonly number[])[]> = {
  "minor-pentatonic": [[0,3],[0,2],[0,2],[0,2],[0,3],[0,3]],
  "minor-blues": [[0,3],[0,1,2],[0,2],[0,2,3],[0,3],[0,3]],
  major: [[-1,0,2],[-1,0,2],[-1,1,2],[-1,1,2],[0,2],[-1,0,2]],
  "major-pentatonic": [[0,2],[-1,2],[-1,2],[-1,1],[0,2],[0,2]],
  "natural-minor": [[0,2,3],[0,2,3],[0,2],[-1,0,2],[0,1,3],[0,2,3]],
}
export function rootFret(root: number) { const fret = pitchClass(root - 4); return fret < 2 ? fret + 12 : fret }
export function scalePosition(root: number, scale: Scale) {
  const base = rootFret(root), pattern = patterns[scale.id]
  const first = pattern ? base + Math.min(...pattern.flat()) : base
  const last = pattern ? base + Math.max(...pattern.flat()) : base + 4
  const notes = scaleNotes(root, scale)
  const positions = guitarTuning.flatMap((open, string) => Array.from({length:last-first+1},(_,i)=>first+i).flatMap(fret => {
    const note = notes.find(note => note.pitch === pitchClass(open + fret))
    if (!note || pattern && !pattern[string].includes(fret-base)) return []
    const offset = fret-base
    const finger = !pattern ? null : scale.id === "natural-minor" ? (string === 3 ? offset+2 : offset+1) : ["major","major-pentatonic"].includes(scale.id) ? offset+2 : offset+1
    return [{...note,string:6-string,fret,midi:open+fret,finger}]
  }))
  return { first, last, positions, fingering: Boolean(pattern) }
}
export function scaleSequence(root: number, scale: Scale, direction: "up" | "down" | "both", loop = false) {
  const tonic = guitarTuning[0] + rootFret(root)
  const up = [...scale.intervals.map(offset => tonic+offset),tonic+12]
  if (direction === "down") return [...up].reverse()
  if (direction === "up") return up
  const sequence = [...up,...up.slice(0,-1).reverse()]
  return loop ? sequence.slice(0,-1) : sequence
}
export function fretboard(root: number, scale: Scale, last: 12 | 24) {
  const notes = scaleNotes(root, scale)
  return guitarTuning.flatMap((open,string)=>Array.from({length:last+1},(_,fret)=>{
    const note = notes.find(note=>note.pitch===pitchClass(open+fret))
    return note ? {...note,string:6-string,fret,midi:open+fret,finger:null} : null
  }).filter((note): note is NonNullable<typeof note> => note !== null))
}
