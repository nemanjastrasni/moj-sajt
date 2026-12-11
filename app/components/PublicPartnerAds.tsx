import type { AdPosition } from "@/lib/partnerAds/model"
import { Suspense } from "react"
import PartnerAdSlot from "./PartnerAdSlot"

async function DisplayAds({ position }: { position: AdPosition }) {
  const { safePublicAds } = await import("@/lib/partnerAds/server")
  const ads = (await safePublicAds([position]))[position]
  return ads?.length ? <PartnerAdSlot ads={ads} position={position} /> : null
}

export default function PublicPartnerAds({ position }: { position: AdPosition }) {
  if (process.env.PARTNER_ADS_ENABLED !== "1") return null
  return <Suspense fallback={null}><DisplayAds position={position} /></Suspense>
}
