import StructuredData from "@/app/components/StructuredData"
import { artistData as artistSchema } from "@/lib/seo/structured-data"
import { redirectMergedArtist } from "@/lib/artists/mergeRedirect"
import UiText from "@/app/components/UiText"
import { notFound } from "next/navigation"
import { readArtistSongCards } from "@/lib/artists/publicCatalog"
import Link from "next/link"
import LocalizedLink from "@/app/components/LocalizedLink"
import ArtistHeader from "@/app/components/ArtistHeader"
import { getArtistImage } from "@/lib/artistPhotos"
import styles from "@/app/components/ArtistMedia.module.css"
import AdminPageActions from "@/app/components/AdminPageActions"
import { artistContentVersion } from "@/lib/adminContent/server"
import ArtistSongList from "@/app/components/ArtistSongList"
import { BackNavigationTarget } from "@/app/components/BackNavigation"
import { artistIndexHref } from "@/lib/navigation/parent"
import { hasBiographyContent } from "@/lib/biographies/catalog"
import { getPublicArtist } from "@/lib/publicPages"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { routePath } from "@/lib/seo/site"
import Breadcrumbs from "@/app/components/Breadcrumbs"
import { getCategoryLabel } from "@/lib/categories"

export const dynamic = "force-dynamic"
type ArtistProps = { params: Promise<{ category: string; artist: string }> }

export async function generateMetadata({ params }: ArtistProps) {
  const { category, artist } = await params
 
  const artistData = await getPublicArtist(category, artist)
  
  if (!artistData) { await redirectMergedArtist(category, artist, "artist"); notFound() }
  
  return publicPageMetadata(`${artistData.name} – Akordi i tekstovi pesama`, `Repertoar izvođača ${artistData.name}. Izaberi pesmu, pogledaj dostupne akorde, tekst i procenu težine sviranja.`, routePath("pesme", category, artistData.slug), { image: getArtistImage(artistData), shortTitle: `${artistData.name} – Pesme i akordi` })
}

export default async function ArtistPage({ params }: ArtistProps) {
  const { category, artist } = await params

  const artistData = await getPublicArtist(category, artist)

  if (!artistData) { await redirectMergedArtist(category, artist, "artist"); notFound() }
  const songs = await readArtistSongCards(artistData.id)
  const image = getArtistImage(artistData)
  const hasBiography = hasBiographyContent(artistData)
  const hasSongsWithChords = songs.some(song => song.assessment.hasChords)

  return (
    <div className={styles.page}>
      <StructuredData data={{ "@context": "https://schema.org", ...artistSchema(artistData) }} />
      <Breadcrumbs items={[{ name: "Početna", path: "/" }, { name: "Pesme", path: "/pesme" }, { name: getCategoryLabel(category), path: routePath("pesme", category) }, { name: artistData.name, path: routePath("pesme", category, artistData.slug) }]} />
      <BackNavigationTarget pathname={`/pesme/${encodeURIComponent(category)}/${encodeURIComponent(artist)}`} href={artistIndexHref("pesme", category, artistData.name)} />
      <ArtistHeader name={artistData.name} image={image} />
      <AdminPageActions kind="artist" id={artistData.id} name={artistData.name} editHref={`/admin/artists/${encodeURIComponent(artistData.id)}/edit?from=artist`} biography={Boolean(artistData.bio || artistData.bioShort)} version={artistContentVersion(artistData)} />

      {(hasBiography || hasSongsWithChords) && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          {hasBiography && <Link href={`/biografija/${category}/${artistData.slug}`} style={{ color: "#2563eb", fontWeight: 600 }}>
            <UiText text="Pogledaj biografiju" />
          </Link>}
          {hasSongsWithChords && <LocalizedLink href="/akordi" prefetch={false} className="ui-button">
            <UiText text="Dijagrami akorda za gitaru" />
          </LocalizedLink>}
        </div>
      )}

      {songs.length === 0 && <p><UiText text="Nema pesama." /></p>}

      <ArtistSongList category={category} artist={artist} artistId={artistData.id} songs={songs} />
</div>
 
  )
}
