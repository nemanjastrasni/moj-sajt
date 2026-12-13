import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"
import { adStorageReady } from "@/lib/partnerAds/images"
import { adTokensAvailable } from "@/lib/partnerAds/tokens"
import { publicAdsEnabled } from "@/lib/partnerAds/config"
import { adImageUrls, adPageSize, readAdminAds } from "@/lib/partnerAds/server"
import { adCooperations, adFormats, adIdPattern, adLocalDate, adPositions, readAdMedia } from "@/lib/partnerAds/model"
import { adExpiryFilter, adExpiryFilters, adExpiryInfo, type AdExpiryFilter } from "@/lib/partnerAds/expiry"
import AdForm, { type AdDraft } from "./AdForm"
import AdRowActions from "./AdRowActions"
import AdRefreshButton from "./AdRefreshButton"
import AdCampaignActionsProvider from "./AdCampaignActionsProvider"
import styles from "./AdminAds.module.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Reklame i partneri", robots: { index: false, follow: false } }

const numberFormat = new Intl.NumberFormat("sr-Latn-RS")
const selection = (input: string | string[] | undefined) => typeof input === "string" ? input : ""

export default async function AdminAdsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams
  const archive = query.archive === "1"
  const filter = archive ? "all" : adExpiryFilter(query.filter)
  const requestedPage = Number(selection(query.page) || "1")
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10000 ? requestedPage : 1
  const days = query.days === "7" ? 7 : query.days === "90" ? 90 : 30
  const edit = selection(query.edit)
  const result = await readAdminAds({ archived: archive, page, days, filter, edit: adIdPattern.test(edit) ? edit : null }).catch(() => null)
  function href(options: { page?: number; archive?: boolean; days?: number; edit?: string; fresh?: boolean; filter?: AdExpiryFilter } = {}) {
    const params = new URLSearchParams({ days: String(options.days ?? days) })
    if (options.archive ?? archive) params.set("archive", "1")
    const nextFilter = options.filter ?? filter
    if (!(options.archive ?? archive) && nextFilter !== "all") params.set("filter", nextFilter)
    if (options.page && options.page > 1) params.set("page", String(options.page))
    if (options.edit) params.set("edit", options.edit)
    if (options.fresh) params.set("new", "1")
    return "/admin/ads?" + params
  }
  const imageUpload = adStorageReady() && adTokensAvailable()
  return <section className="admin-page">
    <div className="admin-heading">
      <h1>Reklame i partneri</h1>
      <div className="admin-row-actions"><AdRefreshButton />{result && <Link className="ui-button ui-button-primary" href={href({ fresh: true, archive: false, filter: "all" }) + "#ad-editor"} prefetch={false}><Plus aria-hidden="true" /> Nova reklama</Link>}</div>
    </div>
    <p className="admin-muted">Upravljaj direktnim promocijama i pregledaj zbir prikaza i klikova po poziciji.</p>
    {!publicAdsEnabled() && <p className="admin-muted">Javni prikaz reklama je isključen za ovo okruženje.</p>}
    {!adTokensAvailable() && <p className="admin-muted">Merenje novih prikaza i klikova nije podešeno.</p>}
    {!result ? <p role="alert">Kampanje trenutno nisu dostupne. Proveri da li su tabele pripremljene i da li je baza dostupna.</p> : <>
      {!!edit && !result.editing && !archive && <p role="alert">Kampanja za uređivanje nije pronađena.</p>}
      {!archive && (result.editing || query.new === "1") && (() => {
        const ad = result.editing
        const initial: AdDraft | null = ad && {
          id: ad.id, version: ad.version, advertiser: ad.advertiser, title: ad.title, description: ad.description,
          destinationUrl: ad.destinationUrl, buttonText: ad.buttonText, format: ad.format, cooperation: ad.cooperation,
          image: adImageUrls(readAdMedia(ad.media)), imageAlt: ad.imageAlt, startsAt: adLocalDate(ad.startsAt),
          endsAt: adLocalDate(ad.endsAt), active: ad.active, notes: ad.notes, placements: ad.placements,
        }
        return <AdForm key={ad ? ad.id + ":" + ad.version : "new"} ad={initial} imageUpload={imageUpload} />
      })()}
      <div className="admin-row-actions my-4" aria-label="Status kampanja">
        <Link href={href({ archive: false })} prefetch={false} className={archive ? "ui-button" : "ui-button ui-button-primary"} aria-current={!archive ? "page" : undefined}>Kampanje</Link>
        <Link href={href({ archive: true })} prefetch={false} className={archive ? "ui-button ui-button-primary" : "ui-button"} aria-current={archive ? "page" : undefined}>Arhiva</Link>
      </div>
      {!archive && <>
        <nav className="admin-row-actions my-4" aria-label="Istek kampanja">
          {(Object.keys(adExpiryFilters) as AdExpiryFilter[]).map(value => <Link key={value} href={href({ filter: value })} prefetch={false}
            className={filter === value ? "ui-button ui-button-primary" : "ui-button"} aria-current={filter === value ? "page" : undefined}>
            {adExpiryFilters[value]} ({result.counts[value]})
          </Link>)}
        </nav>
        {filter === "expiring" && <p className="admin-muted">Rok ističe danas ili u narednih 7 dana, po vremenu Srbije. Uključene su i neaktivne i zakazane kampanje; najbliži istek je prvi.</p>}
        {filter === "expired" && <p className="admin-muted">Kampanje kojima je istekao rok. Obnovi trajanje da bi ponovo mogle da se prikazuju.</p>}
      </>}
      <div className="admin-row-actions my-4" aria-label="Period statistike">
        {[7, 30, 90].map(period => <Link key={period} className={period === days ? "ui-button ui-button-primary" : "ui-button"}
          href={href({ days: period, page })} aria-current={period === days ? "page" : undefined} prefetch={false}>{period} dana</Link>)}
      </div>
      <p className="admin-muted mb-3">Dugmad 7, 30 i 90 dana biraju period statistike, ne trajanje oglasa. Trajanje podešavaš poljima Početak i Kraj. Prikazi i klikovi su procene; podaci se upisuju zbirno i prikazuju po UTC danima.</p>
      <AdCampaignActionsProvider>
      {result.rows.length === 0 ? <p>{archive ? "Nema arhiviranih reklama." : filter === "all" ? "Nema kampanja za prikaz." : "Nema kampanja za izabrani filter."}</p> :
        <div className="admin-table-scroll" tabIndex={0}>
          <table className={`admin-table ${styles.table}`}>
            <thead><tr><th scope="col">Reklama</th><th scope="col">Pozicije i raspored</th><th scope="col">Statistika</th><th scope="col">Radnje</th></tr></thead>
            <tbody>{result.rows.map(ad => {
              const stats = result.stats.filter(row => row.adId === ad.id)
              const impressions = stats.reduce((sum, row) => sum + (row._sum.impressions ?? BigInt(0)), BigInt(0))
              const clicks = stats.reduce((sum, row) => sum + (row._sum.clicks ?? BigInt(0)), BigInt(0))
              const state = ad.archivedAt ? "Arhivirana" : !ad.active ? "Neaktivna"
                : ad.endsAt && ad.endsAt.getTime() <= result.now ? "Istekla"
                  : ad.startsAt && ad.startsAt.getTime() > result.now ? "Zakazana" : "Aktivna"
              const expiry = adExpiryInfo(ad.endsAt, new Date(result.now))
              return <tr key={ad.id}>
                <td>
                  <strong>{ad.title}</strong>
                  <small>{ad.advertiser}</small>
                  <small>{adCooperations[ad.cooperation]} · {adFormats[ad.format]}</small>
                  <span>{state}</span>
                  <p className={styles.expiry} data-kind={expiry.kind}>{expiry.text}</p>
                  {ad.startsAt && <small>Početak: <time dateTime={ad.startsAt.toISOString()}>{adLocalDate(ad.startsAt).replace("T", " ")}</time></small>}
                  {ad.endsAt && <small>Kraj: <time dateTime={ad.endsAt.toISOString()}>{adLocalDate(ad.endsAt).replace("T", " ")}</time> (Srbija)</small>}
                </td>
                <td>
                  <ul>{ad.placements.map(place => <li key={place.position}>{adPositions[place.position].label}
                    <small>Prioritet {place.priority} · Redosled {place.sortOrder}</small>
                  </li>)}</ul>
                </td>
                <td>
                  <p>{numberFormat.format(impressions)} prikaza</p><p>{numberFormat.format(clicks)} klikova</p>
                  {stats.length > 0 && <details>
                    <summary>Po pozicijama</summary>
                    <ul>{stats.map(row => <li key={row.position}>{adPositions[row.position].label}<small>
                      {numberFormat.format(row._sum.impressions ?? BigInt(0))} prikaza · {numberFormat.format(row._sum.clicks ?? BigInt(0))} klikova
                    </small></li>)}</ul>
                  </details>}
                </td>
                <td>
                  {!ad.archivedAt && <div className="admin-row-actions">
                    <Link href={href({ page, edit: ad.id }) + "#ad-editor"} prefetch={false} className="ui-button">Uredi</Link>
                    <AdRowActions ad={{ id: ad.id, version: ad.version, active: ad.active, title: ad.title, startsAt: ad.startsAt?.toISOString() ?? null, endsAt: ad.endsAt?.toISOString() ?? null, expired: expiry.kind === "expired" }} />
                  </div>}
                  {ad.notes && <details><summary>Interne napomene</summary><p className="whitespace-pre-wrap">{ad.notes}</p></details>}
                </td>
              </tr>
            })}</tbody>
          </table>
        </div>}
      <div className="admin-row-actions my-4">
        {page > 1 && <Link className="ui-button" href={href({ page: page - 1 })} prefetch={false}>Prethodna</Link>}
        {page * adPageSize < result.total && <Link className="ui-button" href={href({ page: page + 1 })} prefetch={false}>Sledeća</Link>}
      </div>
      </AdCampaignActionsProvider>
    </>}
  </section>
}
