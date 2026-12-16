import { createHash } from "node:crypto"
import Link from "next/link"
import CreditsPagination from "./CreditsPagination"
import LegacyCreditAnchor from "./LegacyCreditAnchor"
import { artistCreditPath, creditsPagePath } from "@/lib/seo/credits"
import { webPageData } from "@/lib/seo/structured-data"
import StructuredData from "./StructuredData"
import manifest from "@/public/artist-photos/manifest.json"
const checksum = createHash("sha256").update(JSON.stringify(manifest)).digest("hex")

export default function PhotoCredits({ photos, page = 1, pages = 1, pagePath }: { photos: typeof manifest.photos; page?: number; pages?: number; pagePath?: string }) {
  return (
    <section className="mx-auto max-w-3xl py-10" data-artist-photo-manifest={checksum}>
      <StructuredData data={webPageData("Izvori fotografija", pagePath ?? creditsPagePath("/foto-izvori", page))} />
      <LegacyCreditAnchor base="/foto-izvori" />
      <CreditsPagination base="/foto-izvori" page={page} pages={pages} />
      <h1 className="mb-8 text-2xl font-bold">Fotografije / Photo Credits</h1>
      <div className="divide-y divide-gray-700">
        {photos.map(photo => (
          <article key={photo.artistId} id={photo.artistId} className="py-6 scroll-mt-6 break-words">
            <h2 className="mb-2 text-lg font-semibold"><Link prefetch={false} href={artistCreditPath("/foto-izvori", photo.artistId)}>{photo.artistName}</Link></h2>
            <p>{photo.title}</p>
            <p>Photo: {photo.author}</p>
            {photo.credit && <p className="text-sm">{photo.credit}</p>}
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              <a href={photo.source} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">{new URL(photo.source).hostname.endsWith(".wikipedia.org") ? "Wikipedia" : "Wikimedia Commons"}</a>
              {photo.licenseUrl ? (
                <a href={photo.licenseUrl} target="_blank" rel="license noopener noreferrer" className="text-blue-500 underline">{photo.license}</a>
              ) : <span>{photo.license}</span>}
            </p>
            <p className="mt-2 text-sm text-gray-400">{photo.changes}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
