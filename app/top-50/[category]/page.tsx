import { notFound } from "next/navigation"
import { isPublicCategory } from "@/lib/seo/site"
import Link from "next/link"
import { readTopSongs } from "@/lib/topSongsServer"
import { playlistSongHref } from "@/lib/navigation/parent"
import PublicCatalogSongLink from "@/app/components/PublicCatalogSongLink"

export default async function Top50Page({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category } = await params
  if (!isPublicCategory(category)) notFound()

  const titleMap: Record<string, string> = {
    domace: "Top 50 Zabavnih",
    strane: "Top 50 Stranih",
    narodne: "Top 50 Narodnih",
  }

  const songs = await readTopSongs(category)

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 text-white">
      <Link
        href="/plejliste"
        className="inline-block mb-8 px-4 py-2 rounded-full border border-gray-700 hover:bg-gray-800"
      >
        ← Nazad
      </Link>

      <h1 className="text-4xl font-bold mb-10">
        {titleMap[category] || "Top 50"}
      </h1>

      <div className="space-y-4">
        {songs.map((song) => (
          <PublicCatalogSongLink
            key={song.id}
            hrefWithContext={playlistSongHref(song, "/top-50/" + encodeURIComponent(category))}
            className="block border-b border-gray-800 pb-3 hover:text-yellow-400 transition"
          >
            {song.artist.name} — {song.title}
          </PublicCatalogSongLink>
        ))}
      </div>
    </div>
  )
}
