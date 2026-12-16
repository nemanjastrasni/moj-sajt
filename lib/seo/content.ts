import { songContentKind } from "../adminStats/model"
import { biographyText } from "../biographies/catalog"
import { normalizeDiscography } from "../discography"
import { isTabLine } from "../chords/songSheet"

export function songMetadataText(song: { title: string; lyrics: string | null; artist: { name: string } }, incomplete = false) {
  // SongClient renders lyrics. A legacy chords field that is not displayed must
  // not make the search snippet advertise chords that the visitor cannot see.
  const kind = songContentKind({ lyrics: song.lyrics, chords: null })
  const name = `${song.title} – ${song.artist.name}`
  if (incomplete) return { title: `${name}: nepotpun zapis`, description: `Dostupan je nepotpun zapis pesme ${name}.`, index: false }
  const tabSuffix = song.title.match(/\s+\((?:tab|tabulatura)\)$/iu)
  if (tabSuffix && song.lyrics?.split(/\r\n?|\n/).some(isTabLine)) {
    const tabName = `${song.title.slice(0, tabSuffix.index)} – ${song.artist.name}`
    return {
      title: `${tabName}: tabulatura`,
      description: `Gitarska tabulatura pesme ${tabName}${kind === "withChords" ? " sa akordima" : ""}. Prilagodi prikaz tabulature ekranu ili pogledaj izvorne redove.`,
      index: true,
    }
  }
  if (kind === "withChords") return { title: `${name}: akordi i tekst`, description: `Akordi za gitaru i tekst pesme ${name}. Pogledaj hvatove, prilagodi tonalitet za sviranje i dodaj pesmu u svoju plejlistu za vežbanje.`, index: true }
  if (kind === "notationOnly") return { title: `${name}: zapis za sviranje`, description: `Zapis pesme ${name}. Pregledaj dostupnu tabulaturu ili instrumentalne oznake i koristi prikaz za sviranje.`, index: true }
  if (kind === "textOnly") return { title: `${name}: tekst pesme`, description: `Tekst pesme ${name}. Pročitaj dostupan zapis, dodaj pesmu u svoj repertoar i organizuj je u ličnoj plejlisti za vežbanje.`, index: true }
  return { title: `${name}: pesma`, description: `Stranica pesme ${name}. Zapis pesme trenutno nije dostupan.`, index: false }
}

export function biographyMetadataText(artist: { name: string; bio?: string | null; bioShort?: string | null; discography?: unknown }) {
  const biography = biographyText(artist.bio) || biographyText(artist.bioShort)
  const bio = Boolean(biography)
  const albums = normalizeDiscography(artist.discography).length
  const summary = biographySummary(biography)
  if (bio && albums) return { title: `${artist.name} – Biografija i diskografija`, description: summary || `Biografija izvođača ${artist.name}, diskografija i pregled dostupnih albuma prema navedenim izvorima.` }
  if (bio) return { title: `${artist.name} – Biografija`, description: summary || `Biografija izvođača ${artist.name}. Pročitaj podatke o izvođaču i pronađi njegove pesme.` }
  if (albums) return { title: `${artist.name} – Diskografija`, description: `Diskografija izvođača ${artist.name}. Pregled dostupnih albuma prema navedenim izvorima i veze ka pesmama.` }
  return { title: `${artist.name} – Profil izvođača`, description: `Profil izvođača ${artist.name}. Biografija i diskografija trenutno nisu dostupne.` }
}

// Use only the opening text visitors can read on the existing biography page.
// Never manufacture facts or change stored biographies, revisions or credits.
export function biographySummary(value: string): string {
  const text = value.slice(0, 1000).replace(/\s+/g, " ").trim()
  if (text.length < 45) return ""
  if (text.length <= 165) return text
  const words = text.slice(0, 162).replace(/\s+\S*$/, "").trimEnd()
  return words + "…"
}
