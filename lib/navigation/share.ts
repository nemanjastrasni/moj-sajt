import { catalogEntry } from "../playlists/catalog-model"
import { chordSearchPath, chordSearchUrlQuery } from "../playlists/chord-search"
import { publicPathname } from "./pathname"

const publicPages = new Set([
  "/", "/aplikacija", "/brisanje-naloga", "/foto-izvori", "/kontakt", "/oglasavanje",
  "/o-nama", "/prijava-povrede", "/privatnost", "/public-listening-playlists",
  "/skale", "/skola-gitare", "/stimer", "/wiki-izvori", chordSearchPath,
])

export function showHeaderShare(pathname: string) {
  if (publicPages.has(pathname)) return true
  const [, section, first, second, third] = pathname.split("/")
  switch (section) {
    case "pesme":
      return !third || second === "slovo"
    case "akordi":
    case "biografija":
    case "top-50":
    case "top-listening-playlists":
    case "vodici":
      return true
    case "plejliste":
      return !first || first === "kategorija" || first === "generisane" || (!second && Boolean(catalogEntry(first)))
    default:
      return false
  }
}

export function pageShareUrl(current: URL, path?: string) {
  const url = new URL(current.origin)
  url.pathname = path ?? publicPathname(current.pathname)
  if (path) return url.href

  if (url.pathname === chordSearchPath) {
    const filters = new URLSearchParams([...current.searchParams].filter(([key]) => key === "akord" || key === "page"))
    const search = chordSearchUrlQuery(filters)
    url.search = search?.split("?")[1] ?? ""
  }
  const musicCatalog = url.pathname === "/public-listening-playlists"
  const songCatalog = /^\/plejliste\/([^/]+)$/.exec(url.pathname)
  if (musicCatalog || (songCatalog && catalogEntry(songCatalog[1]))) {
    const category = current.searchParams.get("category")
    const page = current.searchParams.get("page")
    if (category && (musicCatalog ? /^(Domace|Strane|Narodne|Mix|admin)$/ : /^(domace|strane|narodne)$/).test(category)) {
      url.searchParams.set("category", category)
    }
    if (musicCatalog && current.searchParams.get("top") === "1") url.searchParams.set("top", "1")
    else if (page && /^[1-9]\d{0,4}$/.test(page)) url.searchParams.set("page", page)
  }
  url.hash = current.hash
  return url.href
}
