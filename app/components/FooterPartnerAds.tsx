"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { publicFooterAdPath, type PublicAd } from "@/lib/partnerAds/model"
import PartnerAdSlot from "./PartnerAdSlot"

export default function FooterPartnerAds() {
  const path = usePathname()
  const query = useSearchParams()
  if (!path || !publicFooterAdPath(path) || query.get("play") === "1" || query.has("playlist") || query.get("from") === "favorites") return null
  return <FooterAds key={path} />
}

function FooterAds() {
  const marker = useRef<HTMLDivElement>(null)
  const [ads, setAds] = useState<PublicAd[] | null>(null)
  useEffect(() => {
    const element = marker.current
    if (!element) return
    const abort = new AbortController()
    function load() {
      void fetch("/api/partner-ads", { credentials: "omit", signal: abort.signal, referrerPolicy: "no-referrer" })
        .then(async response => response.ok ? await response.json() as PublicAd[] : null)
        .then(campaigns => { if (Array.isArray(campaigns)) setAds(campaigns) })
        .catch(() => undefined)
    }
    if (typeof IntersectionObserver === "undefined") {
      load()
      return () => abort.abort()
    }
    const watcher = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      watcher.disconnect()
      load()
    }, { rootMargin: "200px" })
    watcher.observe(element)
    return () => { watcher.disconnect(); abort.abort() }
  }, [])
  return ads ? <PartnerAdSlot ads={ads} position="FOOTER" /> : <div ref={marker} aria-hidden="true" />
}
