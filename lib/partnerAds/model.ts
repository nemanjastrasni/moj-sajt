export const adCooperations = {
  LINK_EXCHANGE: "Razmena linkova",
  FREE_PROMOTION: "Besplatna promocija",
  PAID_AD: "Plaćena reklama",
} as const

export const adFormats = {
  TEXT: "Tekstualna preporuka",
  LOGO: "Logo partnera",
  BANNER: "Slikovni baner",
} as const

export const adPositions = {
  HOME_TOP: { label: "Početna – gornji baner", limit: 1 },
  HOME_PARTNERS: { label: "Početna – preporučeni partneri", limit: 3 },
  SONG_BOTTOM: { label: "Pesma – ispod sadržaja", limit: 1 },
  CHORD_CATALOG: { label: "Katalog akorda", limit: 1 },
  TUNER: { label: "Online štimer", limit: 1 },
  DESKTOP_SIDE: { label: "Bočni baner na desktopu", limit: 1 },
  FOOTER: { label: "Footer – poslovni partneri", limit: 3 },
} as const

export type AdPosition = keyof typeof adPositions
export type AdFormat = keyof typeof adFormats
export type AdCooperation = keyof typeof adCooperations
export type AdPlacement = { position: AdPosition; priority: number; sortOrder: number }
export type AdVariant = { key: string; width: number; height: number }
export type AdMedia = { kind: "LOGO" | "BANNER"; small: AdVariant; large: AdVariant }
export type PublicAd = {
  id: string
  position: AdPosition
  advertiser: string
  title: string
  description: string
  destinationUrl: string
  buttonText: string
  format: AdFormat
  imageAlt: string
  image: { small: { url: string; width: number; height: number }; large: { url: string; width: number; height: number } } | null
  endsAt: string | null
  eventToken: string | null
}

export const positionKeys = Object.keys(adPositions) as AdPosition[]
export const adIdPattern = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/
export const adAssetKeyPattern = /^[a-f\d]{64}\.webp$/
export const adTimeZone = "Europe/Belgrade"

export class AdError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AdError(400, "Neispravan unos.")
  return value as Record<string, unknown>
}

function enumKey<T extends object>(choices: T, value: unknown): value is keyof T {
  return typeof value === "string" && Object.hasOwn(choices, value)
}

export function isAdPosition(value: unknown): value is AdPosition { return enumKey(adPositions, value) }
export function requireAdId(value: unknown) {
  if (typeof value !== "string" || !adIdPattern.test(value)) throw new AdError(400, "Neispravna oznaka reklame.")
  return value
}

function boundedText(value: unknown, label: string, length: number, required = false) {
  if (typeof value !== "string") throw new AdError(400, `Unesi polje „${label}“.`)
  const text = value.trim()
  if (text.length > length || (required && !text) || /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) {
    throw new AdError(400, `Proveri polje „${label}“. Dozvoljeno je najviše ${length} znakova.`)
  }
  return text
}

function integer(value: unknown, min: number, max: number) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max
}

export function validatedAdUrl(input: unknown) {
  if (typeof input !== "string" || input.length > 1000 || !/^https:\/\//i.test(input.trim())
    || /[\s\\\u0000-\u001f\u007f]/u.test(input.trim())) return null
  try {
    const url = new URL(input.trim())
    const host = url.hostname.toLowerCase()
    if (url.protocol !== "https:" || url.username || url.password || url.port || url.href.length > 1000
      || !/^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+(?:[a-z]{2,63}|xn--[a-z\d-]{1,59})$/.test(host)
      || /(?:^|\.)(?:example|internal|invalid|local|localhost|onion|test)$/.test(host)
      || host === "gitarakordi.com" || host.endsWith(".gitarakordi.com")) return null
    return url.href
  } catch {
    return null
  }
}

const localDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: adTimeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
})

export function adLocalDate(date: Date | string | null) {
  if (!date) return ""
  return localDate.format(new Date(date)).replace(" ", "T")
}

export function parseAdLocalDate(value: unknown) {
  if (value === "") return null
  if (typeof value !== "string" || !/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(value)) throw new AdError(400, "Unesi ispravan datum i vreme za Srbiju.")
  const wallTime = Date.parse(value + ":00Z")
  if (!Number.isFinite(wallTime)) throw new AdError(400, "Unesi ispravan datum i vreme za Srbiju.")
  // Serbia uses UTC+1 and UTC+2. Verify the original wall time, including DST changes and invalid calendar dates.
  const possible = [1, 2].map(hours => new Date(wallTime - hours * 3600_000)).filter(date => adLocalDate(date) === value)
  if (possible.length !== 1) throw new AdError(400, "Izaberi važeći datum i vreme van sata prelaska na letnje ili zimsko računanje vremena.")
  return possible[0]
}

export function readAdMedia(input: unknown): AdMedia | null {
  if (!input || typeof input !== "object") return null
  const { kind, small, large } = input as Partial<AdMedia>
  if (kind !== "LOGO" && kind !== "BANNER") return null
  const limit = kind === "LOGO" ? 320 : 960
  function variant(value: unknown, max: number): value is AdVariant {
    if (!value || typeof value !== "object") return false
    const { key, width, height } = value as Partial<AdVariant>
    return typeof key === "string" && adAssetKeyPattern.test(key) && integer(width, 1, max) && integer(height, 1, max)
  }
  if (!variant(small, limit / 2) || !variant(large, limit)) return null
  return { kind, small, large }
}

export function versionedAd(input: unknown) {
  const value = record(input)
  const id = requireAdId(value.id)
  if (!integer(value.version, 1, 2_147_483_646)) throw new AdError(400, "Osveži stranicu pre izmene.")
  return { id, version: value.version as number }
}

export function validateAd(input: unknown) {
  const value = record(input)
  const identity = value.id == null ? null : versionedAd(value)
  const cooperation = value.cooperation
  const format = value.format
  if (!enumKey(adCooperations, cooperation) || !enumKey(adFormats, format)) throw new AdError(400, "Izaberi vrstu reklame i saradnje.")
  if (typeof value.active !== "boolean") throw new AdError(400, "Izaberi da li je reklama aktivna.")
  if (!Array.isArray(value.placements) || value.placements.length < 1 || value.placements.length > positionKeys.length) throw new AdError(400, "Izaberi najmanje jednu poziciju.")
  const placements = value.placements.map((placement): AdPlacement => {
    const { position, priority, sortOrder } = record(placement)
    if (!isAdPosition(position) || !integer(priority, 0, 9999) || !integer(sortOrder, 0, 9999)) throw new AdError(400, "Podesi prioritet i redosled između 0 i 9999.")
    return { position, priority: priority as number, sortOrder: sortOrder as number }
  })
  if (new Set(placements.map(place => place.position)).size !== placements.length) throw new AdError(400, "Ista pozicija može biti izabrana samo jednom.")
  const startsAt = parseAdLocalDate(value.startsAt)
  const endsAt = parseAdLocalDate(value.endsAt)
  if (startsAt && endsAt && startsAt >= endsAt) throw new AdError(400, "Kraj oglašavanja mora biti posle početka.")
  const destinationUrl = validatedAdUrl(value.destinationUrl)
  if (!destinationUrl) throw new AdError(400, "Unesi punu HTTPS adresu javnog sajta oglašivača.")
  return {
    identity,
    placements,
    mediaReceipt: boundedText(value.mediaReceipt, "Slika", 1300),
    removeMedia: value.removeMedia === true,
    data: {
      cooperation, format, startsAt, endsAt, destinationUrl, active: value.active,
      advertiser: boundedText(value.advertiser, "Oglašivač", 100, true),
      title: boundedText(value.title, "Naslov", 120, true),
      description: boundedText(value.description, "Opis", 280),
      buttonText: boundedText(value.buttonText, "Dugme", 50, true),
      imageAlt: boundedText(value.imageAlt, "Opis slike", 150),
      notes: boundedText(value.notes, "Interne napomene", 2000),
    },
  }
}

export function adInWindow(ad: { startsAt: Date | null; endsAt: Date | null }, now: Date) {
  return (!ad.startsAt || ad.startsAt <= now) && (!ad.endsAt || ad.endsAt > now)
}

export function comparePlacements(
  a: Pick<AdPlacement, "priority" | "sortOrder"> & { id: string },
  b: Pick<AdPlacement, "priority" | "sortOrder"> & { id: string },
) {
  return b.priority - a.priority || a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
}

export function publicFooterAdPath(path: string) {
  return /^\/(?:en\/?)?$/.test(path)
    || /^\/(?:akordi|stimer|pesme|biografija|vodici|top-50)(?:\/[^/?#]+)*\/?$/.test(path)
    || /^\/en\/(?:guitar-chords|guitar-tuner|biography|guides)(?:\/[^/?#]+)*\/?$/.test(path)
    || ["/o-nama", "/en/about", "/kontakt", "/aplikacija", "/oglasavanje"].includes(path)
}
