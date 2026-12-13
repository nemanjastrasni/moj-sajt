# Presence and visit countries

## Counting and visibility

`online = loggedIn + guests`. Signed-in visitors are deduplicated by the current, non-banned User ID; one account on multiple browsers/devices counts once. Anonymous visitors are counted by a random browser cookie, not by physical person. Deleted/banned account references do not expose identities and are treated as anonymous presence. Neither this feature nor IP geolocation can identify how many physical people share a browser/account.

An online entry is a heartbeat within two minutes. Visible pages send a heartbeat every 60 seconds after session loading finishes; returning to a visible tab refreshes immediately. Background tabs stop heartbeats and age out. Logging out replaces the current visitor's user ID with NULL on the next heartbeat. The `ga_visitor` cookie is HttpOnly, SameSite=Lax, Secure on HTTPS and renewed for 30 minutes, replacing the previous one-year lifespan. It is not an authentication cookie.

The public `/api/online` endpoint exposes **counts and snapshot time only**. Header counts include guests explicitly. Failed requests return 503, not fake zero counts. Overlapping heartbeat requests and stale responses are guarded. The private admin poll publishes only the public count projection to the header so it can use the same recent snapshot.

## Countries and privacy scope

On Vercel (`VERCEL=1`), the heartbeat reads `x-vercel-ip-country`. On Render (`RENDER=true`), it reads `CF-IPCountry` when the hosting edge supplies it. Render documents its Cloudflare edge, but does not guarantee that this country header is enabled for every service; absent or unrecognized values remain unavailable. Local requests never trust either header. Values are validated as recognized two-letter region codes. No external geolocation API, IP address, city, coordinates or location history is added. Sources: [Render environment variables](https://render.com/docs/environment-variables), [Render edge](https://render.com/articles/how-render-handles-ddos-attacks), [Cloudflare country header](https://developers.cloudflare.com/network/ip-geolocation/).

The nullable `country_code` belongs to the short-lived presence row, **not the user profile**. Presence rows older than ten minutes are deleted on subsequent presence requests; there is no background purge when the site receives no requests. Both public count reads and private admin reads filter stale data. An offline user does not display old countries. An account active in several countries shows the distinct active countries, avoiding a misleading single choice. Names are localized with `Intl.DisplayNames`; no flags or external location API is required.

This is approximate IP-derived visit geography, not citizenship, residence or GPS location. VPNs/proxies can change it. See [Vercel geolocation headers](https://vercel.com/kb/guide/geo-ip-headers-geolocation-vercel-functions). Reflect this actual processing in the privacy notice before calling that notice complete; this change does not supply consent/legal clearance for unrelated analytics.

## Admin interface and access

`/admin/korisnici` shows consistent totals, per-user status, active country/countries, last recorded visit and anonymous guests. Last visit is now stored separately in `public.user_last_presence`: one timestamp per account, updated only by a signed-in heartbeat for an existing, non-banned user. Logging out, changing browsers and the ten-minute cleanup do not erase it. The foreign key removes it when the account is deleted. It contains no country, IP, browser cookie, page history or sequence of visits. Only the admin snapshot reads these timestamps; public endpoints still return counts only.

The setup seeds only timestamps still present in `online_presence`. Earlier visits cannot be reconstructed and are shown as “Nema zabeležene posete”, never inferred from registration time. Offline accounts remain offline even if their last visit is recent. The UI shows relative seconds/minutes/hours/days and an exact timestamp on hover.

Active and blocked accounts have separate counted links; only blocked accounts show the unblock action. At content widths below 1050px, a container query turns the wide table into labeled account cards with every field and action visible. Below 600px these become single-column label/value rows. This responds to the actual space remaining beside the admin sidebar, rather than just the browser width.

The panel polls `/api/admin/online` every 15 seconds while visible and includes manual refresh, timeout, stale-data/error and recovery states. A 401/403 hides the live view and refreshes authorization. The private endpoint and server snapshot helper independently recheck the current non-banned database admin. Responses use `no-store, private`; guest cookie values are hashed into ephemeral row keys rather than returned to the browser. The old `/admin/online` page now redirects to the same protected users view, avoiding another inconsistent implementation.

## Database setup

```powershell
npm run presence:setup -- --ca "C:\path\to\prod-ca-2021.crt"
npm run presence:setup -- --ca "C:\path\to\prod-ca-2021.crt" --apply
node scripts/check-presence-db.cjs --ca "C:\path\to\prod-ca-2021.crt"
```

Run the setup again with `--apply` **before enabling the new last-visit history**. It keeps the existing presence table/country column and adds `public.user_last_presence` with a cascading User foreign key. It seeds available recent account timestamps, without changing User, Song or playlist rows. The script verifies TLS, uses a transaction and a five-second lock timeout, validates existing column types and saves schema metadata only to ignored `reports/presence` without visitor/account data. SQL is idempotent. No table or column is created by an HTTP request.

If the last-visit table has not been installed, online counts and recent presence continue to work, and the admin sees an explicit “Čuvanje poslednje posete još nije uključeno” message. Other database failures continue to return unavailable instead of silently pretending success. This fallback does not save historical timestamps; the setup remains required.

Approved and applied 2026-10-25. Before/intent metadata: `reports/presence/setup-2026-10-25T16-41-28-115Z.json`. The column did not previously exist. Countries will populate from subsequent heartbeats **after deploying the new code**; older deployments cannot provide this field.

`check-presence-db.cjs` exercises the real shared Prisma SQL against PostgreSQL temporary tables and rolls back. It verifies legacy-row retention, repeated migration, deduplication, valid/banned/deleted identities, logout, inactive countries, expiry cleanup, retained last-visit timestamps and cascade deletion. It does not create real test accounts or alter live presence for test visitors.

`npm run test:presence` covers the model, privacy projections, cookie validation, same-origin writes, server SQL shape, country-header selection, persistent last visits, admin authorization and unavailable/setup states with a mock database.

The October setup above predates persistent last visits. The December change requires the new setup; it has not been applied to production by this code change. Its validation and deployment status are recorded in the pull request.
