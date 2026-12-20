"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import Script from "next/script"
import {
  clarityCanStart, prepareClarity, readAnalyticsConsent, subscribeAnalyticsConsent, writeAnalyticsConsent,
} from "@/lib/analytics/clarity-browser"
import { CLARITY_ORIGIN, CLARITY_SCRIPT_ID, CLARITY_SCRIPT_URL, clarityPublicUrl, type AnalyticsConsent as Choice } from "@/lib/analytics/clarity-policy"
import { useI18n } from "./UiText"

const labels = {
  sr: {
    settings: "Podešavanja kolačića", heading: "Dobrovoljna analitika",
    description: "Uz tvoj pristanak Microsoft Clarity meri kako koristiš javne stranice radi poboljšanja sajta.",
    allow: "Dozvoli analitiku", deny: "Bez analitike", close: "Zatvori",
    details: "Politika privatnosti i kolačića", error: "Pregledač nije dozvolio da sačuvamo izbor.",
  },
  en: {
    settings: "Cookie settings", heading: "Optional analytics",
    description: "With your permission, Microsoft Clarity measures how you use public pages so we can improve the site.",
    allow: "Allow analytics", deny: "Continue without analytics", close: "Close",
    details: "Privacy and cookie policy", error: "Your browser did not allow us to save your choice.",
  },
} as const
const noServerChoice = () => null
const subscribeToOrigin = () => () => {}
const currentOriginSupported = () => window.location.origin === CLARITY_ORIGIN
const noServerOrigin = () => false

export default function AnalyticsConsent() {
  const pathname = usePathname()
  const search = useSearchParams()?.toString()
  const { locale } = useI18n()
  const copy = labels[locale === "en" ? "en" : "sr"]
  const consent = useSyncExternalStore(subscribeAnalyticsConsent, readAnalyticsConsent, noServerChoice)
  const available = useSyncExternalStore(subscribeToOrigin, currentOriginSupported, noServerOrigin)
  const publicPage = available && !search && Boolean(pathname) && clarityPublicUrl(new URL(pathname, CLARITY_ORIGIN))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!publicPage || consent !== "granted" || ready || !clarityCanStart()) return
    const start = () => {
      if (prepareClarity()) setReady(true)
    }
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(start, { timeout: 1500 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(start, 0)
    return () => window.clearTimeout(id)
  }, [consent, pathname, search, publicPage, ready])

  if (!available) return null
  const showPanel = settingsOpen || (publicPage && consent === null)
  const choose = (value: Choice) => {
    const saved = writeAnalyticsConsent(value)
    setStorageError(!saved)
    if (saved) setSettingsOpen(false)
  }

  return <>
    {" · "}
    <button type="button" onClick={() => setSettingsOpen(true)} aria-expanded={showPanel} aria-controls="analytics-cookie-panel"
      className="rounded-sm underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
      {copy.settings}
    </button>
    {showPanel && <aside id="analytics-cookie-panel" aria-labelledby="analytics-cookie-title"
      className="fixed inset-x-3 bottom-4 z-[1200] mx-auto max-h-[calc(100dvh-2rem)] max-w-xl overflow-y-auto rounded-lg border border-[var(--control-line)] bg-[var(--control-bg)] p-4 text-sm text-[var(--control-ink)] shadow-lg">
      <h2 id="analytics-cookie-title" className="text-base font-semibold">{copy.heading}</h2>
      <p className="mt-2">{copy.description}</p>
      <a href="/privatnost#kolacici" className="mt-2 inline-block underline underline-offset-2">{copy.details}</a>
      {storageError && <p role="status" className="mt-2">{copy.error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="ui-button" onClick={() => choose("denied")}>{copy.deny}</button>
        <button type="button" className="ui-button" onClick={() => choose("granted")}>{copy.allow}</button>
        {settingsOpen && <button type="button" className="ui-button" onClick={() => setSettingsOpen(false)}>{copy.close}</button>}
      </div>
    </aside>}
    {ready && consent === "granted" && publicPage &&
      <Script id={CLARITY_SCRIPT_ID} src={CLARITY_SCRIPT_URL} strategy="afterInteractive" referrerPolicy="no-referrer" async />}
  </>
}
