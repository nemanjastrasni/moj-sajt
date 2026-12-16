"use client"
import { createContext, useCallback, useContext, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { adLocalDate } from "@/lib/partnerAds/model"
import AdRenewDialog, { type RenewableAd } from "./AdRenewDialog"

const RenewalContext = createContext<((ad: RenewableAd) => void) | null>(null)
export function useAdRenewal() {
  const open = useContext(RenewalContext)
  if (!open) throw Error("AdCampaignActionsProvider is required")
  return open
}
export default function AdCampaignActionsProvider({ children }: { children: ReactNode }) {
  const router = useRouter(), [ad, setAd] = useState<RenewableAd | null>(null), [notice, setNotice] = useState("")
  const open = useCallback((value: RenewableAd) => { setNotice(""); setAd(value) }, [])
  return <RenewalContext.Provider value={open}>
    {notice && <p role="status" className="my-4">{notice}</p>}
    {children}
    {ad && <AdRenewDialog key={ad.id + ":" + ad.version} ad={ad} close={() => setAd(null)} renewed={endsAt => {
      setAd(null); setNotice("Reklama je obnovljena. Novi kraj: " + adLocalDate(endsAt).replace("T", " ") + " (vreme Srbije)."); router.refresh()
    }} />}
  </RenewalContext.Provider>
}
