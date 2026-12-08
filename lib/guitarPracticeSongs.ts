export const guitarPracticeSectionId = "pesme-za-vezbanje"

export const guitarPracticeSongs = [
  {
    title: "Let It Be",
    artist: "The Beatles",
    path: "/pesme/strane/the-beatles/let-it-be-2",
    chords: ["C", "G", "Am", "F"],
    exercise: {
      sr: "Počni od prelaza C–G i G–Am, pa uvežbaj prelaz sa Am na F.",
      en: "Start with the C–G and G–Am changes, then practise moving from Am to F.",
    },
  },
  {
    title: "Moji su drugovi",
    artist: "Bajaga",
    path: "/pesme/domace/bajaga/moji-su-drugovi",
    chords: ["Am", "E7", "C", "G", "F"],
    exercise: {
      sr: "Sviraj naizmenično Am i E7 u sporom tempu, pa isprobaj te hvatove u pesmi.",
      en: "Alternate between Am and E7 at a slow tempo, then try those shapes in the song.",
    },
  },
  {
    title: "Lutka",
    artist: "S.A.R.S.",
    path: "/pesme/domace/s-a-r-s/lutka",
    chords: ["D", "Dmaj7", "A", "Bm", "Em", "F#m", "G"],
    exercise: {
      sr: "Sviraj D pa Dmaj7 i poslušaj kako se menja zvuk. Zatim odvojeno uvežbaj hvatove Bm i F#m.",
      en: "Play D followed by Dmaj7 and listen to how the sound changes. Then practise the Bm and F#m shapes separately.",
    },
  },
  {
    title: "Neću dugo",
    artist: "Svetlana Ceca Ražnatović",
    path: "/pesme/narodne/svetlana-ceca-raznatovic/necu-dugo",
    chords: ["A", "E", "D"],
    exercise: {
      sr: "Vežbaj prelaz A–E i povratak na A. Zatim dodaj prelaz D–A i probaj uz zapis pesme.",
      en: "Practise switching from A to E and back. Then practise changing from D to A and try it with the song chart.",
    },
  },
] as const
