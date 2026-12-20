import "../globals.css"
import "../theme.css"
import "../controls.css"
import Menu from "@/app/components/Menu"
import { Poppins } from "next/font/google"
import type { Metadata, Viewport } from "next"
import Providers from "../providers"
import { THEME_INIT_SCRIPT } from "@/lib/theme"
import { LOCALE_INIT_SCRIPT } from "@/lib/i18n"
import UiText from "@/app/components/UiText"
import MusicWorkspace from "@/app/components/MusicWorkspace"
import Link from "./LocalizedLink"
import HeaderSearch from "@/app/components/HeaderSearch"
import { SITE_NAME, SITE_URL } from "@/lib/seo/site"
import GuideText from "@/app/components/GuideText"
import { Suspense } from "react"
import NavigationFeedback from "@/app/components/PageLoading"
import FooterPartnerAds from "@/app/components/FooterPartnerAds"
import StructuredData from "./StructuredData"
import { organizationData } from "@/lib/seo/structured-data"
import { OFFICIAL_SOCIAL_LINKS } from "@/lib/seo/organization"
import AnalyticsConsent from "./AnalyticsConsent"
import { clarityEnabled } from "@/lib/analytics/clarity-policy"

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
})



export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  title: {
    default: `${SITE_NAME} – Akordi i tekstovi pesama`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Pesme sa akordima, lične plejliste, capo, PDF pesmarice, biografije i diskografije izvođača.",
}
export const viewport: Viewport = { themeColor: "#111111" }
export default function DocumentShell({
  children, locale = "sr",
}: {
  children: React.ReactNode
  locale?: "sr" | "en"
}) {
  const followLabel = locale === "en" ? "Follow GitarAkordi" : "Prati GitarAkordi"
  const analyticsEnabled = clarityEnabled(process.env)
  return (
    <html lang={locale === "en" ? "en" : "sr-Latn"} data-theme="dark" data-language={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + ";" + LOCALE_INIT_SCRIPT }} />
        <StructuredData data={organizationData()} />
      </head>
      <body data-clarity-mask={analyticsEnabled ? "true" : undefined} className={`${poppins.className} m-0 p-0 overflow-x-hidden`}>
        <Providers>
          <Suspense fallback={null}><NavigationFeedback /></Suspense>
          <HeaderSearch />

          {/* HEADER */}
          <header className="site-header relative z-[999999] w-full border-b border-gray-800 flex flex-col py-1">
            <Menu />
          </header>

          {/* CONTENT */}
          <MusicWorkspace><main className="w-full max-w-6xl mx-auto px-4 pb-24">
            {children}
          </main></MusicWorkspace>

          <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-gray-400">
            <nav aria-label={followLabel} className="mb-4 flex flex-wrap items-center gap-x-4 border-t border-[var(--control-line)] pt-2">
              <span className="py-1 text-sm font-medium text-[var(--control-muted)]">{followLabel}</span>
              <ul className="flex flex-wrap items-center gap-x-4">
                {OFFICIAL_SOCIAL_LINKS.map(({ name, href }) => (
                  <li key={name}>
                    <a href={href} className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-[var(--theme-link)] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--control-focus)]">
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <a href="/offline" className="underline underline-offset-2"><UiText text="Pesme bez interneta" /></a>{" · "}
            <Link href="/kontakt" prefetch={false} className="underline underline-offset-2"><UiText text="Kontakt" /></Link>
            {" · "}<Link href="/privatnost" prefetch={false} className="underline underline-offset-2"><GuideText text={{ sr: "Privatnost", en: "Privacy" }} /></Link>
            {analyticsEnabled && <Suspense fallback={null}><AnalyticsConsent /></Suspense>}
            {" · "}<Link href="/brisanje-naloga" prefetch={false} className="underline underline-offset-2"><GuideText text={{ sr: "Brisanje naloga", en: "Account deletion" }} /></Link>
            {" · "}<Link href="/vodici" prefetch={false} className="underline underline-offset-2"><UiText text="Vodiči za gitaru" /></Link>
            {" · "}<Link href="/aplikacija" prefetch={false} className="underline underline-offset-2"><GuideText text={{ sr: "Aplikacija za telefon", en: "Mobile app" }} /></Link>
            {" · "}<Link href="/o-nama" prefetch={false} className="underline underline-offset-2"><UiText text="O nama" /></Link>
            {" · "}<Link href="/prijava-povrede" prefetch={false} className="underline underline-offset-2"><UiText text="Prijava povrede prava" /></Link>
            {" · "}
            <Link prefetch={false} href="/foto-izvori" className="underline underline-offset-2">Fotografije / Photo Credits</Link>
            {" · "}<Link prefetch={false} href="/wiki-izvori" className="underline underline-offset-2">Wikipedia / Sources</Link>
            {" · "}<Link href="/oglasavanje" prefetch={false} className="underline underline-offset-2"><UiText text="Oglašavanje i saradnja" /></Link>
            {process.env.PARTNER_ADS_ENABLED === "1" && <Suspense fallback={null}><FooterPartnerAds /></Suspense>}
          </footer>

        </Providers>
      </body>
    </html>
  )
}
