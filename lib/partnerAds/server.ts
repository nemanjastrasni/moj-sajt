import "server-only"
import { SubmissionError } from "@/lib/submissions/errors"
import { adExpiryWhere, adRenewalDays, renewedAdEnd, type AdExpiryFilter } from "./expiry"
import { Prisma } from "@prisma/client"
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache"
import { cache } from "react"
import { requireSongAdmin } from "@/lib/adminSongs/server"
import { prisma } from "@/lib/prisma"
import { adCacheSeconds, adsTag, adStorageObjectPath, adStorageOrigin, publicAdsEnabled } from "./config"
import {
  AdError, adInWindow, adPositions, comparePlacements, readAdMedia, validateAd, validatedAdUrl,
  versionedAd, type AdMedia, type AdPlacement, type AdPosition, type PublicAd,
} from "./model"
import { signAdEvent, verifyAdImage } from "./tokens"

type PublicAdsByPosition = Partial<Record<AdPosition, PublicAd[]>>
type CatalogAd = Pick<PublicAd, "id" | "advertiser" | "title" | "description" | "destinationUrl" | "buttonText" | "format" | "imageAlt"> & {
  media: unknown; startsAt: Date | null; endsAt: Date | null; placements: AdPlacement[]
}

const readCatalog = unstable_cache(async () => {
  const ads = await prisma.$queryRaw<CatalogAd[]>`
    SELECT ad.id, ad.advertiser, ad.title, ad.description, ad."destinationUrl", ad."buttonText",
      ad.format, ad.media, ad."imageAlt", ad."startsAt", ad."endsAt",
      jsonb_agg(jsonb_build_object('position', p.position, 'priority', p.priority, 'sortOrder', p."sortOrder")) AS placements
    FROM public."PartnerAd" ad
    INNER JOIN public."PartnerAdPlacement" p ON p."adId" = ad.id
    WHERE ad.active AND ad."archivedAt" IS NULL AND (ad."endsAt" IS NULL OR ad."endsAt" > now())
    GROUP BY ad.id
  `
  return ads.map(ad => ({
    ...ad, startsAt: ad.startsAt?.toISOString() ?? null, endsAt: ad.endsAt?.toISOString() ?? null,
  }))
}, [adsTag, "v1"], { tags: [adsTag], revalidate: adCacheSeconds })

const publicCatalog = cache(readCatalog)

export function adImageUrls(media: AdMedia | null): PublicAd["image"] {
  const origin = adStorageOrigin()
  if (!media || !origin) return null
  const url = (image: AdMedia["small"]) => {
    const { key, ...dimensions } = image
    return { url: origin + adStorageObjectPath(key, true), ...dimensions }
  }
  return { small: url(media.small), large: url(media.large) }
}

export async function getPublicAds(positions: readonly AdPosition[]): Promise<PublicAdsByPosition> {
  if (!publicAdsEnabled()) return {}
  const now = new Date()
  const selected = new Set(positions)
  const ranked: Partial<Record<AdPosition, { id: string; priority: number; sortOrder: number; ad: PublicAd }[]>> = {}
  for (const ad of await publicCatalog()) {
    const startsAt = ad.startsAt ? new Date(ad.startsAt) : null
    const endsAt = ad.endsAt ? new Date(ad.endsAt) : null
    const destinationUrl = validatedAdUrl(ad.destinationUrl)
    if (!destinationUrl || !adInWindow({ startsAt, endsAt }, now)) continue
    const media = readAdMedia(ad.media)
    const image = media?.kind === ad.format ? adImageUrls(media) : null
    if (ad.format !== "TEXT" && !image) continue
    for (const { position, priority, sortOrder } of ad.placements) {
      if (!selected.has(position)) continue
      const list = ranked[position] ??= []
      list.push({
        id: ad.id, priority, sortOrder,
        ad: {
          id: ad.id, position, advertiser: ad.advertiser, title: ad.title, description: ad.description,
          buttonText: ad.buttonText, format: ad.format, imageAlt: ad.imageAlt, endsAt: ad.endsAt,
          destinationUrl, image, eventToken: signAdEvent(ad.id, position, endsAt, now),
        },
      })
    }
  }
  const result: PublicAdsByPosition = {}
  for (const position of selected) {
    result[position] = (ranked[position] ?? []).sort(comparePlacements).slice(0, adPositions[position].limit)
      .map(({ ad }) => ad)
  }
  return result
}

export async function safePublicAds(positions: readonly AdPosition[]): Promise<PublicAdsByPosition> {
  try { return await getPublicAds(positions) }
  catch { return {} }
}

function invalidateAds() {
  revalidateTag(adsTag)
  revalidatePath("/admin/ads")
}

function requireMedia(ad: { format: string; active: boolean }, media: AdMedia | null) {
  if (ad.active && ad.format !== "TEXT" && (!media || !adStorageOrigin())) {
    throw new AdError(422, "Pre aktiviranja dodaj sliku odgovarajućeg formata i proveri podešavanje skladišta.")
  }
}

export async function saveAd(raw: unknown) {
  const admin = await requireSongAdmin()
  const { identity, data, placements, mediaReceipt, removeMedia } = validateAd(raw)
  const uploaded = mediaReceipt ? verifyAdImage(mediaReceipt, admin.id) : null
  if (mediaReceipt && (!uploaded || uploaded.kind !== data.format || removeMedia)) {
    throw new AdError(400, "Ponovo otpremi sliku za izabrani format.")
  }
  const result = await prisma.$transaction(async tx => {
    if (!identity) {
      requireMedia(data, uploaded)
      return tx.partnerAd.create({
        data: { ...data, media: uploaded ?? Prisma.DbNull, placements: { create: placements } }, select: { id: true },
      })
    }
    const { id, version } = identity
    const current = await tx.partnerAd.findUnique({ where: { id }, select: { media: true } })
    const previous = readAdMedia(current?.media)
    const media = uploaded ?? (!removeMedia && previous?.kind === data.format ? previous : null)
    requireMedia(data, media)
    const saved = await tx.partnerAd.updateMany({
      where: { id, version, archivedAt: null },
      data: { ...data, media: media ?? Prisma.DbNull, version: { increment: 1 } },
    })
    if (!saved.count) throw new AdError(409, "Kampanja je izmenjena. Osveži stranicu pre ponovnog čuvanja.")
    await tx.partnerAdPlacement.deleteMany({ where: { adId: id } })
    await tx.partnerAdPlacement.createMany({ data: placements.map(placement => ({ adId: id, ...placement })) })
    return { id }
  })
  invalidateAds()
  return result
}

export async function setAdStatus(raw: unknown, action: "activate" | "deactivate" | "archive") {
  await requireSongAdmin()
  const { id, version } = versionedAd(raw)
  const where = { id, version, archivedAt: null }
  const active = action === "activate"
  if (active) {
    const ad = await prisma.partnerAd.findFirst({
      where, select: { format: true, media: true, endsAt: true, _count: { select: { placements: true } } },
    })
    if (!ad) throw new AdError(409, "Kampanja je izmenjena. Osveži stranicu.")
    if (ad.endsAt && ad.endsAt <= new Date()) throw new AdError(422, "Rok kampanje je istekao. Izaberi Obnovi ili promeni kraj kroz Uredi.")
    if (!ad._count.placements) throw new AdError(422, "Izaberi najmanje jednu poziciju.")
    const media = readAdMedia(ad.media)
    requireMedia({ ...ad, active }, media?.kind === ad.format ? media : null)
  }
  const changed = await prisma.partnerAd.updateMany({
    where, data: { active, ...(action === "archive" ? { archivedAt: new Date() } : {}), version: { increment: 1 } },
  })
  if (!changed.count) throw new AdError(409, "Kampanja je izmenjena. Osveži stranicu.")
  invalidateAds()
}

export const adPageSize = 25
export async function renewAd(raw: unknown) {
  const admin = await requireSongAdmin()
  const { id, version } = versionedAd(raw)
  const input = raw as Record<string, unknown>
  if (input.confirmed !== true) throw new AdError(400, "Potvrdi obnovu reklame.")
  // Validate the duration before starting a transaction.
  const days = adRenewalDays(input.days)
  const result = await prisma.$transaction(async tx => {
    const actor = await tx.user.findUnique({ where: { id: admin.id }, select: { role: true, banned: true } })
    if (!actor || actor.banned || actor.role !== "admin") throw new SubmissionError(403, "Nije dozvoljeno.")
    const where = { id, version, archivedAt: null }
    const current = await tx.partnerAd.findFirst({ where, select: { format: true, media: true, startsAt: true, endsAt: true, _count: { select: { placements: true } } } })
    if (!current) throw new AdError(409, "Kampanja je izmenjena ili arhivirana. Osveži stranicu.")
    if (!current._count.placements) throw new AdError(422, "Izaberi najmanje jednu poziciju.")
    const media = readAdMedia(current.media)
    requireMedia({ ...current, active: true }, media?.kind === current.format ? media : null)
    const endsAt = renewedAdEnd(current.endsAt, days, new Date())
    if (current.startsAt && endsAt <= current.startsAt) throw new AdError(422, "Proveri početak i kraj kampanje kroz Uredi.")
    const changed = await tx.partnerAd.updateMany({ where, data: { active: true, endsAt, version: { increment: 1 } } })
    if (changed.count !== 1) throw new AdError(409, "Kampanja je izmenjena. Osveži stranicu pre obnavljanja.")
    return { id, endsAt: endsAt.toISOString() }
  })
  try { invalidateAds() } catch { /* A committed renewal must not be reported as a failed write. */ }
  return result
}

export async function readAdminAds({ archived, page, days, edit, filter = "all" }: {
  archived: boolean; page: number; days: number; edit: string | null; filter?: AdExpiryFilter
}) {
  await requireSongAdmin()
  const now = new Date()
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days + 1))
  const base = { archivedAt: archived ? { not: null } : null }
  const where = { ...base, ...(!archived ? adExpiryWhere(filter, now) : {}) }
  const [rows, total, editing, expiring, expired, indefinite, all] = await Promise.all([
    prisma.partnerAd.findMany({
      where, skip: (page - 1) * adPageSize, take: adPageSize,
      orderBy: !archived && filter === "expiring" ? [{ endsAt: "asc" }, { id: "asc" }] : !archived && filter === "expired" ? [{ endsAt: "desc" }, { id: "asc" }] : [{ createdAt: "desc" }, { id: "asc" }],
      include: { placements: true },
    }),
    prisma.partnerAd.count({ where }),
    edit && !archived ? prisma.partnerAd.findFirst({ where: { id: edit, archivedAt: null }, include: { placements: true } }) : null,
    !archived ? prisma.partnerAd.count({ where: { archivedAt: null, ...adExpiryWhere("expiring", now) } }) : 0,
    !archived ? prisma.partnerAd.count({ where: { archivedAt: null, ...adExpiryWhere("expired", now) } }) : 0,
    !archived ? prisma.partnerAd.count({ where: { archivedAt: null, endsAt: null } }) : 0,
    !archived ? prisma.partnerAd.count({ where: { archivedAt: null } }) : 0,
  ])
  const stats = rows.length ? await prisma.partnerAdDailyStat.groupBy({
    by: ["adId", "position"], where: { adId: { in: rows.map(ad => ad.id) }, day: { gte: since } },
    _sum: { impressions: true, clicks: true },
  }) : []
  return { rows, total, editing, stats, now: now.getTime(), counts: { all, expiring, expired, indefinite } }
}
