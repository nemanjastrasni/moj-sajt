import "server-only"
import { randomUUID } from "node:crypto"
import { prisma } from "@/lib/prisma"
import { AdError, adIdPattern, type AdPosition } from "./model"
import { verifyAdEvent } from "./tokens"

export const eventsPerRequest = 16
const flushAfter = 60_000
const batchThreshold = 150
const maxQueued = 10_000
const requestsPerMinute = 2_000

type Counter = { ad_id: string; position: AdPosition; day: string; impressions: number; clicks: number }
type Batch = { id: string; rows: Counter[] }

let counters = new Map<string, Counter>()
let queued = 0
let retry: Batch | null = null
let sending = false
let timer: ReturnType<typeof setTimeout> | undefined
let retryDelay = flushAfter
let lastPurge = 0
let requestMinute = -1
let requests = 0
const recent = new Set<string>()

export function takeAdEventBudget(now: number) {
  const minute = Math.floor(now / 60_000)
  if (requestMinute !== minute) {
    requestMinute = minute
    requests = 0
    recent.clear()
  }
  if (requests >= requestsPerMinute || queued >= maxQueued) return false
  requests += 1
  return true
}

export function decodeAdEvents(input: unknown, now: number) {
  if (!Array.isArray(input) || !input.length || input.length > eventsPerRequest) throw new AdError(400, "Neispravni događaji.")
  return input.flatMap(value => {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new AdError(400, "Neispravan događaj.")
    const { id, kind, token } = value as Record<string, unknown>
    if (typeof id !== "string" || !adIdPattern.test(id) || (kind !== "impression" && kind !== "click")) {
      throw new AdError(400, "Neispravan događaj.")
    }
    const ad = verifyAdEvent(token, now)
    return ad ? [{ id, kind, ad }] : []
  })
}

export function enqueueAdEvents(events: ReturnType<typeof decodeAdEvents>, now: number) {
  const day = new Date(now).toISOString().slice(0, 10)
  for (const { id, kind, ad } of events) {
    if (queued >= maxQueued || recent.size >= maxQueued) break
    if (recent.has(id)) continue
    recent.add(id)
    const key = [ad.id, ad.position, day].join(":")
    const row = counters.get(key) ?? { ad_id: ad.id, position: ad.position, day, impressions: 0, clicks: 0 }
    if (kind === "impression") row.impressions += 1
    else row.clicks += 1
    counters.set(key, row)
    queued += 1
  }
  if (!queued || sending || retry) return
  if (queued >= batchThreshold) {
    if (timer) clearTimeout(timer)
    timer = undefined
    schedule(0)
  } else schedule(flushAfter)
}

function schedule(delay: number) {
  if (timer) return
  timer = setTimeout(() => {
    timer = undefined
    void flushAdStats()
  }, delay)
  timer.unref()
}

async function writeBatch(batch: Batch) {
  const payload = JSON.stringify(batch.rows)
  await prisma.$executeRaw`
    WITH accepted AS (
      INSERT INTO public."PartnerAdStatBatch" (id) VALUES (${batch.id}::uuid)
      ON CONFLICT (id) DO NOTHING RETURNING id
    )
    INSERT INTO public."PartnerAdDailyStat" AS totals ("adId", position, day, impressions, clicks)
    SELECT items.ad_id, items.position, items.day, items.impressions, items.clicks
    FROM accepted
    CROSS JOIN jsonb_to_recordset(${payload}::jsonb) AS items
      (ad_id uuid, position public."PartnerAdPosition", day date, impressions integer, clicks integer)
    INNER JOIN public."PartnerAd" campaign ON campaign.id = items.ad_id
    ON CONFLICT ("adId", position, day) DO UPDATE
    SET impressions = totals.impressions + EXCLUDED.impressions, clicks = totals.clicks + EXCLUDED.clicks
  `
}

async function flushAdStats() {
  if (sending || (!retry && !queued)) return
  sending = true
  if (!retry) {
    retry = { id: randomUUID(), rows: [...counters.values()] }
    counters = new Map()
    queued = 0
  }
  try {
    await writeBatch(retry)
    retry = null
    retryDelay = flushAfter
    const now = Date.now()
    if (now - lastPurge > 60 * 60_000) {
      lastPurge = now
      await prisma.$executeRaw`DELETE FROM public."PartnerAdStatBatch" WHERE "createdAt" < now() - interval '2 days'`
    }
  } catch {
    console.warn("Partner ad statistics could not be flushed.")
    retryDelay = Math.min(5 * flushAfter, retryDelay * 2)
  } finally {
    sending = false
    if (retry) schedule(retryDelay)
    else if (queued) schedule(queued >= batchThreshold ? 0 : flushAfter)
  }
}
