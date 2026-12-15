# New imported artists: second batch, 2026-12-15

Continues the first 31-artist enrichment with the next 30 previously blank imported profiles, prioritized by song count. The first batch and existing populated profiles are preserved.

## Database additions

- 30 concise biographies in Serbian Latin, adapted from revision-pinned Wikipedia sources with source history and license credits.
- 26 selected studio discographies with 298 album entries; these are selected lists, not a claim of exhaustive coverage.
- Content and exact source hashes stored together in `ArtistWikiProfile` using the existing guarded updater, with a pre-write backup, identity/content guards and deployed database-credit UI verification.

Artists: Beautiful South, Bruce Springsteen, Joni Mitchell, Madness, Morrissey, Nickelback, Paolo Nutini, Pink, Sex Pistols, Shania Twain, Simon & Garfunkel, The Frames, The Kaiser Chiefs, The Magic Numbers, The Mamas and The Papas, Wings, Woody Guthrie, Alicia Keys, Badfinger, Bell X1, Burt Bacharach, Cat Stevens, Dido, Joan Armatrading, Joe Jackson, Mary Black, Prince, Randy Travis, Regina Spektor and Scouting for Girls.

Three names needed explicit repertoire review: Madness (British ska band), Joe Jackson (British singer-songwriter) and Mary Black (Irish singer). Unrelated namesakes were excluded; the artist rows were not renamed or merged.

Review removed predecessor/side-project releases from Kaiser Chiefs, Badfinger and Madness lists, and selected compilation/reissue entries elsewhere. Two Badfinger album years were recovered from the pinned table's shared year cells. Mary Black's debut release year was corrected to 1983 using her [official album page](https://www.mary-black.net/album.php?id=1). Recent releases were checked against artist/label pages, including [Nickelback](https://nickelback.com/pages/euts), [Morrissey](https://www.morrisseycentral.com/messagesfrommorrissey/476791-make-up-is-a-lie), [Shania Twain's label](https://www.universalmusic.ca/2026/10/09/shania-twain-releases-deluxe-edition-of-acclaimed-seventh-studio-album-little-miss-twain-the-places-ill-go/), [Bell X1](https://bellx1.bandcamp.com/album/good-bones) and [Randy Travis's label](https://www.warnerrecordsnashville.com/news/randy-travis-releases-first-album-original-material-18-years-same-old-way-9096).

The Frames, Woody Guthrie, Burt Bacharach and Cat Stevens discographies remain on hold because available extracted lists need further release-type review. Their biographies were added.

## Prepared photos: deployment required

25 additional licensed photos, attribution entries and responsive thumbnails are prepared locally. Deploy `public/artist-photos/`, its manifest and `lib/artist-image-variants.json` together. The existing full-identity manifest fallback shows photos after deployment; no extra database image update is required.

Five photos remain on hold: Beautiful South (dark source), Bell X1 (no suitable proposed photo), Joan Armatrading (quality/license review), Alicia Keys and Wings (restriction metadata rejected by the existing preparation rules). These holds do not imply that all other photos of those artists are unavailable or unusable.

The maintenance reports and transaction backup remain ignored in `reports/artist-wiki/new-artists-batch2-2026-12-15/`; photo discovery/staging is in `reports/artist-images/new-artists-batch2-2026-12-15/`. The earlier first-batch `reports/new-artists-*` directories are now also ignored, preventing accidental inclusion of local snapshots or backups in Git.

Verification: fresh full-Artist comparison and source-hash checks; public Bruce Springsteen, Joni Mitchell and Joe Jackson biography pages returned HTTP 200 with the new text, albums and matching source revisions. Asset/provenance checks cover original checksums, genuine thumbnail sizes and the identity-bound photo fallback. No application logic, song text or category changes were made.
