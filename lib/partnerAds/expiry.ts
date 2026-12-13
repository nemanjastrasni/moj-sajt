import type { Prisma } from "@prisma/client"
import { AdError, adLocalDate, parseAdLocalDate } from "./model"

const day = 86_400_000
export const renewalDays = [30, 90, 365] as const
export const adExpiryFilters = { all: "Sve kampanje", expiring: "Ističu uskoro", expired: "Istekle", indefinite: "Bez isteka" } as const
export type AdExpiryFilter = keyof typeof adExpiryFilters
export function adExpiryFilter(value: unknown): AdExpiryFilter {
  return typeof value === "string" && Object.hasOwn(adExpiryFilters, value) ? value as AdExpiryFilter : "all"
}
const localDay = (date: Date) => Date.parse(adLocalDate(date).slice(0, 10) + "T00:00:00Z")
export function adExpiryCutoff(now: Date) {
  // Include today and the following seven Serbian calendar dates.
  const last = new Date(localDay(now) + 8 * day).toISOString().slice(0, 10)
  return parseAdLocalDate(last + "T00:00")!
}
export function adExpiryWhere(filter: AdExpiryFilter, now: Date): Prisma.PartnerAdWhereInput {
  if (filter === "expiring") return { endsAt: { gt: now, lt: adExpiryCutoff(now) } }
  if (filter === "expired") return { endsAt: { lte: now } }
  if (filter === "indefinite") return { endsAt: null }
  return {}
}
export function adExpiryInfo(endsAt: Date | string | null, now: Date) {
  if (!endsAt) return { kind: "none", text: "Bez zakazanog isteka" } as const
  const end = new Date(endsAt), days = Math.round((localDay(end) - localDay(now)) / day)
  if (end.getTime() <= now.getTime()) return { kind: "expired", text: days === 0 ? "Istekla danas" : days === -1 ? "Istekla juče" : `Istekla pre ${-days} dana` } as const
  return { kind: end < adExpiryCutoff(now) ? "soon" : "later", text: days === 0 ? "Ističe danas" : days === 1 ? "Ističe sutra" : `Ističe za ${days} dana` } as const
}
export function adRenewalDays(days: unknown) {
  if (typeof days !== "number" || !renewalDays.some(value => value === days)) throw new AdError(400, "Izaberi obnovu za 30, 90 ili 365 dana.")
  return days
}
export function renewedAdEnd(endsAt: Date | string | null, days: unknown, now: Date) {
  const duration = adRenewalDays(days)
  if (!endsAt) throw new AdError(422, "Kampanja nema zakazan istek. Koristi Uredi ako želiš da postaviš rok.")
  const end = new Date(endsAt).getTime()
  if (!Number.isFinite(end)) throw new AdError(400, "Proveri postojeći rok kampanje.")
  return new Date(Math.max(now.getTime(), end) + duration * day)
}
