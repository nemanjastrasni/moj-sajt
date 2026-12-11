import { after } from "next/server"
import { isSameOrigin } from "@/lib/auth/origin.cjs"
import { readLimitedJson, RequestBodyError } from "@/lib/auth/request"
import { readSearchReceipt, searchAnalyticsKey } from "@/lib/searchAnalytics/receipt"
import { purgeSearchAnalytics, recordSearchConfirmation, takeSearchAnalyticsBudget } from "@/lib/searchAnalytics/server"
import { shouldCountSongView } from "@/lib/songViews"

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" }

export async function POST(request: Request) {
  const reply = (status: number) => new Response(null, { status, headers })
  const key = searchAnalyticsKey()
  if (!key) return reply(404)
  if (!request.headers.get("origin") || !isSameOrigin(request)) return reply(403)
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply(415)
  if (!shouldCountSongView(request.headers)) return reply(204)

  const now = Date.now()
  try {
    const receipt = readSearchReceipt(key, await readLimitedJson(request, 160), now)
    if (!receipt) return reply(400)
    if (!takeSearchAnalyticsBudget(now)) return reply(429)
    await recordSearchConfirmation(receipt)
    after(async () => {
      try { await purgeSearchAnalytics(now) }
      catch { console.warn("Search analytics cleanup failed.") }
    })
    return reply(204)
  } catch (error) {
    return reply(error instanceof RequestBodyError ? error.status : 503)
  }
}
