import { adminSameOrigin, requireSongAdmin } from "@/lib/adminSongs/server"
import { AdError } from "@/lib/partnerAds/model"
import { adStorageReady, readAdImage, storeAdImage } from "@/lib/partnerAds/images"
import { adImageUrls } from "@/lib/partnerAds/server"
import { adTokensAvailable, signAdImage } from "@/lib/partnerAds/tokens"
import { SubmissionError } from "@/lib/submissions/validation"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie", "X-Robots-Tag": "noindex, nofollow" }

export async function POST(request: Request) {
  try {
    adminSameOrigin(request)
    const admin = await requireSongAdmin()
    if (!adStorageReady() || !adTokensAvailable()) throw new AdError(503, "Skladište reklamnih slika još nije podešeno.")
    const kind = new URL(request.url).searchParams.get("format")
    if (kind !== "BANNER" && kind !== "LOGO") throw new AdError(400, "Izaberi logo ili baner.")
    const media = await storeAdImage(await readAdImage(request), kind)
    const receipt = signAdImage(media, admin.id)
    return Response.json({ receipt, image: adImageUrls(media) }, { headers })
  } catch (error) {
    const known = error instanceof AdError || error instanceof SubmissionError
    return Response.json({ error: known ? error.message : "Slika trenutno ne može da se sačuva. Pokušaj ponovo." },
      { status: known ? error.status : 503, headers })
  }
}
