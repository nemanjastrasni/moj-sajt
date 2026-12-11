/* eslint-disable @typescript-eslint/no-require-imports -- Test entry point loads TypeScript and local fixtures. */
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node" } })
const { test } = require("node:test")
const assert = require("node:assert/strict")
const Module = require("node:module")
const path = require("node:path")
const fs = require("node:fs")
const { Prisma } = require("@prisma/client")
const { issueSearchReceipt, readSearchReceipt } = require("../lib/searchAnalytics/receipt.ts")
const { confirmableSearchHeader, receiptHeader } = require("../lib/searchAnalytics/header.ts")
const { createSongSearchLoader } = require("../lib/songSearchClient.ts")

const key = "local-test-only"
const now = Date.now()
test("receipt verifies expiry, tampering and shared secret without carrying the search term", () => {
  const missing = issueSearchReceipt(key, false, now)
  assert.deepEqual(readSearchReceipt(key, missing, now), { id: missing.split(".")[1], hasResults: false })
  assert.equal(readSearchReceipt(key, issueSearchReceipt(key, true, now), now).hasResults, true)
  assert.equal(readSearchReceipt(key, missing, now + 30 * 60_000), null)
  assert.equal(readSearchReceipt(key, missing, now - 61_000), null)
  assert.equal(readSearchReceipt("different", missing, now), null)
  assert.equal(readSearchReceipt(key, missing.replace(/\.0\./, ".1."), now), null)
  assert.equal(readSearchReceipt(key, { query: "private", receipt: missing }, now), null)
})

test("plain and confirmable searches retain the same result format and cache receipts only for confirmation", async () => {
  const receipt = issueSearchReceipt(key, false, now)
  const calls = []
  const load = createSongSearchLoader(async (url, options) => {
    calls.push({ url, headers: options.headers })
    return Response.json([], { headers: { [receiptHeader]: receipt } })
  })
  const signal = new AbortController().signal
  assert.deepEqual(await load("private term", signal), [])
  const receipts = []
  const receive = value => receipts.push(value)
  assert.deepEqual(await load("private term", signal, receive), [])
  assert.deepEqual(await load("private term", signal, receive), [])
  assert.equal(calls.length, 2)
  assert.equal(calls[0].headers, undefined)
  assert.equal(calls[1].headers[confirmableSearchHeader], "1")
  assert.deepEqual(receipts, [receipt, receipt])
})

test("search instrumentation and confirmation are isolated from the public search API", async () => {
  const original = Module._load
  const previous = { enabled: process.env.SEARCH_ANALYTICS_ENABLED, secret: process.env.NEXTAUTH_SECRET, url: process.env.NEXTAUTH_URL }
  process.env.SEARCH_ANALYTICS_ENABLED = "1"
  process.env.NEXTAUTH_SECRET = key
  process.env.NEXTAUTH_URL = "https://site.test"
  let fixture = [], down = false
  const recorded = []
  Module._load = function(request, ...args) {
    if (request === "@/lib/songSearchServer") return { normalizedSongSearch: async () => { if (down) throw Error("db"); return fixture } }
    if (request === "@/lib/songViews") return { shouldCountSongView: headers => headers.get("user-agent") !== "testbot" }
    if (request === "@/lib/searchAnalytics/server") return {
      purgeSearchAnalytics: async () => {}, recordSearchConfirmation: async value => recorded.push(value), takeSearchAnalyticsBudget: () => true,
    }
    if (request === "next/server") return { ...original.call(this, request, ...args), after: callback => { void callback() } }
    if (request.startsWith("@/")) request = path.join(__dirname, "..", request.slice(2))
    return original.call(this, request, ...args)
  }
  try {
    const { GET } = require("../app/api/search/route.ts")
    const { POST } = require("../app/api/search/confirm/route.ts")
    const get = (query, headers = {}) => GET(new Request("https://site.test/api/search?" + new URLSearchParams({ q: query }), { headers }))
    const post = (receipt, origin = "https://site.test") => POST(new Request("https://site.test/api/search/confirm", {
      method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(receipt),
    }))
    const headers = { [confirmableSearchHeader]: "1" }
    const suggestion = await get("Private Song", headers)
    assert.deepEqual(await suggestion.json(), [])
    assert.equal(recorded.length, 0)
    const token = suggestion.headers.get(receiptHeader)
    assert.ok(token)
    assert.equal((await get("Private Song")).headers.get(receiptHeader), null)
    assert.equal((await get("Private Song", { ...headers, "user-agent": "testbot" })).headers.get(receiptHeader), null)
    assert.equal((await get(" ", headers)).headers.get(receiptHeader), null)
    down = true
    const failed = await get("Private Song", headers)
    assert.equal(failed.status, 503)
    assert.equal(failed.headers.get(receiptHeader), null)
    down = false
    fixture = [{ id: "one", title: "Private Song", artist: { name: "Test", slug: "test" }, slug: "test", category: "domace", popularity: 0 }]
    const withResult = await get("Private Song", headers)
    assert.equal((await withResult.json()).length, 1)
    assert.equal((await post(token, "https://outside.test")).status, 403)
    assert.equal((await post({ receipt: token, query: "Private Song" })).status, 400)
    assert.equal((await post(null)).status, 400)
    assert.equal((await post(token)).status, 204)
    assert.equal((await post(withResult.headers.get(receiptHeader))).status, 204)
    assert.deepEqual(recorded.map(value => value.hasResults), [false, true])
    assert.ok(recorded.every(value => Object.keys(value).length === 2))
    delete process.env.SEARCH_ANALYTICS_ENABLED
    assert.equal((await post(token)).status, 404)
    assert.equal((await get("Private Song", headers)).headers.get(receiptHeader), null)
  } finally {
    Module._load = original
    for (const [setting, value] of Object.entries({ SEARCH_ANALYTICS_ENABLED: previous.enabled, NEXTAUTH_SECRET: previous.secret, NEXTAUTH_URL: previous.url })) {
      if (value === undefined) delete process.env[setting]
      else process.env[setting] = value
    }
  }
})

test("PostgreSQL search totals are atomic, anonymous and retention-bounded", { skip: !process.env.SEARCH_ANALYTICS_PGLITE_MODULE }, async () => {
  const { PGlite } = require(process.env.SEARCH_ANALYTICS_PGLITE_MODULE)
  const pg = new PGlite()
  const original = Module._load
  const execute = async (strings, ...values) => {
    const sql = Prisma.sql(strings, ...values)
    return (await pg.query(sql.text, sql.values)).rows
  }
  Module._load = function(request, ...args) {
    if (request === "@/lib/prisma") return { prisma: { $executeRaw: execute, $queryRaw: execute } }
    if (request === "next/cache") return { unstable_cache: fn => fn }
    return original.call(this, request, ...args)
  }
  let stats
  try { stats = require("../lib/searchAnalytics/server.ts") }
  finally { Module._load = original }
  const previousEnabled = process.env.SEARCH_ANALYTICS_ENABLED
  const previousSecret = process.env.NEXTAUTH_SECRET
  process.env.SEARCH_ANALYTICS_ENABLED = "1"
  process.env.NEXTAUTH_SECRET = key
  try {
    const sql = fs.readFileSync(path.join(__dirname, "../prisma/sql/search-analytics.sql"), "utf8")
    await pg.exec("SET TIME ZONE 'Pacific/Auckland'; CREATE ROLE anon; CREATE ROLE authenticated;")
    assert.equal((await stats.readSearchAnalytics()).status, "unavailable")
    await pg.exec(sql)
    await pg.exec(sql)
    assert.equal((await stats.readSearchAnalytics()).report.firstDay, null)
    const empty = readSearchReceipt(key, issueSearchReceipt(key, false))
    await Promise.all([stats.recordSearchConfirmation(empty), stats.recordSearchConfirmation(empty)])
    await stats.recordSearchConfirmation(readSearchReceipt(key, issueSearchReceipt(key, true)))
    await pg.exec(`
      INSERT INTO public."SearchAnalyticsDaily" VALUES
        ((CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date - 12, 2, 2),
        ((CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date - 90, 20, 20);
      UPDATE public."SearchAnalyticsReceipt" SET "acceptedAt" = now() - interval '2 days';
    `)
    const { report } = await stats.readSearchAnalytics()
    assert.deepEqual(report.seven, { confirmed: 2, withoutResults: 1 })
    assert.deepEqual(report.thirty, { confirmed: 4, withoutResults: 3 })
    const permissions = await pg.query(`SELECT relrowsecurity AS rls, has_table_privilege('anon', oid, 'SELECT') AS anon, has_table_privilege('authenticated', oid, 'INSERT') AS can_insert FROM pg_class WHERE relname IN ('SearchAnalyticsDaily','SearchAnalyticsReceipt')`)
    assert.equal(permissions.rows.length, 2)
    assert.ok(permissions.rows.every(row => row.rls && !row.anon && !row.can_insert))
    await stats.purgeSearchAnalytics(Date.now())
    assert.equal((await pg.query('SELECT * FROM "SearchAnalyticsReceipt"')).rows.length, 0)
    assert.equal((await pg.query('SELECT * FROM "SearchAnalyticsDaily"')).rows.length, 2)
  } finally {
    if (previousEnabled === undefined) delete process.env.SEARCH_ANALYTICS_ENABLED
    else process.env.SEARCH_ANALYTICS_ENABLED = previousEnabled
    if (previousSecret === undefined) delete process.env.NEXTAUTH_SECRET
    else process.env.NEXTAUTH_SECRET = previousSecret
    await pg.close()
  }
})
