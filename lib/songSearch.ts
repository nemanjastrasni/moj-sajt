import type { Prisma } from "@prisma/client"
import { slugify } from "./until/slug"

export const SEARCH_LIMIT = 12
export const SEARCH_CANDIDATE_LIMIT = 60
export const SEARCH_MAX_LENGTH = 120
export const SEARCH_MAX_WORDS = 6

export type SongSearchResult = {
  id: string
  title: string
  slug: string
  category: string
  artist: { name: string; slug: string }
  match?: "similar"
}
export type SearchCandidate = SongSearchResult & { popularity: number; searchCost?: number }

export function cleanSearchQuery(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/g, " ")
}

export function foldSearchText(value: string) {
  const cyrillic: Record<string, string> = { а:"a",б:"b",в:"v",г:"g",д:"d",ђ:"dj",е:"e",ж:"z",з:"z",и:"i",ј:"j",к:"k",л:"l",љ:"lj",м:"m",н:"n",њ:"nj",о:"o",п:"p",р:"r",с:"s",т:"t",ћ:"c",у:"u",ф:"f",х:"h",ц:"c",ч:"c",џ:"dz",ш:"s" }
  return value.toLowerCase().replace(/[а-яђјљњћџ]/g, letter => cyrillic[letter] ?? letter).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0111/g, "dj")
}

export function searchPhrase(value: string) {
  return foldSearchText(value).replace(/(\b[a-z])\.(?=[a-z](?:\.|\b))/g, "$1")
    .replace(/['’`]/g, "").replace(/[-–—/.,:;()!?]+/g, " ").replace(/\s+/g, " ").trim()
}

export function searchPhrases(terms: string[]) {
  return terms.flatMap((_, start) => terms.slice(start).map((__, length) => terms.slice(start, start + length + 1).join(" ")))
}

export function prepareSongQuery(value: string | null) {
  const query = cleanSearchQuery(value ?? "")
  if (query.length > SEARCH_MAX_LENGTH) {
    throw new Error("Skrati pretragu na najvise 6 reci i 120 karaktera.")
  }
  if (query.length < 2 || !/[\p{L}\p{N}]/u.test(query)) return null
  const phrase = searchPhrase(query), terms = phrase.split(" ").filter(term => /[\p{L}\p{N}]/u.test(term))
  if (terms.length > SEARCH_MAX_WORDS) throw new Error("Skrati pretragu na najvise 6 reci i 120 karaktera.")
  if (!terms.length) return null
  return { query, terms, slug: slugify(phrase) }
}

// PostgreSQL's insensitive equals/contains use ILIKE, where these are wildcards.
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&")
}

function literalContains(value: string): Prisma.StringFilter {
  return { contains: escapeLike(value), mode: "insensitive" }
}

export function songSearchWhere(search: NonNullable<ReturnType<typeof prepareSongQuery>>): Prisma.SongWhereInput {
  return { AND: search.terms.map(term => {
    const text = literalContains(term)
    const slug = slugify(term)
    const alternatives: Prisma.SongWhereInput[] = [
      { title: text }, { artist: { name: text } },
    ]
    if (slug) alternatives.push({ slug: literalContains(slug) }, { artist: { slug: literalContains(slug) } })
    return { OR: alternatives }
  }) }
}

export function exactSongWhere(search: NonNullable<ReturnType<typeof prepareSongQuery>>): Prisma.SongWhereInput {
  return { OR: [
    { title: { equals: escapeLike(search.query), mode: "insensitive" } },
    ...(search.slug ? [{ slug: { equals: search.slug, mode: "insensitive" as const } }] : []),
  ] }
}

export function rankSearchResults(results: SearchCandidate[], query: string): SongSearchResult[] {
  const phrase = searchPhrase(query), phrases = searchPhrases(phrase.split(" "))
  function score(song: SearchCandidate) {
    const title = searchPhrase(song.title)
    const artist = searchPhrase(song.artist.name)
    if (cleanSearchQuery(song.title).toLowerCase() === query.toLowerCase() || (phrase && title === phrase)) return 0
    if (phrase && artist === phrase) return 1
    if (phrase && title.startsWith(phrase)) return 2
    if (phrase && artist.startsWith(phrase)) return 3
    if (phrases.includes(title)) return 4
    return 5
  }
  return [...new Map(results.map(song => [song.id, song])).values()]
    .sort((a, b) => (a.searchCost ?? 0) - (b.searchCost ?? 0) || score(a) - score(b) || b.popularity - a.popularity || a.title.localeCompare(b.title, "sr-Latn") || a.id.localeCompare(b.id))
    .slice(0, SEARCH_LIMIT)
    .map(song => ({ id: song.id, title: song.title, slug: song.slug, category: song.category, artist: song.artist, ...(song.match ? { match: song.match } : {}) }))
}

// Bounded Damerau-Levenshtein distance: adjacent swapped letters count as one edit.
function wordDistance(left: string, right: string) {
  if (Math.abs(left.length - right.length) > 2) return 3
  const rows = Array.from({ length: left.length + 1 }, (_, i) => [i, ...Array(right.length).fill(0)])
  for (let j = 0; j <= right.length; j++) rows[0][j] = j
  for (let i = 1; i <= left.length; i++) for (let j = 1; j <= right.length; j++) {
    rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + Number(left[i - 1] !== right[j - 1]))
    if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
  }
  return rows[left.length][right.length]
}

export function similarSearchCost(song: SearchCandidate, terms: string[]) {
  const text = searchPhrase(song.title + " " + song.artist.name), words = text.split(" ")
  let edits = 0
  for (const term of terms) {
    if (text.includes(term)) continue
    if (term.length < 4 || term.length > 40 || !/^[a-z0-9]+$/.test(term)) return Infinity
    const cost = Math.min(...words.filter(word => Math.abs(word.length - term.length) <= 2).map(word => wordDistance(term, word)))
    if (cost > (term.length < 7 ? 1 : 2)) return Infinity
    edits += cost
  }
  return edits <= 2 ? edits : Infinity
}

export function songSearchHref(song: SongSearchResult): string {
  return "/pesme/" + [song.category, song.artist.slug, song.slug].map(encodeURIComponent).join("/")
}
