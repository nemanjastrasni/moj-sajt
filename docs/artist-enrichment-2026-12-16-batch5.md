# New imported artists: fifth batch, 60 profiles, 2026-12-16

Added 60 concise Serbian Latin biographies and 46 selected studio discographies containing 388 album entries to the live database. Exact revision links, contributor history, license metadata and content hashes are stored with the content in `ArtistWikiProfile`. These are selected lists, not exhaustive discographies.

The guarded updater created a pre-write backup and applied 106 field updates with zero skipped writes. It preserved all other 1,438 artist records. Names, slugs, categories, existing photographs, membership fields and song content were not changed. Catalog totals remain 1,498 artists and 13,097 songs. Cumulative biography coverage among the 315 newly imported artists is now 211; 104 remain without biographies.

## Review decisions

Ambiguous names and spelling variants were checked against imported song titles and canonical musical identities. Chumbawumba was matched to Chumbawamba through Tubthumping, Eddie & the Hotrods to Eddie and the Hot Rods through Do Anything You Wanna Do, and Flaming Lips to The Flaming Lips through Yoshimi Battles the Pink Robots. Their database names were preserved. James Morrison was matched to the singer of You Give Me Something, and Mew to the Danish band associated with Symmetry.

Four originally selected profiles remain outside this batch: Bruce Hornsby and the Range, Dave Matthews, Frank & Nancy Sinatra, and Gary Lightbody & Lisa Hannigan. Band/solo scope and joint-performance credits need dedicated source review; a solo performer's identity and catalog were not substituted for a duet or band. Mew, the Left Banke, Paul McCartney and Train were included instead.

Album review removed Love Sculpture and Rockpile group releases from Dave Edmunds' solo selection, Xanadu from ELO's studio selection, earlier Kilburn and the High Roads records from Ian Dury, uncertain Nilsson entries, selected Herman's Hermits regional/soundtrack/reissue entries, Eddie and the Hot Rods' anniversary rerecording, and a duplicate Christmas release from James Taylor. Eva Cassidy's mixed posthumous archive collections were held for release-type review rather than all classified as studio albums.

Housemartins' two and Cherry Ghost's three studio titles and dates were explicitly checked against pinned article prose. Ten selected Paul McCartney solo album titles and dates were checked against the pinned discography table; Beatles, Wings and joint-project albums were omitted. Train's main article was used for its studio list because the separately extracted discography gave a conflicting debut date. Mr. Love Pants was corrected to 1998 using [Official Charts](https://www.officialcharts.com/albums/ian-dury-and-the-blockheads-mr-love-pants/).

Recent releases were corroborated with artist/label sources: [Buzzcocks](https://www.buzzcocks.com/), [Graham Coxon's store](https://grahamcoxon.tmstor.es/product/castle-park), [James Blunt](https://jamesblunt.com/), [Fuel](https://fuelofficial.bandcamp.com/album/pendulum) and [Train's official video description](https://www.youtube.com/watch?v=By8N_opptzg).

Fourteen discographies remain pending: Chad Kroeger, Cockney Rebel, Colin Hay, Declan O'Rourke, Dolores O'Riordan, Dominic Behan, Donna the Buffalo, Dr. Hook, Edwin Starr, Eva Cassidy, Gordon Haskell, Hoagy Carmichael, Jerry Jeff Walker and the Left Banke. Their biographies were added.

## Photos and deployment

Prepared 44 licensed photographs and credit records in `public/artist-photos/`, plus responsive variants referenced by `lib/artist-image-variants.json`. The new originals total 3,529,834 bytes; their smallest avatar variants total 69,960 bytes. All 585 previous credit entries were preserved; the photo manifest now contains 629 artist entries.

Contact sheets and individual images were visually checked. A persistent hold in `scripts/artist-photo-holds.json` prevents using Nick Van Eede's solo portrait as the Cutting Crew band photograph. Other pending images need a suitable source, confirmed alias, attribution/quality review or restriction review. A hold does not imply that every photograph of the artist is unusable.

Deploy originals, responsive files, manifest and responsive index together. The existing identity-bound manifest fallback displays these photographs after deployment without writing database image fields. No Git commit, push or deployment was performed in this task.

## Evidence and checks

Local ignored plans, pinned source references, identity reviews and transaction backups: `reports/artist-wiki/new-artists-batch5-2026-12-16/`. Photo discovery and staging: `reports/artist-images/new-artists-batch5-2026-12-16/`, including `part2`, `extra` and the manual supplement.

A fresh database comparison confirmed all 106 planned changes, matching source profiles and hashes for all 60 artists, no other artist-field changes, and unchanged catalog counts. All 66 existing media, responsive-image, source and enrichment tests passed after thumbnail generation completed. Public Bread, James Morrison, Paul McCartney and Train biography pages returned HTTP 200 and contained the new biography, source revision and selected albums.
