"use client"
import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"
export default function AdRefreshButton() {
  const router = useRouter(), [pending, startTransition] = useTransition()
  return <button type="button" className="ui-button" disabled={pending} onClick={() => startTransition(() => router.refresh())}><RefreshCw aria-hidden="true" />{pending ? "Osvežavam…" : "Osveži pregled"}</button>
}
