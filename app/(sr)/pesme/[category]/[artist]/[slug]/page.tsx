import StructuredData from "@/app/components/StructuredData"
import { compositionData } from "@/lib/seo/structured-data"
import { redirectMergedArtist } from "@/lib/artists/mergeRedirect"
import { notFound, redirect } from "next/navigation"
import { headers } from "next/headers"
import { getPublicSong } from "@/lib/publicPages"
import { countSongViewAfterResponse } from "@/lib/songViews"
import { publicPageMetadata } from "@/lib/seo/metadata"
import { songMetadataText } from "@/lib/seo/content"
import { routePath } from "@/lib/seo/site"
import Breadcrumbs from "@/app/components/Breadcrumbs"
import { getCategoryLabel } from "@/lib/categories"
import SongClient from "../../../../../components/SongClient"
import type { Metadata } from "next"
import AdminPageActions from "@/app/components/AdminPageActions"
import { artistPageHref } from "@/lib/adminContent/paths"
import { songReviewVersion } from "@/lib/songReview/server"
import { BackNavigationTarget } from "@/app/components/BackNavigation"
import { playlistReturnHref } from "@/lib/navigation/parent"
import { isFavoriteView } from "@/lib/favorites/model"
import { catalogEntry } from "@/lib/playlists/catalog-model"
import { chordSearchSlug } from "@/lib/playlists/chord-search"
import { performanceHref } from "@/lib/performance/model"
import { listedPerformerArtists, performerArtists, performerHref } from "@/lib/artists/performers"
import { playlistViewerId } from "@/lib/playlists/server"
import { omiljeneId } from "@/lib/playlists/omiljene"
import { getSongSearchReview } from "@/lib/seo/song-search-review-server"
import { songReferenceLinks } from "@/lib/chords/songReferenceLinks"
import { guitarPracticeSectionId, guitarPracticeSongs } from "@/lib/guitarPracticeSongs"
import GuideText from "@/app/components/GuideText"
import LocalizedLink from "@/app/components/LocalizedLink"
import guideStyles from "@/app/components/CatalogGuide.module.css"
import UiText from "@/app/components/UiText"
import PublicPartnerAds from "@/app/components/PublicPartnerAds"
import Link from "next/link"

type Props = {
  params: Promise<{
    category: string
    artist: string
    slug: string
  }>
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}

export async function generateMetadata(
  { params, searchParams }: Props
): Promise<Metadata> {
  const { category, artist, slug } = await params
  const song = await getPublicSong(category, artist, slug)
  if (!song) { await redirectMergedArtist(category, artist, "song", slug, await searchParams); notFound() }
  const review = await getSongSearchReview(song)
  const text = songMetadataText(song, review?.kind === "incomplete")
  const title = review?.kind === "version" ? `${song.title} – ${song.artist.name}: ${review.label.sr.toLowerCase()}` : text.title
  const description = review?.kind === "version" ? `${review.label.sr}. ${text.description}` : text.description
  return { ...publicPageMetadata(title, description, review?.canonicalPath ?? routePath("pesme", category, song.artist.slug, song.slug), { shortTitle: review?.kind === "version" ? undefined : text.shortTitle }), ...(!text.index ? { robots: { index: false, follow: true } } : {}) }
}

export default async function SongPage({ params, searchParams }: Props) {
  const { artist, slug, category } = await params
  const query = await searchParams ?? {}
  const playlist = playlistReturnHref(query.playlist)
  const fromFavorites = isFavoriteView(query, playlist)
  if (fromFavorites) {
    const userId = await playlistViewerId(), id = userId ? await omiljeneId(userId) : null
    if (id) redirect(routePath("pesme", category, artist, slug) + "?playlist=" + encodeURIComponent("/plejliste/" + id) + (query.play === "1" ? "&play=1" : ""))
  }
  const pathname = "/pesme/" + [category, artist, slug].map(encodeURIComponent).join("/")
  const playlistMatch = playlist?.match(/^\/plejliste\/([a-zA-Z0-9_-]+)$/)
  const playablePlaylist = playlistMatch && !catalogEntry(playlistMatch[1]) && !["pesme-koje-znam", "top-user", "generisane", "kategorija", chordSearchSlug].includes(playlistMatch[1]) ? playlistMatch[1] : null

  const song = await getPublicSong(category, artist, slug)

  if (!song) { await redirectMergedArtist(category, artist, "song", slug, query); notFound() }
  const performers = performerArtists(song.performers)
  const listed = listedPerformerArtists(song.performers)
  const fromArtist = typeof query.artist === "string" ? listed.find(artist => artist.id === query.artist) : undefined
  const returnArtist = fromArtist ?? listed[0]
  const returnTo = playlist ?? (fromFavorites ? "/favorite" : returnArtist ? performerHref(returnArtist) : null)
  const contentVersion = songReviewVersion(song)
  const searchReview = await getSongSearchReview(song)
  const showChordReferences = searchReview?.kind !== "incomplete" && searchReview?.kind !== "duplicate"
  const practiceSong = showChordReferences ? guitarPracticeSongs.find(example => example.path === pathname) : undefined
  const chordLinks = showChordReferences ? songReferenceLinks(song.lyrics ?? "", practiceSong?.chords) : []
  countSongViewAfterResponse(song.id, await headers())

  return (
    <>
    <StructuredData data={compositionData(song, searchReview?.canonicalPath ?? pathname)} />
    <Breadcrumbs canonicalPath={searchReview?.canonicalPath ?? undefined} items={[{ name: "Početna", path: "/" }, { name: "Pesme", path: "/pesme" }, { name: getCategoryLabel(category), path: routePath("pesme", category) }, { name: song.artist.name, path: routePath("pesme", category, song.artist.slug) }, { name: song.title, path: routePath("pesme", category, song.artist.slug, song.slug) }]} />
    {returnTo && <BackNavigationTarget pathname={pathname} href={returnTo} />}
    {searchReview?.kind === "incomplete" && <aside aria-label="Napomena o zapisu pesme" className="my-4 rounded-lg border border-amber-500/50 p-4 leading-relaxed">
      <p><UiText text="Ovaj zapis pesme je nepotpun." /></p>
      {searchReview.alternativePath && <Link href={searchReview.alternativePath} prefetch={false} className="inline-block py-2 underline underline-offset-2"><UiText text="Otvori potpuniji zapis ove pesme" /></Link>}
    </aside>}
    {searchReview?.kind === "transposed" && searchReview.alternativePath && (
      <p className="my-4 leading-relaxed">
        <GuideText text={{ sr: "Ovo je verzija u drugom tonalitetu.", en: "This version uses a different key." }} />{" "}
        <Link href={searchReview.alternativePath} prefetch={false} className="underline underline-offset-2">
          <GuideText text={{ sr: "Otvori drugi tonalitet", en: "Open the other key" }} />
        </Link>
      </p>
    )}
    {searchReview?.kind === "version" && (
      <aside aria-label="Varijante zapisa pesme" className="my-4 leading-relaxed">
        <p><GuideText text={searchReview.label} /></p>
        <Link href={searchReview.alternativePath} prefetch={false} className="underline underline-offset-2">
          <GuideText text={{
            sr: `Druga verzija – ${searchReview.alternativeLabel.sr.toLowerCase()}`,
            en: `Other version – ${searchReview.alternativeLabel.en.toLowerCase()}`,
          }} />
        </Link>
      </aside>
    )}
    <SongClient
      key={song.id + (fromFavorites ? ":favorite" : ":original") + (query.play === "1" ? ":play" : "")}
      fromFavorites={fromFavorites}
      startPerformance={query.play === "1"}
      songVersion={contentVersion}
      sharePath={routePath("pesme", category, song.artist.slug, song.slug)}
      performanceHref={playablePlaylist ? performanceHref(playablePlaylist, song.id) : undefined}
      playlistId={playablePlaylist ?? undefined}
      chordReferences={chordLinks.length > 0 ? (
        <div className={guideStyles.links} data-song-chord-references>
          {chordLinks.map(({ chord, href }) => <LocalizedLink key={href} href={href} prefetch={false}>{chord}</LocalizedLink>)}
          {practiceSong ? (
            <LocalizedLink href={`/akordi#${guitarPracticeSectionId}`} prefetch={false}>
              <GuideText text={{ sr: "Akordi za gitaru i pesme za vežbanje", en: "Guitar chords and practice songs" }} />
            </LocalizedLink>
          ) : (
            <LocalizedLink href="/akordi#tabela-akorda" prefetch={false}>
              <GuideText text={{ sr: "Tabela osnovnih akorda za gitaru", en: "Basic guitar chord chart" }} />
            </LocalizedLink>
          )}
        </div>
      ) : undefined}
      adminTools={<AdminPageActions kind="song" id={song.id} name={song.title} songVersion={contentVersion} editHref={`/admin/songs/${encodeURIComponent(song.id)}/edit?from=song`} afterDelete={artistPageHref(song.artist)} />}
      song={{
        id: song.id,
        title: song.title,
        artist: song.artist.name,
        lyrics: song.lyrics ?? undefined,
        category: song.artist.category ?? undefined,
        artistSlug: song.artist.slug,
        performers,
        tutorial: song.tutorial,
      }}
      /*media={media}*/
    />
    {!playlist && !fromFavorites && query.play !== "1" && <PublicPartnerAds position="SONG_BOTTOM" />}
    </>
  )
}
