# Personal playlist order

The `/profile/plejliste` catalog supports drag handles (pointer/touch and keyboard) and up/down buttons. Changes save automatically for the authenticated owner. Search disables reordering until cleared, so hidden playlists cannot accidentally be moved. Song order inside a playlist is independent.

Before deploying the generated Prisma client, apply the additive nullable `Playlist.position` column:

```sh
node scripts/setup-personal-playlist-order.cjs
node scripts/check-personal-playlist-order-db.cjs
node scripts/setup-personal-playlist-order.cjs --apply
```

Setup is read-only unless `--apply` is supplied, uses verified TLS with the existing database helper, and aborts if an existing column has an unexpected definition. `--ca` may be supplied to setup; both scripts accept the existing `ARTIST_IMAGES_CA` environment variable. The database check runs against temporary tables and rolls back.

Existing playlists retain newest-first order until rearranged. New playlists appear first, followed by saved positions. Both the profile page and `/api/playlist` use this order, including playlist pickers. Public catalogs retain their existing sort.

`PUT /api/playlist/catalog-order` requires the previous complete ID order and its requested permutation. It rejects stale orders, cross-origin requests, invalid IDs, inactive accounts and other owners' lists. A serializable transaction rechecks the account and current order before a parameterized owner-scoped update; an already-applied request is idempotent. Playlist content and public/private settings are unchanged. Client failures restore the previous displayed order and refresh server data.

Regression tests: `node --test scripts/test-playlists.cjs scripts/test-music.cjs`.
