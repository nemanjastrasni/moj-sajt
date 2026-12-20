/* eslint-disable @typescript-eslint/no-require-imports -- Use the Node test harness without contacting IndexNow. */
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node" } })
const assert = require("node:assert/strict")
const { test, beforeEach, afterEach } = require("node:test")
const Module = require("node:module")
const fs = require("node:fs")
const path = require("node:path")
const endpoint = "https://api.indexnow.org/indexnow"
const origin = "https://www.gitarakordi.com"
const allowed = "/pesme/domace/bend/pesma"
const productionEnv = { NODE_ENV: "production", RENDER_EXTERNAL_HOSTNAME: "gitarakordi.onrender.com" }
const originalLoad = Module._load
const originalEnv = process.env
let scheduled, requests, responses, indexNow
Module._load = function (request, parent, main) {
  if (request === "next/server") return { after: work => scheduled.push(work) }
  if (request === "node:timers/promises") return { setTimeout: async () => {} }
  return originalLoad.call(this, request, parent, main)
}
try {
  process.env = { SITE_URL: origin }
  indexNow = require("../lib/seo/indexnow.ts")
} finally {
  process.env = originalEnv
  Module._load = originalLoad
}

beforeEach(() => {
  scheduled = []
  requests = []
  responses = []
  process.env = { ...productionEnv }
})
afterEach(() => { process.env = originalEnv })

function stubFetch(t) {
  t.mock.method(console, "info", () => {})
  t.mock.method(console, "warn", () => {})
  t.mock.method(globalThis, "fetch", async (url, request) => {
    requests.push({ url, request, body: JSON.parse(request.body) })
    const status = responses.shift() ?? 200
    if (status instanceof Error) throw status
    return new Response(null, { status })
  })
}

test("queues only in production and never starts network work before the response callback", async t => {
  stubFetch(t)
  for (const flags of [{ NODE_ENV: "development" }, { IS_PULL_REQUEST: "true" }, { VERCEL_ENV: "preview" }, { INDEXNOW_ENABLED: "false" }]) {
    process.env = { ...productionEnv, ...flags }
    indexNow.queueIndexNow([allowed])
    await indexNow.submitIndexNow([allowed])
  }
  assert.equal(scheduled.length, 0)
  assert.equal(requests.length, 0)
  process.env = { ...productionEnv }
  indexNow.queueIndexNow([allowed])
  assert.equal(scheduled.length, 1)
  assert.equal(requests.length, 0)
  await scheduled[0]()
  assert.equal(requests.length, 1)
})

test("posts only canonical public URLs, deduplicates, and uses the existing root verification file", async t => {
  stubFetch(t)
  responses.push(202)
  const artist = { id: "cmmxssjq", category: "domace", slug: "Bend Č", bio: "Biografija benda" }
  await indexNow.submitIndexNow([
    allowed, allowed, indexNow.indexNowSongPath(artist, "Moja pesma"), ...indexNow.indexNowArtistPaths(artist),
    "https://another.test/pesme/domace/bend", "/admin/x", "/pesme/private/x", "/pesme/domace/bend?preview=1",
    "/pesme/domace/%2e%2e", null,
  ])
  assert.equal(requests.length, 1)
  const [{ url, request, body }] = requests
  assert.equal(url, endpoint)
  assert.equal(request.method, "POST")
  assert.match(request.headers["Content-Type"], /application\/json/)
  assert.equal(request.redirect, "error")
  assert.equal(body.host, "www.gitarakordi.com")
  assert.equal(new URL(body.keyLocation).origin, origin)
  const keyFilename = new URL(body.keyLocation).pathname.slice(1)
  assert.equal(keyFilename, body.key + ".txt")
  assert.equal(fs.readFileSync(path.join(__dirname, "..", "public", keyFilename), "utf8").trim(), body.key)
  assert.deepEqual(body.urlList, [
    origin + allowed, origin + "/pesme/domace/Bend%20%C4%8C/Moja%20pesma",
    origin + "/pesme/domace/Bend%20%C4%8C", origin + "/biografija/domace/Bend%20%C4%8C",
  ])
  assert.deepEqual(indexNow.indexNowArtistPaths({ id: "cmmxssx6z000fobh8dapcykda", category: "domace", slug: "aco-regina" }).filter(Boolean),
    ["/pesme/domace/aco-regina", "/en/biography/aco-regina"])
})

test("batches within the protocol limit, retries transient failures once and respects rate limiting", async t => {
  stubFetch(t)
  responses.push(503, 200, 202)
  await indexNow.submitIndexNow(Array.from({ length: 10_001 }, (_, i) => allowed + i))
  assert.deepEqual(requests.map(r => r.body.urlList.length), [10_000, 10_000, 1])
  assert.deepEqual(requests[0].body, requests[1].body)
  responses.push(Error("timeout"), 429)
  await indexNow.submitIndexNow([allowed])
  assert.equal(requests.length, 5)
  assert.match(console.warn.mock.calls[0].arguments.at(-1).toString(), /429/)
})
