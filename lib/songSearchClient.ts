import type { SongSearchResult } from "./songSearch"
import { confirmableSearchHeader, receiptHeader } from "./searchAnalytics/header"

type SearchResponse = { songs: SongSearchResult[]; receipt: string | null }
export type SongSearchLoader = (query: string, signal: AbortSignal, receiveReceipt?: (receipt: string | null) => void) => Promise<SongSearchResult[]>

function isSongResult(value: unknown): value is SongSearchResult {
  if (!value || typeof value !== "object") return false
  const song = value as Partial<SongSearchResult>
  return typeof song.id === "string" && typeof song.title === "string" &&
    typeof song.slug === "string" && typeof song.category === "string" &&
    typeof song.artist?.name === "string" && typeof song.artist?.slug === "string" &&
    (song.match === undefined || song.match === "similar")
}

async function fetchSongSearch(query: string, signal: AbortSignal, fetcher: typeof fetch, confirmable: boolean): Promise<SearchResponse> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal.aborted) throw new DOMException("Aborted", "AbortError")
  signal.addEventListener("abort", abort, { once: true })
  const timer = setTimeout(abort, 10000)
  try {
    const response = await fetcher(`/api/search?${new URLSearchParams({ q: query })}`, {
      signal: controller.signal,
      ...(confirmable ? { headers: { [confirmableSearchHeader]: "1" } } : {}),
    })
    if (!response.ok) throw new Error("Pretraga trenutno nije dostupna. Pokusaj ponovo.")
    const data: unknown = await response.json()
    if (!Array.isArray(data) || !data.every(isSongResult)) throw new Error("Pretraga trenutno nije dostupna. Pokusaj ponovo.")
    return { songs: data, receipt: confirmable ? response.headers.get(receiptHeader) : null }
  } catch (error) {
    if (signal.aborted) throw new DOMException("Aborted", "AbortError")
    if (controller.signal.aborted) throw new Error("Pretraga traje predugo. Pokusaj ponovo.")
    if (error instanceof Error && error.message.startsWith("Pretraga")) throw error
    throw new Error("Pretraga nije uspela. Proveri vezu i pokusaj ponovo.")
  } finally {
    clearTimeout(timer)
    signal.removeEventListener("abort", abort)
  }
}

// Short-lived, bounded, in-memory results for backspacing/repeating a query.
// Requests keep separate AbortControllers; cancellation never affects another search.
export function createSongSearchLoader(fetcher: typeof fetch = (input, init) => fetch(input, init), now = () => Date.now()): SongSearchLoader {
  const cache = new Map<string, SearchResponse & { expires: number }>()
  const copy = (songs: SongSearchResult[]) => songs.map(song => ({ ...song, artist: { ...song.artist } }))
  return async (query, signal, receiveReceipt) => {
    if (signal.aborted) throw new DOMException("Aborted", "AbortError")
    const time = now()
    for (const [key, entry] of cache) if (entry.expires <= time) cache.delete(key)
    const key = (receiveReceipt ? "public:" : "plain:") + query
    const hit = cache.get(key)
    if (hit) {
      cache.delete(key); cache.set(key, hit)
      receiveReceipt?.(hit.receipt)
      return copy(hit.songs)
    }
    const { songs, receipt } = await fetchSongSearch(query, signal, fetcher, Boolean(receiveReceipt))
    if (signal.aborted) throw new DOMException("Aborted", "AbortError")
    if (cache.size >= 20 && !cache.has(key)) cache.delete(cache.keys().next().value!)
    cache.set(key, { expires: now() + 15000, songs: copy(songs), receipt })
    receiveReceipt?.(receipt)
    return songs
  }
}

export const loadSongSearch = createSongSearchLoader()

const confirmed = new Set<string>()

export function confirmSongSearch(receipt?: string | null) {
  if (!receipt || confirmed.has(receipt)) return
  if (confirmed.size >= 128) confirmed.delete(confirmed.values().next().value!)
  confirmed.add(receipt)
  void fetch("/api/search/confirm", {
    method: "POST", credentials: "omit", keepalive: true,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(receipt),
  }).then(response => {
    if (response.status >= 500) confirmed.delete(receipt)
  }).catch(() => { confirmed.delete(receipt) })
}
