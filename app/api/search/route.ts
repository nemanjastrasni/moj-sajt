import { NextResponse } from "next/server"
import { prepareSongQuery, rankSearchResults } from "@/lib/songSearch"
import { normalizedSongSearch } from "@/lib/songSearchServer"
import { confirmableSearchHeader, receiptHeader } from "@/lib/searchAnalytics/header"
import { issueSearchReceipt, searchAnalyticsKey } from "@/lib/searchAnalytics/receipt"
import { shouldCountSongView } from "@/lib/songViews"

export async function GET(req: Request) {
  let search
  try {
    search = prepareSongQuery(new URL(req.url).searchParams.get("q"))
  } catch {
    return NextResponse.json({ error: "Skrati pretragu na najvise 6 reci i 120 karaktera." }, { status: 400 })
  }
  if (!search) return NextResponse.json([])

  try {
    const results = rankSearchResults(await normalizedSongSearch(search), search.query)
    const headers = new Headers({ "Cache-Control": "no-store" })
    const key = req.headers.get(confirmableSearchHeader) === "1" ? searchAnalyticsKey() : null
    if (key && shouldCountSongView(req.headers)) headers.set(receiptHeader, issueSearchReceipt(key, results.length > 0))
    return NextResponse.json(results, { headers })
  } catch {
    return NextResponse.json({ error: "Pretraga trenutno nije dostupna. Pokusaj ponovo." }, { status: 503 })
  }
}
