export function artistInitial(name: string) {
  const upper = name.trim().toUpperCase()
  return ["DŽ", "LJ", "NJ"].find(prefix => upper.startsWith(prefix)) ?? upper[0] ?? ""
}

export function artistCatalogLetter(name: string) {
  return /^[A-ZČĆŽŠĐ]/.test(name.trim().toUpperCase()) ? artistInitial(name) : "#"
}

type LetterArtist = { name: string }

export function artistCatalogLetters(artists: readonly LetterArtist[]) {
  return [...new Set(artists.map(artist => artistCatalogLetter(artist.name)))].sort()
}

export function artistsForCatalogLetter<T extends LetterArtist>(artists: readonly T[], letter: string): T[] {
  return artists.filter(artist => artistCatalogLetter(artist.name) === letter)
}
