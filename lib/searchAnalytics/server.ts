import { unstable_cache } from "next/cache"
import { prisma } from "@/lib/prisma"
import { readSearchReceipt, searchAnalyticsKey } from "./receipt"

type Receipt = NonNullable<ReturnType<typeof readSearchReceipt>>
type Count = { confirmed: number; withoutResults: number }
type Report = { seven: Count; thirty: Count; firstDay: string | null }

let budgetMinute = -1
let attempts = 0
let nextCleanup = 0

export function takeSearchAnalyticsBudget(now: number) {
  const minute = Math.floor(now / 60_000)
  if (minute !== budgetMinute) {
    budgetMinute = minute
    attempts = 0
  }
  if (attempts >= 300) return false
  attempts++
  return true
}

export async function recordSearchConfirmation(receipt: Receipt) {
  await prisma.$executeRaw`
    WITH accepted AS (
      INSERT INTO public."SearchAnalyticsReceipt" (id)
      VALUES (${receipt.id}::uuid)
      ON CONFLICT (id) DO NOTHING RETURNING id
    )
    INSERT INTO public."SearchAnalyticsDaily" AS daily (day, confirmed, "withoutResults")
    SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date, 1, ${receipt.hasResults ? 0 : 1}::integer
    FROM accepted
    ON CONFLICT (day) DO UPDATE SET
      confirmed = daily.confirmed + EXCLUDED.confirmed,
      "withoutResults" = daily."withoutResults" + EXCLUDED."withoutResults"
  `
}

export async function purgeSearchAnalytics(now: number) {
  if (now < nextCleanup) return
  nextCleanup = now + 60 * 60_000
  await prisma.$executeRaw`
    WITH receipts AS (
      DELETE FROM public."SearchAnalyticsReceipt" WHERE "acceptedAt" < CURRENT_TIMESTAMP - INTERVAL '1 day'
    )
    DELETE FROM public."SearchAnalyticsDaily" WHERE day < (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date - 89
  `
}

const cachedReport = unstable_cache(async () => {
  const [row] = await prisma.$queryRaw<Report[]>`
    WITH clock AS (SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date AS today)
    SELECT jsonb_build_object(
      'confirmed', COALESCE(SUM(confirmed) FILTER (WHERE day >= today - 6), 0),
      'withoutResults', COALESCE(SUM("withoutResults") FILTER (WHERE day >= today - 6), 0)
    ) AS seven, jsonb_build_object(
      'confirmed', COALESCE(SUM(confirmed), 0),
      'withoutResults', COALESCE(SUM("withoutResults"), 0)
    ) AS thirty, MIN(day)::text AS "firstDay"
    FROM public."SearchAnalyticsDaily" CROSS JOIN clock
    WHERE day BETWEEN today - 29 AND today
  `
  return row
}, ["search-analytics-report-v1"], { revalidate: 60 })

export async function readSearchAnalytics() {
  if (!searchAnalyticsKey()) return { status: "disabled" as const }
  try { return { status: "ready" as const, report: await cachedReport() } }
  catch { return { status: "unavailable" as const } }
}
