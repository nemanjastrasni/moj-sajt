"use client"

import { useEffect, useState } from "react"
import type { PublicAd } from "@/lib/partnerAds/model"
import PartnerAdSlot from "./PartnerAdSlot"
import styles from "./TunerButton.module.css"

export default function TunerPartnerAds() {
  const [ads, setAds] = useState<PublicAd[]>([])
  useEffect(() => {
    const abort = new AbortController()
    const timeout = window.setTimeout(() => abort.abort(), 10000)
    void fetch("/api/partner-ads/tuner", {
      credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: abort.signal,
    })
      .then(async response => response.ok ? await response.json() : null)
      .then(campaigns => { if (!abort.signal.aborted && Array.isArray(campaigns)) setAds(campaigns) })
      .catch(() => undefined)
      .finally(() => window.clearTimeout(timeout))
    return () => { abort.abort(); window.clearTimeout(timeout) }
  }, [])
  return ads.length ? <div className={styles.partners}><PartnerAdSlot ads={ads} position="TUNER" /></div> : null
}
