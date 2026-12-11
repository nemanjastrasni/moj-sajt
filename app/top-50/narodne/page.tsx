import { publicPageMetadata } from "@/lib/seo/metadata"
import { readTopSongs } from "@/lib/topSongsServer"
import PublicCatalogSongLink from "@/app/components/PublicCatalogSongLink"
import UiText from "@/app/components/UiText"
import { playlistSongHref } from "@/lib/navigation/parent"

export const dynamic = "force-dynamic"

export const metadata = publicPageMetadata("Top 50 narodnih pesama sa akordima", "Izbor 50 narodnih pesama prema broju pregleda na sajtu GitarAkordi. Akordi i tekstovi za gitaru.", "/top-50/narodne")

export default async function Page() {
  const songs = await readTopSongs("narodne")

  return (
    <div style={{ padding: "40px" }}>
      <h1 style={{ fontSize: "28px", marginBottom: "30px" }}>
        <UiText text="Top 50 narodnih" />
      </h1>

      {songs.map((song) => (
        <PublicCatalogSongLink
          key={song.id}
          hrefWithContext={playlistSongHref(song, "/top-50/narodne")}
          className="block py-2 border-b border-gray-800"
        >
          <span className="text-gray-400">
            {song.artist?.name}
          </span>{" "}
          <span className="text-white">
            - {song.title}
          </span>
        </PublicCatalogSongLink>
      ))}
    </div>
  )
}
