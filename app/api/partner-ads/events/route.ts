import { readLimitedJson } from "@/lib/auth/request"
import { isSameOrigin } from "@/lib/auth/origin.cjs"
import { shouldCountSongView } from "@/lib/songViews"
import { publicAdsEnabled } from "@/lib/partnerAds/config"
import { decodeAdEvents, enqueueAdEvents, takeAdEventBudget } from "@/lib/partnerAds/stats"

export const runtime = "nodejs"
const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" }

export async function POST(request: Request) {
  if (!publicAdsEnabled()) return new Response(null, { status: 404, headers })
  if (!request.headers.get("origin") || !isSameOrigin(request)) return new Response(null, { status: 403, headers })
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415, headers })
  if (!shouldCountSongView(request.headers)) return new Response(null, { status: 204, headers })
  const now = Date.now()
  if (!takeAdEventBudget(now)) return new Response(null, { status: 429, headers })
  try {
    const events = decodeAdEvents(await readLimitedJson(request, 8192), now)
    enqueueAdEvents(events, now)
    return new Response(null, { status: 204, headers })
  } catch (error) {
    const status = error instanceof Error && "status" in error && error.status === 413 ? 413 : 400
    return new Response(null, { status, headers })
  }
}
