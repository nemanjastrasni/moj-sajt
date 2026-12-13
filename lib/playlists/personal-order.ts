import type { Prisma } from "@prisma/client"

// New playlists appear first; existing playlists keep their saved relative order.
export const personalPlaylistOrder: Prisma.PlaylistOrderByWithRelationInput[] = [
  { position: { sort: "asc", nulls: "first" } }, { createdAt: "desc" }, { id: "asc" },
]
