import "server-only"
import { createHash } from "node:crypto"
import sharp from "sharp"
import { AdError, type AdFormat, type AdMedia, type AdVariant } from "./model"
import { adImageUploadLimit, adStorageKey, adStorageObjectPath, adStorageOrigin } from "./config"

const maxPixels = 16_000_000
const qualities = [82, 72, 60, 48, 36]

export async function readAdImage(request: Request) {
  if (Number(request.headers.get("content-length")) > adImageUploadLimit) throw new AdError(413, "Slika mora biti manja od 2 MiB.")
  const body = request.body?.getReader()
  if (!body) throw new AdError(400, "Izaberi sliku.")
  const buffers: Uint8Array[] = []
  let length = 0
  try {
    for (;;) {
      const { done, value } = await body.read()
      if (done) break
      length += value.byteLength
      if (length > adImageUploadLimit) {
        await body.cancel()
        throw new AdError(413, "Slika mora biti manja od 2 MiB.")
      }
      buffers.push(value)
    }
  } finally { body.releaseLock() }
  if (!length) throw new AdError(400, "Izaberi sliku.")
  return Buffer.concat(buffers, length)
}

type OptimizedVariant = { bytes: Buffer; variant: AdVariant }

async function optimizeVariant(input: Buffer, size: number, budget: number): Promise<OptimizedVariant> {
  const resized = sharp(input, { limitInputPixels: maxPixels, failOn: "warning" }).rotate()
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
  for (const quality of qualities) {
    const { data, info } = await resized.clone().webp({ quality, effort: 3, alphaQuality: 75 }).toBuffer({ resolveWithObject: true })
    if (data.length <= budget) {
      const key = createHash("sha256").update(data).digest("hex") + ".webp"
      return { bytes: data, variant: { key, width: info.width, height: info.height } }
    }
  }
  throw new AdError(422, "Slika je i posle kompresije prevelika. Probaj jednostavniji logo ili manju sliku.")
}

export async function optimizeAdImage(input: Buffer, kind: Exclude<AdFormat, "TEXT">) {
  try {
    const image = await sharp(input, { limitInputPixels: maxPixels, failOn: "warning" }).metadata()
    if (!image.width || !image.height || image.width * image.height > maxPixels
      || !["jpeg", "png", "webp"].includes(image.format ?? "") || (image.pages ?? 1) > 1) {
      throw new AdError(415, "Otpremi jednu JPEG, PNG ili WebP sliku bez animacije.")
    }
    const small = await optimizeVariant(input, kind === "LOGO" ? 160 : 480, kind === "LOGO" ? 25 * 1024 : 50 * 1024)
    const large = await optimizeVariant(input, kind === "LOGO" ? 320 : 960, kind === "LOGO" ? 25 * 1024 : 100 * 1024)
    return { small, large }
  } catch (error) {
    if (error instanceof AdError) throw error
    throw new AdError(415, "Slika nije ispravna ili prelazi ograničenje dimenzija.")
  }
}

export function adStorageReady() { return Boolean(adStorageOrigin() && adStorageKey()) }

export async function storeAdImage(input: Buffer, kind: Exclude<AdFormat, "TEXT">): Promise<AdMedia> {
  const origin = adStorageOrigin()
  const key = adStorageKey()
  if (!origin || !key) throw new AdError(503, "Skladište reklamnih slika još nije podešeno.")
  const { small, large } = await optimizeAdImage(input, kind)
  const unique = small.variant.key === large.variant.key ? [small] : [small, large]
  for (const file of unique) {
    const bytes = new Uint8Array(file.bytes)
    const payload = new FormData()
    payload.set("cacheControl", "31536000")
    payload.set("", new Blob([bytes], { type: "image/webp" }), file.variant.key)
    const result = await fetch(origin + adStorageObjectPath(file.variant.key), {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, apikey: key, "x-upsert": "false" },
      body: payload,
      signal: AbortSignal.timeout(12_000),
      redirect: "error",
      cache: "no-store",
    })
    if (!result.ok) {
      const error = await result.json().catch(() => null) as { code?: string; error?: string } | null
      if (error?.code !== "ResourceAlreadyExists" && error?.code !== "KeyAlreadyExists"
        && error?.error !== "Duplicate") throw new AdError(503, "Slika trenutno ne može da se sačuva. Pokušaj ponovo.")
    } else {
      await result.body?.cancel()
    }
  }
  return { kind, small: small.variant, large: large.variant }
}
