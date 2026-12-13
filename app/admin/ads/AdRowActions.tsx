"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Archive } from "lucide-react"
import AdminDeleteDialog from "@/app/components/AdminDeleteDialog"
import { changeAdStatusAction } from "./actions"
import type { RenewableAd } from "./AdRenewDialog"
import { useAdRenewal } from "./AdCampaignActionsProvider"

export default function AdRowActions({ ad }: { ad: RenewableAd }) {
  const router = useRouter()
  const openRenewal = useAdRenewal()
  const [pending, setPending] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState("")
  async function update(action: "activate" | "deactivate" | "archive") {
    if (pending) return
    setPending(true)
    setError("")
    try {
      const response = await changeAdStatusAction({ id: ad.id, version: ad.version }, action)
      if (!response.ok) setError(response.error)
      else {
        setConfirm(false)
        router.refresh()
      }
    } catch { setError("Izmena nije potvrđena. Osveži stranicu i proveri stanje kampanje.") }
    finally { setPending(false) }
  }
  return <>
    {ad.endsAt && <button className="ui-button" type="button" disabled={pending} onClick={() => openRenewal(ad)}>Obnovi</button>}
    {(ad.active || !ad.expired) && <button className="ui-button" type="button" disabled={pending} onClick={() => void update(ad.active ? "deactivate" : "activate")}>
      {ad.active ? "Deaktiviraj" : "Aktiviraj"}
    </button>}
    <button className="ui-button ui-button-danger" type="button" disabled={pending}
      onClick={() => { setError(""); setConfirm(true) }}><Archive aria-hidden="true" /> Obriši</button>
    {!confirm && error && <p role="alert" className="basis-full">{error}</p>}
    {confirm && <AdminDeleteDialog name={ad.title} open title="Obriši reklamu?"
      description="Reklama se sklanja sa sajta i premešta u arhivu. Dosadašnja zbirna statistika ostaje dostupna."
      busy={pending} error={error} close={() => setConfirm(false)} confirm={() => void update("archive")} />}
  </>
}
