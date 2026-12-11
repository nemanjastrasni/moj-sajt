import { getPublicAds } from "@/lib/partnerAds/server"

export const dynamic = "force-dynamic"
export async function GET() {
  try {
    const ads = await getPublicAds(["FOOTER"])
    return Response.json(ads.FOOTER ?? [], { headers: { "Cache-Control": "public, max-age=0, must-revalidate" } })
  } catch {
    return Response.json([], { status: 503, headers: { "Cache-Control": "no-store" } })
  }
}
