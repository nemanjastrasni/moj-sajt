# New imported artists: reviewed additions, 2026-12-15

The GuitarSongs import added 315 artists with empty biographies, discographies and images. This first enrichment batch covers the 31 new artists with at least five songs, rather than modifying existing populated profiles.

## Published database content

- 31 concise, reviewed biographies in Serbian Latin.
- 26 selected studio-album discographies containing 313 entries. These lists are not presented as exhaustive discographies.
- 31 identity-bound `ArtistWikiProfile` records with revision-pinned Wikipedia sources, contributor history, license and exact content hashes, committed with the content.

Existing source tooling confirmed musical identities against Wikidata. A manual content review replaced outdated totals and incorrect first-album claims with concise biographies, excluded former-band albums and film lists, and compared separate discography articles. Elton John and Avril Lavigne's separate discography articles were manually identity-checked because their Wikidata relationships did not satisfy automatic discovery. White Ladder uses its first release year, 1998; Yankee Hotel Foxtrot uses its commercial release year, 2002, corroborated by the artist/distributor and Nonesuch respectively.

The deployed database-backed source-credit UI was verified before applying. The existing guarded bulk updater made 57 field changes with zero skipped writes and a pre-write backup. A fresh comparison of all 1,498 artists confirmed only the planned bio/discography changes, matching source hashes for all 31 profiles, unchanged remaining 1,467 artists and 13,097 songs still present. No photo database fields were changed.

Artists: Elvis Costello, Christy Moore, Talking Heads, Lou Reed, The Band, Jonathan Richman, David Gray, The Smiths, Rod Stewart, Sheryl Crow, Counting Crows, Elton John, The Fratellis, Stereophonics, Norah Jones, The Corrs, Travis, The Who, The Shins, Wilco, KT Tunstall, Blur, The Police, Avril Lavigne, Ben Folds, The Pogues, Ryan Adams, T. Rex, Rory Gallagher, Randy Newman and Alanis Morissette.

Discographies for Christy Moore, Jonathan Richman, Ryan Adams, T. Rex and Rory Gallagher remain empty pending further release-type review. Ambiguous and mixed lists were not assigned invented types.

## Prepared photos: deploy required

25 reviewed photos and credits were added to `public/artist-photos/manifest.json`, together with optimized originals and responsive variants referenced by `lib/artist-image-variants.json`. Originals total 2,238,488 bytes; the smallest avatar variants total 39,998 bytes. Existing assets and credits remain intact.

These photos are **prepared locally, not yet deployed**. The existing identity-bound `getArtistImage` manifest fallback will show them after code/assets deployment; a separate database photo update is not required for display. Deploy all assets, the photo manifest and responsive index together. Do not run the photo database publisher before its deployed-asset checks pass.

Photos held for additional review: Christy Moore (source quality/format); Norah Jones and The Who (restriction metadata rejected by the current conservative preparation tool); Blur and The Corrs (composite-image attribution); T. Rex (selected image depicts the frontman rather than the group).

Verification: 66 existing artist-image, responsive-image, biography-provenance and Wikipedia-enrichment tests passed, including actual local photo checksums and thumbnail dimensions. No application logic changed.

Local ignored evidence and backups: `reports/new-artists-2026-12-15/` (reviewed plan, pinned source proposals, photo discovery, transaction backup and application result). The external task output includes a per-artist source list and a fresh database verification report. Never restore the full backup over subsequent edits without comparison.
