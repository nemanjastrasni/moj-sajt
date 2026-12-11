import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"
import { isAdPosition, adIdPattern, type AdMedia, type AdPosition, readAdMedia } from "./model"

function secret() {
  return process.env.PARTNER_ADS_TOKEN_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim() || null
}

function signature(key: string, type: string, body: string) {
  return createHmac("sha256", key).update("gitarakordi:partner-ads:" + type + ":" + body).digest()
}

function issue(type: string, value: object) {
  const key = secret()
  if (!key) return null
  const body = Buffer.from(JSON.stringify(value)).toString("base64url")
  return body + "." + signature(key, type, body).toString("base64url")
}

function unpack(type: string, token: unknown) {
  const key = secret()
  if (!key || typeof token !== "string" || token.length > 1300 || !/^[\w-]+\.[\w-]{43}$/.test(token)) return null
  const dot = token.indexOf(".")
  const body = token.slice(0, dot)
  const supplied = Buffer.from(token.slice(dot + 1), "base64url")
  const expected = signature(key, type, body)
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null
  try { return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Record<string, unknown> }
  catch { return null }
}

export function adTokensAvailable() { return secret() !== null }

export function signAdImage(media: AdMedia, userId: string, now = Date.now()) {
  return issue("image", { media, userId, expiresAt: now + 60 * 60_000 })
}

export function verifyAdImage(token: string, userId: string, now = Date.now()) {
  const data = unpack("image", token)
  if (!data || data.userId !== userId || typeof data.expiresAt !== "number" || data.expiresAt <= now) return null
  return readAdMedia(data.media)
}

export function signAdEvent(id: string, position: AdPosition, endsAt: Date | null, now: Date) {
  const expiry = Math.min(now.getTime() + 6 * 60 * 60_000, (endsAt?.getTime() ?? Infinity) + 60_000)
  // Use a minute boundary for stable public response bodies and ETags.
  return issue("event", { id, position, expiresAt: Math.floor(expiry / 60_000) * 60_000 })
}

export function verifyAdEvent(token: unknown, now: number) {
  const data = unpack("event", token)
  if (!data || typeof data.id !== "string" || !adIdPattern.test(data.id) || !isAdPosition(data.position)
    || typeof data.expiresAt !== "number" || data.expiresAt <= now) return null
  return { id: data.id, position: data.position }
}
