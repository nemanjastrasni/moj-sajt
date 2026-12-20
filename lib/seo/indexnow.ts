import { readFileSync } from "node:fs"
import { join } from "node:path"
import { setTimeout } from "node:timers/promises"
import { after } from "next/server"
import { hasBiographyContent } from "../biographies/catalog"
import { reviewedBiographyRoute } from "../biographies/routes"
import { isPublicCategory, PRIMARY_SITE_URL, publicUrl, routePath, SITE_URL } from "./site"

const endpoint = "https://api.indexnow.org/indexnow"
const keyFilename = "f2ea1dc25a024039b8281e635cb4e706.txt"
const batchSize = 10_000
const publicContentPath = /^\/(?:pesme\/[^/]+\/[^/]+(?:\/[^/]+)?|biografija\/[^/]+\/[^/]+|en\/biography\/[^/]+)$/

type ArtistLocation = { slug: string; category: string | null }
type ArtistContent = ArtistLocation & { id?: string; bio?: string | null; bioShort?: string | null; discography?: unknown }

export function indexNowEnabled(env: Record<string, string | undefined> = process.env) {
  return env.NODE_ENV === "production" && SITE_URL === PRIMARY_SITE_URL &&
    env.IS_PULL_REQUEST !== "true" && !["preview", "development"].includes(env.VERCEL_ENV ?? "") &&
    env.INDEXNOW_ENABLED !== "false" &&
    (env.RENDER_EXTERNAL_HOSTNAME === "gitarakordi.onrender.com" || env.VERCEL_ENV === "production" || env.INDEXNOW_ENABLED === "true")
}

function contentPath(prefix: string, artist: ArtistLocation, songSlug?: string) {
  if (!artist.category || !isPublicCategory(artist.category)) return null
  try {
    return routePath(prefix, artist.category, artist.slug, ...(songSlug === undefined ? [] : [songSlug]))
  } catch { return null }
}

export function indexNowSongPath(artist: ArtistLocation, songSlug?: string) {
  return contentPath("pesme", artist, songSlug)
}

export function indexNowArtistPaths(artist: ArtistContent) {
  const translation = artist.id && reviewedBiographyRoute({ id: artist.id, slug: artist.slug, category: artist.category })
  return [
    indexNowSongPath(artist),
    hasBiographyContent(artist) ? contentPath("biografija", artist) : null,
    translation ? translation.en : null,
  ]
}

let verifiedKey: string | null | undefined
function loadKey() {
  if (verifiedKey !== undefined) return verifiedKey
  try {
    const key = readFileSync(join(process.cwd(), "public", keyFilename), "utf8").trim()
    if (/^[a-zA-Z0-9-]{8,128}$/.test(key) && keyFilename === key + ".txt") return verifiedKey = key
  } catch { /* A missing or invalid verification file must not break publishing. */ }
  console.warn("[IndexNow] Missing or invalid public verification file.")
  return verifiedKey = null
}

export async function submitIndexNow(paths: readonly (string | null)[]) {
  if (!indexNowEnabled()) return
  const urls = [...new Set(paths.flatMap(path => {
    if (!path || !publicContentPath.test(path) || /[?#\\]/.test(path)) return []
    if (!path.startsWith("/en/") && !isPublicCategory(path.split("/")[2])) return []
    try {
      const url = publicUrl(path)
      return new URL(url).pathname === path ? [url] : []
    } catch { return [] }
  }))]
  if (!urls.length) return
  const key = loadKey()
  if (!key) return
  for (let offset = 0; offset < urls.length; offset += batchSize) {
    const urlList = urls.slice(offset, offset + batchSize)
    const body = JSON.stringify({ host: new URL(SITE_URL).hostname, key, keyLocation: publicUrl("/" + keyFilename), urlList })
    let status: number | undefined
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(endpoint, {
          method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body,
          cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4000),
        })
        status = response.status
        await response.body?.cancel().catch(() => {})
        if (status < 500) break
      } catch { status = undefined }
      if (attempt === 0) await setTimeout(350)
    }
    if (status === 200 || status === 202) console.info("[IndexNow] Accepted %d URL(s), HTTP %d.", urlList.length, status)
    else console.warn("[IndexNow] Submission failed for %d URL(s): %s.", urlList.length, status ?? "network/timeout")
  }
}

export function queueIndexNow(paths: readonly (string | null)[]) {
  if (!indexNowEnabled() || !paths.some(Boolean)) return
  try {
    after(async () => {
      try { await submitIndexNow(paths) }
      catch { console.warn("[IndexNow] Background submission failed.") }
    })
  } catch { console.warn("[IndexNow] Could not schedule background submission.") }
}
