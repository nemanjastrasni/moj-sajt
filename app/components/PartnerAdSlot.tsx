"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { useI18n } from "./UiText"
import type { AdPosition, PublicAd } from "@/lib/partnerAds/model"
import styles from "./PartnerAds.module.css"

type AdEvent = { id: string; kind: "impression" | "click"; token: string }
let pending: AdEvent[] = []
let flushTimer: number | undefined
let listenersInstalled = false

function flushEvents() {
  window.clearTimeout(flushTimer)
  flushTimer = undefined
  if (!pending.length) return
  const body = JSON.stringify(pending)
  pending = []
  void fetch("/api/partner-ads/events", {
    method: "POST", keepalive: true, headers: { "content-type": "application/json" },
    body, credentials: "omit", referrerPolicy: "no-referrer",
  }).catch(() => undefined)
}

function recordEvent(kind: AdEvent["kind"], token: string | null) {
  if (!token || !globalThis.crypto?.randomUUID) return
  if (!listenersInstalled) {
    window.addEventListener("pagehide", flushEvents)
    document.addEventListener("visibilitychange", () => { if (document.hidden) flushEvents() })
    listenersInstalled = true
  }
  pending.push({ id: crypto.randomUUID(), kind, token })
  if (pending.length === 16) flushEvents()
  else flushTimer ??= window.setTimeout(flushEvents, 5000)
}

const desktopQuery = "(min-width: 1536px)"
const serverIsDesktop = () => false
const isDesktop = () => window.matchMedia(desktopQuery).matches
function subscribeDesktop(notify: () => void) {
  const query = window.matchMedia(desktopQuery)
  query.addEventListener("change", notify)
  return () => query.removeEventListener("change", notify)
}

function AdCard({ ad }: { ad: PublicAd }) {
  const element = useRef<HTMLElement>(null)
  const seen = useRef(false)
  useEffect(() => {
    const card = element.current
    if (!card || !ad.eventToken || seen.current || typeof IntersectionObserver === "undefined") return
    let visible = false
    let timer: number | undefined
    function measure() {
      window.clearTimeout(timer)
      if (!document.hidden && visible && !seen.current) {
        timer = window.setTimeout(() => {
          if (document.hidden || !visible || (ad.endsAt && Date.parse(ad.endsAt) <= Date.now())) return
          seen.current = true
          recordEvent("impression", ad.eventToken)
          observer.disconnect()
        }, 1000)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5
      measure()
    }, { threshold: 0.5 })
    observer.observe(card)
    document.addEventListener("visibilitychange", measure)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", measure)
    }
  }, [ad.endsAt, ad.eventToken])

  return <article ref={element} className={styles.card} data-ad-format={ad.format}>
    {ad.image && (
      // These WebP variants are encoded at upload and served directly from storage.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={ad.image.small.url}
        srcSet={ad.image.small.width < ad.image.large.width
          ? `${ad.image.small.url} ${ad.image.small.width}w, ${ad.image.large.url} ${ad.image.large.width}w`
          : undefined}
        sizes={ad.position === "DESKTOP_SIDE" ? "150px" : ad.format === "LOGO" ? "100px" : "(max-width: 640px) calc(100vw - 64px), 440px"}
        width={ad.image.small.width} height={ad.image.small.height}
        alt={ad.imageAlt} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
    )}
    <div className={styles.copy}>
      <p className={styles.advertiser}>{ad.advertiser}</p>
      <p className={styles.title}>{ad.title}</p>
      {ad.description && <p className={styles.description}>{ad.description}</p>}
      <a className="ui-button" href={ad.destinationUrl} rel="sponsored noopener noreferrer" target="_blank"
        onClick={() => recordEvent("click", ad.eventToken)}
        onAuxClick={event => { if (event.button === 1) recordEvent("click", ad.eventToken) }}>{ad.buttonText}</a>
    </div>
  </article>
}

export default function PartnerAdSlot({ ads = [], position }: { ads?: PublicAd[]; position: AdPosition }) {
  const { t } = useI18n()
  const desktop = useSyncExternalStore(
    position === "DESKTOP_SIDE" ? subscribeDesktop : subscribeNoop,
    position === "DESKTOP_SIDE" ? isDesktop : serverIsDesktop,
    serverIsDesktop,
  )
  const [clock, setClock] = useState(0)
  useEffect(() => {
    if (!ads.some(ad => ad.endsAt)) return
    let timer: number | undefined
    function tick() {
      window.clearTimeout(timer)
      const now = Date.now()
      setClock(now)
      const next = Math.min(...ads.map(ad => ad.endsAt ? Date.parse(ad.endsAt) : Infinity).filter(time => time > now))
      if (Number.isFinite(next)) timer = window.setTimeout(tick, Math.min(next - now, 2_147_000_000))
    }
    tick()
    document.addEventListener("visibilitychange", tick)
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", tick) }
  }, [ads])
  const visible = ads.filter(ad => !ad.endsAt || Date.parse(ad.endsAt) > clock)
  if (!visible.length || (position === "DESKTOP_SIDE" && !desktop)) return null
  const label = t(position === "HOME_PARTNERS" || position === "FOOTER" ? "Poslovni partneri" : "Promotivni sadržaj")
  return <aside className={styles.slot} data-partner-ad-slot={position} aria-label={label}>
    <div className={styles.label}>{label}{(position === "HOME_PARTNERS" || position === "FOOTER") && <> · {t("Promotivni sadržaj")}</>}</div>
    <div className={styles.grid}>{visible.map(ad => <AdCard key={ad.id} ad={ad} />)}</div>
  </aside>
}

function subscribeNoop() { return () => {} }
