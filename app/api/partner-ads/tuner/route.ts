import { getPublicAds } from "@/lib/partnerAds/server"

export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "no-store" }

export async function GET() {
  try {
    const ads = await getPublicAds(["TUNER"])
    return Response.json(ads.TUNER ?? [], { headers })
  } catch {
    return Response.json([], { status: 503, headers })
  }
}
