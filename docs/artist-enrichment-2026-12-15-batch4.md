# New imported artists: fourth batch, 60 profiles, 2026-12-15

This batch adds 60 concise Serbian Latin biographies and 49 selected studio discographies containing 463 entries. Source revisions, contributor history, license metadata and exact content hashes are stored together with content in `ArtistWikiProfile`. Lists are selected and not presented as exhaustive discographies.

The existing guarded updater verifies the deployed database-backed credit UI, creates a pre-write backup, locks target rows and preserves changed identities or populated fields. No artist names, slugs, categories, manual photos, song text or membership fields are written. Plans and backups remain local/ignored.

## Content review

The batch includes Jimmy Cliff, John Kongos, Johnny Cash, Joshua Radin, Katie Melua, Katy Perry, Lifehouse, Lindisfarne, Modest Mouse, Mumford & Sons, Natasha Bedingfield, Neil Diamond, Nelly Furtado, Noah and the Whale, Otis Redding, Paul Brady, Pete Yorn, Phoenix, the Presidents of the USA, Sade, Scissor Sisters, Skunk Anansie, Sufjan Stevens, Supertramp, the Temptations, the Cars, the Coral, the Hollies, the Lemonheads and the Script.

It also includes the Thrills, the Undertones, They Might Be Giants, Thin Lizzy, Tom Baxter, Tom Petty, UB40, Wet Wet Wet, Willy Mason, Two Door Cinema Club, the 4 of Us, Adam and the Ants, Al Green, Al Martino, Alison Krauss, the All-American Rejects, Ambulance LTD, Aslan, Barenaked Ladies, Bat for Lashes, Bedouin Soundclash, Ben Harper & Relentless7, Bette Midler, Bill Caddick, Black Sabbath, Blink-182, the Bluetones, Bobby McFerrin, Bon Iver and Bowling for Soup. Existing database spellings are preserved.

Ambiguous names were checked against imported songs and canonical musician/band identities. Sade is the band, with Sade Adu as vocalist; Bon Iver is the band/project rather than a separate namesake solo profile. Numeric/abbreviated aliases that require canonical-name lookup can receive reviewed biographies, while the existing strict photo identity guard continues to hold their images.

Review excludes selected regional repackagings from the Hollies list, separate collaboration projects from the Sufjan Stevens selection, a compilation from Alison Krauss and anniversary/live entries from Aslan. Tom Petty's three explicitly identified solo studio albums are separated from Heartbreakers, Traveling Wilburys and Mudcrutch albums. Ben Harper & Relentless7 receives the group's original studio album, rather than unrelated Ben Harper records.

Ten selected Johnny Cash and twelve Neil Diamond albums were individually checked against title and release-date rows in pinned Wikipedia discography revisions because automatic section parsing did not yield studio entries. The six Sade studio albums and Relentless7's album were reviewed against explicit pinned article prose. Source metadata records these selections without claiming exhaustive coverage.

New releases were corroborated using artist/label sources, including [Modest Mouse](https://www.modestmouse.com/?destination=home), [Mumford & Sons](https://www.mumfordandsons.com/music/), [the Script](https://www.thescriptmusic.com/), [the All-American Rejects](https://www.allamericanrejects.com/music) and [the Bluetones](https://bluetones.band/). Conflicting birth dates and outdated totals were omitted from summaries rather than guessed.

Eleven discographies remain pending further source/release-type review: Jimmy Cliff, John Kongos, Paul Brady, Pete Yorn, They Might Be Giants, Willy Mason, the 4 of Us, Adam and the Ants, Al Martino, Bedouin Soundclash and Bill Caddick. Their biographies were added.

## Prepared photos: deploy required

43 licensed photos and credits are prepared in `public/artist-photos/`, with responsive sizes in `lib/artist-image-variants.json`. Deploy originals, responsive assets, the photo manifest and responsive index together. The existing identity-bound manifest fallback displays them after deployment without a separate database image update.

Visual review rejected a costume image incorrectly proposed for Scissor Sisters. A persistent preparation hold records the exact source in `scripts/artist-photo-holds.json`. Other held images need suitable sources, alias binding, attribution/quality review or review of restriction metadata; this does not imply all images of those artists are unusable. The per-artist output lists all pending photos.

Evidence and transaction backups: `reports/artist-wiki/new-artists-batch4-2026-12-15/`. Image discovery/staging: `reports/artist-images/new-artists-batch4-2026-12-15/`, including its `part2` subdirectory and manual identity supplement. These directories remain ignored in Git.

## Verification

A fresh comparison confirmed exactly 109 planned field updates, matching source hashes for all 60 profiles and zero skipped writes. All other 1,438 artist records and all 542 earlier photo-credit entries are preserved. Catalog counts remain 1,498 artists and 13,097 songs. Cumulative biography coverage for the newly imported artists is now 151.

The 43 originals total 3,396,886 bytes; the smallest avatar variants total 63,848 bytes. All 66 existing image, responsive-thumbnail, provenance and enrichment tests passed. Public Johnny Cash, Sade, Black Sabbath and Ben Harper & Relentless7 pages returned HTTP 200 with new text, source revisions and selected albums; the ampersand-containing name was checked against decoded section text. No deployment was performed by this maintenance task, so new photos remain pending Git/deploy.
