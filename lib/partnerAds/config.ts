import "server-only"

export const adsTag = "partner-ads"
export const adCacheSeconds = 60
export const adImageUploadLimit = 2 * 1024 * 1024

export function publicAdsEnabled() { return process.env.PARTNER_ADS_ENABLED === "1" }

export function adStorageOrigin() {
  const value = process.env.PARTNER_ADS_STORAGE_URL?.trim().replace(/\/$/, "")
  return value && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(value) ? value : null
}

export function adStorageKey() { return process.env.PARTNER_ADS_STORAGE_SERVICE_ROLE_KEY?.trim() || null }
export const adBucket = "partner-ads"

export function adStorageObjectPath(key: string, publicObject = false) {
  return `/storage/v1/object/${publicObject ? "public/" : ""}${adBucket}/${key}`
}
