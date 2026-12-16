// Path pagination preserves ISR eligibility in Next 15.
export const CREDITS_PAGE_SIZE = 40
export const creditsPagePath = (base: string, page: number) => page === 1 ? base : `${base}/strana/${page}`
export const artistCreditPath = (base: string, id: string) => `${base}/izvodjac/${encodeURIComponent(id)}`
export function creditsPageNumber(value: string) {
  return /^[1-9]\d{0,5}$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null
}
export function creditsSlice<T>(rows: readonly T[], page: number) {
  const pages = Math.max(1, Math.ceil(rows.length / CREDITS_PAGE_SIZE))
  if (!Number.isInteger(page) || page < 1 || page > pages) return null
  return { rows: rows.slice((page - 1) * CREDITS_PAGE_SIZE, page * CREDITS_PAGE_SIZE), page, pages }
}
