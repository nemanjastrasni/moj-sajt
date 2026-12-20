// Official artwork shared with the site's approved header/PDF branding.
export const ORGANIZATION_LOGO_PATH = "/brand/gitarakordi-guitar.svg"
export const ORGANIZATION_DESCRIPTION = "Akordi za gitaru i tekstovi zabavnih, narodnih i stranih pesama. Pronađi pesmu, promeni tonalitet i sačuvaj svoj repertoar u plejlisti."

// Official profile URLs confirmed by the site owner on 2026-12-16.
// OAuth and share links must never be used as sameAs.
export const OFFICIAL_SOCIAL_LINKS = [
  { name: "Instagram", href: "https://www.instagram.com/gitarakordi/" },
  { name: "Facebook", href: "https://www.facebook.com/gitarakordi/" },
  { name: "TikTok", href: "https://www.tiktok.com/@gitarakordi" },
] as const

export const OFFICIAL_SOCIAL_PROFILES: readonly string[] = OFFICIAL_SOCIAL_LINKS.map(({ href }) => href)
