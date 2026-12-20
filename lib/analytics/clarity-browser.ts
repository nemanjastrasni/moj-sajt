import {
  ANALYTICS_CONSENT_KEY, CLARITY_ORIGIN, CLARITY_SCRIPT_ID, clarityPublicUrl, claritySafeReferrer, type AnalyticsConsent,
} from "./clarity-policy"

type Clarity = ((...args: unknown[]) => void) & { q?: unknown[][] }
declare global { interface Window { clarity?: Clarity } }

const consentChangeEvent = "gitarakordi:analytics-consent"
let unpersistedDenial = false
let requested = false
let retired = false
let leavingDocument = false

export function readAnalyticsConsent(): AnalyticsConsent | null {
  if (unpersistedDenial) return "denied"
  try {
    if (window.sessionStorage.getItem(ANALYTICS_CONSENT_KEY) === "denied") return "denied"
  } catch {}
  try {
    const value = window.localStorage.getItem(ANALYTICS_CONSENT_KEY)
    return value === "granted" || value === "denied" ? value : null
  } catch { return null }
}

function clearClarityStorage() {
  // Clarity can set first-party cookies on the exact host or the parent domain.
  try {
    for (const name of ["_clck", "_clsk"]) {
      const expired = `${name}=; Path=/; Max-Age=0; Secure; SameSite=Lax`
      document.cookie = expired
      document.cookie = expired + "; Domain=gitarakordi.com"
    }
  } catch {}
  try { window.sessionStorage.removeItem("_cltk") } catch {}
}

export function writeAnalyticsConsent(value: AnalyticsConsent) {
  let stored = false
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value)
    unpersistedDenial = false
    stored = true
  } catch { unpersistedDenial = value === "denied" }
  try {
    if (!stored && value === "denied") window.sessionStorage.setItem(ANALYTICS_CONSENT_KEY, "denied")
    else if (stored) window.sessionStorage.removeItem(ANALYTICS_CONSENT_KEY)
  } catch {}

  if (value === "denied") {
    if (requested) {
      const mayReload = stored || !stillGrantedAfterReload()
      retireDocument(true, mayReload ? () => window.location.reload() : undefined)
    }
    else clearClarityStorage()
  }
  window.dispatchEvent(new Event(consentChangeEvent))
  return stored
}

function stillGrantedAfterReload() {
  try { if (window.sessionStorage.getItem(ANALYTICS_CONSENT_KEY) === "denied") return false }
  catch {}
  try { return window.localStorage.getItem(ANALYTICS_CONSENT_KEY) === "granted" }
  catch { return false }
}

export function subscribeAnalyticsConsent(listener: () => void) {
  function storage(event: StorageEvent) {
    if (event.key === ANALYTICS_CONSENT_KEY || event.key === null) listener()
  }
  window.addEventListener(consentChangeEvent, listener)
  window.addEventListener("storage", storage)
  window.addEventListener("pageshow", listener)
  return () => {
    window.removeEventListener(consentChangeEvent, listener)
    window.removeEventListener("storage", storage)
    window.removeEventListener("pageshow", listener)
  }
}

function hasSafeFragment(url: URL) {
  if (!url.hash) return true
  if (url.pathname !== window.location.pathname || url.search !== window.location.search) return false
  try { return Boolean(document.getElementById(decodeURIComponent(url.hash.slice(1)))) }
  catch { return false }
}

export function clarityCanStart() {
  const url = new URL(window.location.href)
  return !retired && readAnalyticsConsent() === "granted" && clarityPublicUrl(url) &&
    hasSafeFragment(url) && claritySafeReferrer(document.referrer)
}

function retireDocument(withdraw: boolean, navigate?: () => void) {
  if (retired) return
  retired = true
  leavingDocument = Boolean(navigate)
  // The hosted SDK can have a queued restart or a pending script fetch. Block
  // further third-party transmission from this document before stopping it.
  const policy = document.createElement("meta")
  policy.httpEquiv = "Content-Security-Policy"
  policy.content = "connect-src 'self'; img-src 'self' data: blob:; script-src 'self' 'unsafe-inline'"
  document.head.append(policy)
  try { if (withdraw) window.clarity?.("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" }) } catch {}
  try { window.clarity?.("stop") } catch {}
  if (withdraw) clearClarityStorage()
  navigate?.()
}

export function prepareClarity() {
  if (requested || !clarityCanStart() || window.clarity || document.getElementById(CLARITY_SCRIPT_ID)) return false

  function eligible(destination: URL) {
    return clarityPublicUrl(destination) && hasSafeFragment(destination)
  }

  const methods = ["pushState", "replaceState"] as const
  const originals = { pushState: window.history.pushState, replaceState: window.history.replaceState }
  try {
    for (const method of methods) {
      window.history[method] = function (this: History, state, unused, url) {
        if (!retired && url != null) {
          const destination = new URL(url, window.location.href)
          if (destination.origin === CLARITY_ORIGIN && !eligible(destination)) {
            retireDocument(false, () => method === "replaceState"
              ? window.location.replace(destination.href)
              : window.location.assign(destination.href))
            return
          }
        }
        if (!leavingDocument) originals[method].call(this, state, unused, url)
      }
    }
  } catch {
    for (const method of methods) {
      try { window.history[method] = originals[method] } catch {}
    }
    return false
  }
  requested = true

  // A Next.js link to a protected view must use a clean document. Capture
  // ordinary anchor clicks before React or Clarity observes the transition.
  window.addEventListener("click", event => {
    if (retired || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null
    if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return
    const destination = new URL(anchor.href)
    if (destination.origin !== CLARITY_ORIGIN || eligible(destination)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    retireDocument(false, () => window.location.assign(destination.href))
  }, true)

  function checkCurrentDocument(event: Event) {
    if (retired && event.type === "pageshow" && (event as PageTransitionEvent).persisted) {
      event.stopImmediatePropagation()
      window.location.reload()
      return
    }
    if (retired) {
      if (leavingDocument) event.stopImmediatePropagation()
      return
    }
    const withdraw = readAnalyticsConsent() !== "granted"
    if (withdraw || !eligible(new URL(window.location.href))) {
      event.stopImmediatePropagation()
      retireDocument(withdraw, () => window.location.reload())
    }
  }
  for (const name of ["popstate", "hashchange", "pageshow", "visibilitychange"]) {
    window.addEventListener(name, checkCurrentDocument, true)
  }
  window.addEventListener("pagehide", event => {
    if (event.persisted) retireDocument(false)
  }, true)
  subscribeAnalyticsConsent(() => {
    if (readAnalyticsConsent() !== "granted") retireDocument(true, () => window.location.reload())
  })

  const queue: unknown[][] = []
  window.clarity = Object.assign((...args: unknown[]) => {
    if (args[0] === "start") {
      if (!clarityCanStart()) return
      // The hosted tag queues its initial settings before the SDK is loaded.
      // Start with storage off until the analytics-only Consent V2 call runs.
      const settings = args[1]
      queue.unshift(["start", { ...(typeof settings === "object" ? settings : {}), track: false, cookies: [], unmask: [] }])
    } else queue.push(args)
  }, { q: queue })
  window.clarity("consentv2", { analytics_Storage: "granted", ad_Storage: "denied" })
  return true
}
