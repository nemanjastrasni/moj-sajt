"use client"
import { useEffect } from "react"
import { artistCreditPath } from "@/lib/seo/credits"
// Fragments never reach the server. Preserve old attribution links without
// sending the whole catalog or an ID map to every visitor.
export default function LegacyCreditAnchor({ base }: { base: string }) {
  useEffect(() => {
    const follow = () => {
      let id: string
      try { id = decodeURIComponent(location.hash.slice(1)) } catch { return }
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id) || document.getElementById(id)) return
      location.replace(artistCreditPath(base, id) + "#" + encodeURIComponent(id))
    }
    follow()
    addEventListener("hashchange", follow)
    return () => removeEventListener("hashchange", follow)
  }, [base])
  return null
}
