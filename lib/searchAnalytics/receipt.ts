import { createHmac, randomUUID, timingSafeEqual } from "node:crypto"

const lifetime = 30 * 60_000

export function searchAnalyticsKey() {
  return process.env.SEARCH_ANALYTICS_ENABLED === "1" ? process.env.NEXTAUTH_SECRET?.trim() || null : null
}

function sign(key: string, payload: string) {
  return createHmac("sha256", key).update("gitarakordi:search-receipt:" + payload).digest("hex")
}

export function issueSearchReceipt(key: string, hasResults: boolean, now = Date.now()) {
  const payload = [now, randomUUID(), hasResults ? "1" : "0"].join(".")
  return payload + "." + sign(key, payload)
}

export function readSearchReceipt(key: string, value: unknown, now = Date.now()) {
  if (typeof value !== "string" || value.length !== 117) return null
  const match = /^(\d{13})\.([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\.([01])\.([a-f0-9]{64})$/.exec(value)
  if (!match) return null
  const [, issued, id, result, signature] = match
  const age = now - Number(issued)
  if (age < -60_000 || age >= lifetime) return null
  const expected = sign(key, value.slice(0, -65))
  if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) return null
  return { id, hasResults: result === "1" }
}
