/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test harness. */
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node" } })

const assert = require("node:assert/strict")
const { beforeEach, test } = require("node:test")
const Module = require("node:module")
const path = require("node:path")
const sharp = require("sharp")
const { randomUUID } = require("node:crypto")
const root = path.resolve(__dirname, "..")
const model = require("../lib/partnerAds/model.ts")
const { SubmissionError } = require("../lib/submissions/validation.ts")

const firstId = "779ce586-ef67-4c20-a66d-7268fc30cf44"
const secondId = "bea766ba-8852-47b2-8ce7-ae97ad72915f"
const day = "2026-12-11"
const adInput = {
  advertiser: "Prodavnica gitara", title: "Ponuda za gitariste", description: "Žice za akustičnu gitaru",
  destinationUrl: "https://prodavnica-gitara.rs/oprema", buttonText: "Pogledaj ponudu", notes: "Interna beleška",
  cooperation: "PAID_AD", format: "TEXT", imageAlt: "", startsAt: "", endsAt: "", active: false,
  placements: [{ position: "HOME_TOP", priority: 10, sortOrder: 2 }, { position: "FOOTER", priority: 5, sortOrder: 1 }],
  mediaReceipt: "", removeMedia: false,
}

let state
const calls = []
function adminAdMatches(ad, where) {
  if (where.archivedAt === null ? ad.archivedAt != null : ad.archivedAt == null) return false
  if (where.endsAt === undefined) return true
  if (where.endsAt === null) return ad.endsAt === null
  return Boolean(ad.endsAt) && Object.entries(where.endsAt).every(([comparison, time]) => comparison === "gt" ? ad.endsAt > time : comparison === "lt" ? ad.endsAt < time : ad.endsAt <= time)
}
const fakeDb = {
  user: { async findUnique() { return state.actor } },
  async $transaction(callback) { return callback(fakeDb) },
  async $queryRaw(strings) {
    const sql = strings.join("")
    calls.push("catalog")
    assert.match(sql, /INNER JOIN public\."PartnerAdPlacement"/)
    assert.doesNotMatch(sql, /notes|PartnerAdDailyStat/)
    if (state.databaseDown) throw new Error("mock DB unavailable")
    return state.catalog
  },
  partnerAd: {
    async findMany(input) { calls.push(["list", input]); return state.adminRows.filter(ad => adminAdMatches(ad, input.where)).slice(input.skip, input.skip + input.take) },
    async count(input) { calls.push(["count", input]); return state.adminRows.filter(ad => adminAdMatches(ad, input.where)).length },
    async create(input) { calls.push(["create", input]); return { id: firstId } },
    async findUnique() { return state.existing },
    async findFirst(input) { calls.push(["find-ad", input]); return state.existing },
    async updateMany(input) { calls.push(["update", input]); return { count: state.updated } },
  },
  partnerAdDailyStat: { async groupBy(input) { calls.push(["stats", input]); return [] } },
  partnerAdPlacement: {
    async deleteMany(input) { calls.push(["remove-placements", input]) },
    async createMany(input) { calls.push(["add-placements", input]) },
  },
}
const initialLoad = Module._load
Module._load = function(request, parent, main) {
  if (request === "server-only") return {}
  if (request === "next/cache") return {
    unstable_cache: callback => callback,
    revalidateTag: tag => calls.push(["tag", tag]),
    revalidatePath: route => calls.push(["path", route]),
  }
  if (request === "@/lib/prisma") return { prisma: fakeDb }
  if (request === "@/lib/adminSongs/server") return {
    requireSongAdmin: async () => {
      if (state.auth !== 200) throw new SubmissionError(state.auth, "Nije dozvoljeno.")
      return { id: "admin-test" }
    },
    adminSameOrigin(request) {
      if (request.headers.get("origin") !== "https://test.gitarakordi.com") throw new SubmissionError(403, "Nije dozvoljeno.")
    },
  }
  if (request.startsWith("@/")) return initialLoad.call(this, path.join(root, request.slice(2)), parent, main)
  return initialLoad.call(this, request, parent, main)
}
let server, tokens, images, statsRoute, imagesRoute, tunerRoute
try {
  server = require("../lib/partnerAds/server.ts")
  tokens = require("../lib/partnerAds/tokens.ts")
  images = require("../lib/partnerAds/images.ts")
  statsRoute = require("../app/api/partner-ads/events/route.ts")
  tunerRoute = require("../app/api/partner-ads/tuner/route.ts")
  imagesRoute = require("../app/api/admin/ads/images/route.ts")
} finally {
  Module._load = initialLoad
}

beforeEach(() => {
  calls.length = 0
  state = { auth: 200, actor: { role: "admin", banned: false }, adminRows: [], catalog: [], existing: null, updated: 1, databaseDown: false }
  process.env.PARTNER_ADS_TOKEN_SECRET = "tester-not-a-live-secret"
  process.env.PARTNER_ADS_ENABLED = "1"
  process.env.PARTNER_ADS_STORAGE_URL = "https://fixture-ads.supabase.co"
  process.env.PARTNER_ADS_STORAGE_SERVICE_ROLE_KEY = "fixture-storage-key"
  process.env.NEXTAUTH_URL = "https://test.gitarakordi.com"
})

test("admin expiry filters count the entire catalog, limit stats to visible rows and keep archives separate", async () => {
  const now = Date.now()
  state.adminRows = [
    { id: "soon", endsAt: new Date(now + 86400000), archivedAt: null },
    { id: "past", endsAt: new Date(now - 1000), archivedAt: null },
    { id: "far", endsAt: new Date(now + 30 * 86400000), archivedAt: null },
    { id: "forever", endsAt: null, archivedAt: null },
    { id: "archive", endsAt: new Date(now - 1000), archivedAt: new Date(now) },
  ]
  const result = await server.readAdminAds({ archived: false, page: 1, days: 7, edit: null, filter: "expiring" })
  assert.deepEqual(result.rows.map(ad => ad.id), ["soon"])
  assert.deepEqual(result.counts, { all: 4, expiring: 1, expired: 1, indefinite: 1 })
  assert.equal(result.total, 1)
  assert.deepEqual(calls.find(call => Array.isArray(call) && call[0] === "list")[1].orderBy, [{ endsAt: "asc" }, { id: "asc" }])
  assert.deepEqual(calls.find(call => Array.isArray(call) && call[0] === "stats")[1].where.adId, { in: ["soon"] })
  calls.length = 0
  const archived = await server.readAdminAds({ archived: true, page: 1, days: 90, edit: firstId, filter: "expired" })
  assert.deepEqual(archived.rows.map(ad => ad.id), ["archive"]); assert.equal(archived.editing, null)
  assert.equal(calls.filter(call => Array.isArray(call) && call[0] === "count").length, 1)
  assert.ok(!calls.some(call => Array.isArray(call) && call[0] === "update"))
  state.auth = 403; calls.length = 0
  await assert.rejects(server.readAdminAds({ archived: false, page: 1, days: 30, edit: null }), error => error.status === 403)
  assert.equal(calls.length, 0)
})

test("activating an expired campaign points to renewal instead of pretending to resume public display", async () => {
  state.existing = { format: "TEXT", media: null, endsAt: new Date(Date.now() - 1000), _count: { placements: 1 } }
  await assert.rejects(server.setAdStatus({ id: firstId, version: 2 }, "activate"), error => error.status === 422 && /istekao/.test(error.message))
  assert.ok(!calls.some(call => Array.isArray(call) && call[0] === "update"))
})

test("renewal requires an active admin, confirmation, a valid duration and the current unarchived version", async () => {
  const request = { id: firstId, version: 4, days: 90, confirmed: true }
  state.auth = 401
  await assert.rejects(server.renewAd(request), error => error.status === 401)
  state.auth = 200
  for (const change of [{ confirmed: false }, { days: "90" }, { days: 31 }, { id: "invalid" }]) await assert.rejects(server.renewAd({ ...request, ...change }), error => error.status === 400)
  assert.equal(calls.filter(call => Array.isArray(call) && call[0] === "update").length, 0)
  state.actor = { role: "user", banned: false }
  await assert.rejects(server.renewAd(request), error => error.status === 403)
  state.actor = { role: "admin", banned: true }
  await assert.rejects(server.renewAd(request), error => error.status === 403)
  state.actor = { role: "admin", banned: false }
  await assert.rejects(server.renewAd(request), error => error.status === 409)
  state.existing = { format: "TEXT", media: null, startsAt: null, endsAt: new Date("2028-12-13T14:20:00Z"), _count: { placements: 1 } }
  state.updated = 0
  await assert.rejects(server.renewAd(request), error => error.status === 409)
  const read = calls.find(call => Array.isArray(call) && call[0] === "find-ad")[1]
  assert.deepEqual(read.where, { id: firstId, version: 4, archivedAt: null })
})

test("renewal preserves the remaining time, positions and stats and only changes the end, activation and version", async () => {
  const end = new Date("2028-12-13T14:20:00Z")
  state.existing = { format: "TEXT", media: null, startsAt: null, endsAt: end, _count: { placements: 1 } }
  const result = await server.renewAd({ id: firstId, version: 2, days: 90, confirmed: true })
  const write = calls.find(call => Array.isArray(call) && call[0] === "update")[1]
  assert.deepEqual(Object.keys(write.data).sort(), ["active", "endsAt", "version"])
  assert.equal(write.data.endsAt.getTime(), end.getTime() + 90 * 86400000)
  assert.equal(write.data.active, true); assert.deepEqual(write.data.version, { increment: 1 })
  assert.deepEqual(result, { id: firstId, endsAt: write.data.endsAt.toISOString() })
  assert.ok(!calls.some(call => Array.isArray(call) && ["remove-placements", "add-placements", "create"].includes(call[0])))
  for (const change of [{ endsAt: null }, { _count: { placements: 0 } }, { format: "BANNER", media: null }]) {
    calls.length = 0
    state.existing = { format: "TEXT", media: null, startsAt: null, endsAt: end, _count: { placements: 1 }, ...change }
    await assert.rejects(server.renewAd({ id: firstId, version: 2, days: 90, confirmed: true }), error => error.status === 422)
    assert.equal(calls.some(call => Array.isArray(call) && call[0] === "update"), false)
  }
})

test("only public HTTPS destinations with real domain syntax are accepted", () => {
  assert.equal(model.validatedAdUrl(" HTTPS://Shop.Music.rs/link?t=f "), "https://shop.music.rs/link?t=f")
  for (const value of ["/offer", "https:example.rs", "http://prodavnica.rs", "javascript:alert(1)", "https://localhost", "https://127.1",
    "https://[::1]", "https://a.local", "https://www.gitarakordi.com", "https://music.rs:444", "https://foo@music.rs", "https://a.rs/ a", "https://a.rs\\b"]) {
    assert.equal(model.validatedAdUrl(value), null, value)
  }
})

test("the tuner endpoint serves only current tuner placements to guests and excludes private fields", async () => {
  state.auth = 401
  const base = { ...adInput, id: firstId, startsAt: null, endsAt: null, media: null, placements: [{ position: "TUNER", priority: 0, sortOrder: 0 }] }
  state.catalog = [
    base,
    { ...base, id: secondId, title: "Footer only", placements: [{ position: "FOOTER", priority: 0, sortOrder: 0 }] },
    { ...base, title: "Expired", endsAt: new Date(Date.now() - 1000) },
    { ...base, title: "Future", startsAt: new Date(Date.now() + 86400000) },
  ]
  const response = await tunerRoute.GET()
  assert.equal(response.status, 200)
  assert.equal(response.headers.get("cache-control"), "no-store")
  const ads = await response.json()
  assert.equal(ads.length, 1)
  assert.equal(ads[0].id, firstId)
  assert.equal(ads[0].position, "TUNER")
  assert.deepEqual(tokens.verifyAdEvent(ads[0].eventToken, Date.now()), { id: firstId, position: "TUNER" })
  assert.doesNotMatch(JSON.stringify(ads), /Interna beleška|notes|cooperation|priority|sortOrder/)
})

test("the tuner endpoint honors disabled advertising and fails quietly without exposing database errors", async () => {
  process.env.PARTNER_ADS_ENABLED = "0"
  let response = await tunerRoute.GET()
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), [])
  assert.deepEqual(calls, [])
  process.env.PARTNER_ADS_ENABLED = "1"
  state.databaseDown = true
  response = await tunerRoute.GET()
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), [])
  assert.equal(response.headers.get("cache-control"), "no-store")
})

test("the schedule uses Belgrade wall time and [start, end) boundaries", () => {
  const startsAt = model.parseAdLocalDate(day + "T12:00")
  const endsAt = model.parseAdLocalDate(day + "T13:00")
  assert.equal(startsAt.toISOString(), day + "T11:00:00.000Z")
  assert.equal(model.adLocalDate(endsAt), day + "T13:00")
  assert.equal(model.adInWindow({ startsAt, endsAt }, startsAt), true)
  assert.equal(model.adInWindow({ startsAt, endsAt }, endsAt), false)
  for (const value of ["2026-03-29T02:30", "2026-10-25T02:30", "2026-02-31T12:00"]) assert.throws(() => model.parseAdLocalDate(value))
  assert.equal(model.parseAdLocalDate(""), null)
})

test("defaults remain inactive and validation enforces dates, length and unique placements", () => {
  const parsed = model.validateAd(adInput)
  assert.equal(parsed.data.active, false)
  assert.equal(parsed.placements.length, 2)
  for (const change of [{ notes: "n".repeat(2001) }, { active: "on" }, { placements: [] },
    { placements: [adInput.placements[0], adInput.placements[0]] }, { startsAt: day + "T13:00", endsAt: day + "T12:00" },
    { cooperation: "UNKNOWN" }, { placements: [{ position: "FOOTER", priority: -1, sortOrder: 0 }] }]) {
    assert.throws(() => model.validateAd({ ...adInput, ...change }), model.AdError)
  }
})

test("public catalog is one read, removes private data, skips future, expired and unsafe ads and applies placement ranking", async () => {
  const base = { ...adInput, id: firstId, startsAt: null, endsAt: null }
  state.catalog = [
    base,
    { ...base, id: secondId, title: "Prva po prioritetu", placements: [{ position: "HOME_TOP", priority: 20, sortOrder: 0 }] },
    { ...base, title: "Buduća", startsAt: new Date(Date.now() + 86_400_000) },
    { ...base, title: "Istekla", endsAt: new Date(Date.now() - 1000) },
    { ...base, title: "Neispravna", destinationUrl: "https://localhost/" },
  ]
  const publicAds = await server.getPublicAds(["HOME_TOP", "FOOTER"])
  assert.deepEqual(calls, ["catalog"])
  assert.equal(publicAds.HOME_TOP[0].id, secondId)
  assert.equal(publicAds.HOME_TOP.length, 1)
  assert.equal(publicAds.FOOTER.length, 1)
  assert.equal(publicAds.FOOTER[0].id, firstId)
  assert.doesNotMatch(JSON.stringify(publicAds), /Interna beleška|notes|priority|sortOrder/)
  for (const path of ["/admin/ads", "/profile", "/offline", "/listening-playlist/id", "/login", "/api/partner-ads"]) assert.equal(model.publicFooterAdPath(path), false)
  assert.equal(model.publicFooterAdPath("/pesme/domace/izvodjac/pesma"), true)
})

test("disabled public ads skip the database, and the page survives a catalog failure", async () => {
  process.env.PARTNER_ADS_ENABLED = "0"
  assert.deepEqual(await server.safePublicAds(["HOME_TOP"]), {})
  assert.equal(calls.length, 0)
  process.env.PARTNER_ADS_ENABLED = "1"
  state.databaseDown = true
  assert.deepEqual(await server.safePublicAds(["HOME_TOP"]), {})
})

test("only an admin can create a campaign and committed changes invalidate the ads tag", async () => {
  state.auth = 403
  await assert.rejects(server.saveAd(adInput), error => error.status === 403)
  await assert.rejects(server.setAdStatus({ id: firstId, version: 1 }, "archive"), error => error.status === 403)
  assert.deepEqual(calls, [])
  state.auth = 200
  assert.deepEqual(await server.saveAd(adInput), { id: firstId })
  assert.equal(calls[0][1].data.active, false)
  assert.equal(calls[0][1].data.placements.create.length, 2)
  assert.deepEqual(calls.slice(1), [["tag", "partner-ads"], ["path", "/admin/ads"]])
})

test("image campaigns need a matching upload and stale edits do not replace positions", async () => {
  await assert.rejects(server.saveAd({ ...adInput, format: "BANNER", active: true }), error => error.status === 422)
  state.updated = 0
  await assert.rejects(server.saveAd({ ...adInput, id: firstId, version: 2 }), error => error.status === 409)
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0][1].where, { id: firstId, version: 2, archivedAt: null })
  state.updated = 1
  await server.setAdStatus({ id: firstId, version: 2 }, "archive")
  assert.equal(calls[1][1].data.active, false)
  assert.ok(calls[1][1].data.archivedAt instanceof Date)
  assert.deepEqual(calls.slice(2), [["tag", "partner-ads"], ["path", "/admin/ads"]])
})

test("image optimization bounds size and pixels and rejects SVG and malformed inputs", async () => {
  const source = await sharp({ create: { width: 1100, height: 600, channels: 4, background: "#44ab23" } }).png().toBuffer()
  const logo = await images.optimizeAdImage(source, "LOGO")
  const banner = await images.optimizeAdImage(source, "BANNER")
  assert.equal(logo.small.variant.width, 160)
  assert.equal(banner.small.variant.width, 480)
  assert.equal(banner.large.variant.width, 960)
  for (const [file, max] of [[logo.small, 25], [logo.large, 25], [banner.small, 50], [banner.large, 100]]) {
    assert.ok(file.bytes.length <= max * 1024)
    assert.equal((await sharp(file.bytes).metadata()).format, "webp")
    assert.match(file.variant.key, model.adAssetKeyPattern)
  }
  await assert.rejects(images.optimizeAdImage(Buffer.from('<svg width="32" height="32" xmlns="http://www.w3.org/2000/svg"/>'), "LOGO"), error => error.status === 415)
  await assert.rejects(images.optimizeAdImage(Buffer.from("invalid"), "BANNER"), error => error.status === 415)
})

test("uploads verify same origin and admin roles before sending storage requests", async () => {
  const source = await sharp({ create: { width: 1000, height: 600, channels: 3, background: "#77aa22" } }).png().toBuffer()
  const realFetch = global.fetch
  const put = []
  global.fetch = async (url, options) => { put.push({ url, options }); return new Response(null, { status: 201 }) }
  const request = (origin = "https://test.gitarakordi.com") => new Request("https://test.gitarakordi.com/api/admin/ads/images?format=BANNER", {
    method: "POST", headers: { origin }, body: source,
  })
  try {
    assert.equal((await imagesRoute.POST(request("https://foreign.test"))).status, 403)
    state.auth = 401
    assert.equal((await imagesRoute.POST(request())).status, 401)
    assert.equal(put.length, 0)
    state.auth = 200
    const response = await imagesRoute.POST(request())
    assert.equal(response.status, 200)
    assert.match(response.headers.get("cache-control"), /private.*no-store/)
    assert.equal(put.length, 2)
    for (const { url, options } of put) {
      assert.match(url, /^https:\/\/fixture-ads\.supabase\.co\/storage\/v1\/object\/partner-ads\/[a-f\d]{64}\.webp$/)
      assert.equal(options.body.get("cacheControl"), "31536000")
      assert.equal(options.body.get("").type, "image/webp")
      assert.equal(options.headers["x-upsert"], "false")
      assert.equal(options.redirect, "error")
    }
    const { receipt, image } = await response.json()
    assert.equal(tokens.verifyAdImage(receipt, "someone-else"), null)
    assert.equal(tokens.verifyAdImage(receipt, "admin-test").kind, "BANNER")
    assert.ok(image.small.url.includes("/object/public/partner-ads/"))
  } finally { global.fetch = realFetch }
})

test("statistics tokens bind placement and expiration, and the endpoint rejects wrong origin, missing origin and oversized input", async () => {
  const now = new Date()
  const token = tokens.signAdEvent(firstId, "FOOTER", null, now)
  assert.deepEqual(tokens.verifyAdEvent(token, now.getTime()), { id: firstId, position: "FOOTER" })
  assert.equal(tokens.verifyAdEvent(token, now.getTime() + 7 * 60 * 60_000), null)
  assert.equal(tokens.verifyAdEvent("x" + token, now.getTime()), null)
  const event = { id: randomUUID(), kind: "impression", token }
  function req(input, origin = "https://test.gitarakordi.com", extra = {}) {
    return new Request("https://test.gitarakordi.com/api/partner-ads/events", {
      method: "POST", headers: { "content-type": "application/json", ...(origin ? { origin } : {}), ...extra },
      body: JSON.stringify(input),
    })
  }
  assert.equal((await statsRoute.POST(req([event], "https://foreign.test"))).status, 403)
  assert.equal((await statsRoute.POST(req([event], ""))).status, 403)
  assert.equal((await statsRoute.POST(req([event], undefined, { "content-length": "8193" }))).status, 413)
  assert.equal((await statsRoute.POST(req(Array(17).fill(event)))).status, 400)
  assert.equal((await statsRoute.POST(req([event]))).status, 204)
  assert.deepEqual(calls, [])
})
