import { songContentKind } from "../adminStats/model"
import { biographyText } from "../biographies/catalog"
import { normalizeDiscography } from "../discography"
import { isTabLine } from "../chords/songSheet"
import { descriptionForPage } from "./descriptions"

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
  if (kind === "withChords") return { title: `${name}: akordi i tekst`, shortTitle: `${name}: akordi`, description: `Akordi za gitaru i tekst pesme ${name}. Proveri hvatove u zapisu i prilagodi tonalitet.`, index: true }
  if (kind === "notationOnly") return { title: `${name}: zapis za sviranje`, shortTitle: `${name}: notacija`, description: `Instrumentalni zapis za ${name}. Pregledaj dostupne oznake za sviranje i sačuvaj pesmu u plejlisti.`, index: true }
  if (kind === "textOnly") return { title: `${name}: tekst pesme`, shortTitle: `${name}: tekst`, description: `Tekst pesme ${name}. Otvori zapis za čitanje ili dodaj pesmu u svoj repertoar.`, index: true }
  return { title: `${name}: pesma`, description: `Stranica pesme ${name}. Zapis pesme trenutno nije dostupan.`, index: false }
}

export function biographyMetadataText(artist: { name: string; bio?: string | null; bioShort?: string | null; discography?: unknown }) {
  const biography = biographyText(artist.bio) || biographyText(artist.bioShort)
  const bio = Boolean(biography)
  const albums = normalizeDiscography(artist.discography)
  const summary = biographySummary(biography, artist.name)
  if (bio && albums.length) return { title: `${artist.name} – Biografija i diskografija`, shortTitle: `${artist.name} – Biografija`, description: summary || `Biografija izvođača ${artist.name} i pregled dostupnih albuma.` }
  if (bio) return { title: `${artist.name} – Biografija`, description: summary || `Biografija izvođača ${artist.name}. Pročitaj podatke o izvođaču i pronađi njegove pesme.` }
  if (albums.length) return { title: `${artist.name} – Diskografija`, description: `Diskografija izvođača ${artist.name}. Među dostupnim izdanjima: ${albums.slice(0, 2).map(album => album.title).join(", ")}.` }
  return { title: `${artist.name} – Profil izvođača`, description: `Profil izvođača ${artist.name}. Biografija i diskografija trenutno nisu dostupne.` }
}

// Use only the opening text visitors can read on the existing biography page.
// Never manufacture facts or change stored biographies, revisions or credits.
export function biographySummary(value: string, artistName?: string): string {
  const text = value.slice(0, 1000).replace(/\s+/g, " ").trim()
  if (text.length < 45) return ""
  const named = artistName && !text.slice(0, 100).toLocaleLowerCase("sr-Latn").includes(artistName.toLocaleLowerCase("sr-Latn"))
    ? `${artistName}: ${text}` : text
  return descriptionForPage(named, "")
}
