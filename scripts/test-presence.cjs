/* eslint-disable @typescript-eslint/no-require-imports -- Existing CommonJS module-stub regression pattern. */
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node", jsx: "react-jsx" } })
const { test, beforeEach, after } = require("node:test")
const originalOriginEnv={NEXTAUTH_URL:process.env.NEXTAUTH_URL,SITE_URL:process.env.SITE_URL}
after(()=>{for(const [key,value]of Object.entries(originalOriginEnv)){if(value===undefined)delete process.env[key];else process.env[key]=value}})
const assert = require("node:assert/strict")
const Module = require("node:module")
const path = require("node:path")
const { NextResponse } = require("next/server")
const { Prisma } = require("@prisma/client")
const model = require("../lib/presence/model.ts")
const { SubmissionError } = require("../lib/submissions/validation.ts")
const now = Date.now(), visitor = "12345678-1234-4234-8234-123456789012"
const row = (id, user, age, country = "RS") => ({ visitor_id: id, user_id: user, last_seen: new Date(now - age), country_code: country })
let rows, lastVisits, historyFailure, session, admin, down, queries, writes, checks
const prisma = {
  $executeRaw: async (strings, ...values) => { if (down) throw Error("private-db-secret"); if (historyFailure && strings.join('').includes('user_last_presence')) throw historyFailure; writes.push({ sql: strings.join("?"), values }); return 1 },
  $queryRaw: async query => {
    if (down) throw Error("private-db-secret")
    queries.push(query)
    if (historyFailure && query.text.includes('FROM public.user_last_presence')) throw historyFailure
    return query.text.includes("COUNT(DISTINCT") ? [{ logged_in: 2, guests: 1 }] : query.text.includes("FROM public.user_last_presence") ? lastVisits : rows
  },
}
const original = Module._load
Module._load = function(request, parent, isMain) {
  if (request === "@/lib/prisma") return { prisma }
  if (request === "@/lib/auth") return { authOptions: {} }
  if (request === "next-auth") return { getServerSession: async () => session }
  if (request === "@/lib/adminSongs/server") return {
    requireSongAdmin: async () => { checks++; if (!admin) throw new SubmissionError(session ? 403 : 401, "Denied"); return { id: "admin" } },
    adminSongFailure: error => NextResponse.json({ error: error instanceof SubmissionError ? error.message : "Unavailable" }, { status: error.status || 503 }),
  }
  if (request.startsWith("@/")) request = path.join(__dirname, "..", request.slice(2))
  return original.call(this, request, parent, isMain)
}
let server, route, adminRoute
try {
  server = require("../lib/presence/server.ts")
  route = require("../app/api/online/route.ts")
  adminRoute = require("../app/api/admin/online/route.ts")
} finally { Module._load = original }
beforeEach(() => { process.env.NEXTAUTH_URL="https://site.test";delete process.env.SITE_URL;rows = [row(visitor, "u1", 10000), row("device2", "u1", 20000, "DE"), row("device3", "u2", 10000), row("guest", null, 30000), row("stale", null, 180000)]; lastVisits = []; historyFailure = null; session = null; admin = false; down = false; queries = []; writes = []; checks = 0 })

test("one user on two devices counts once, guests by browser, and totals always add up", () => {
  const result = model.presenceSnapshot(rows, now)
  assert.deepEqual(model.publicPresence(result), { total: 3, loggedIn: 2, guests: 1, checkedAt: new Date(now).toISOString() })
  assert.deepEqual(result.users.u1.countries, ["RS", "DE"])
  assert.equal(result.users.u1.lastSeen, new Date(now - 10000).toISOString())
  assert.ok(model.validSnapshot(result))
  assert.equal(Object.getPrototypeOf(result.users), Object.prototype, "Next server-to-client props require plain objects")
})
test("inactive rows, duplicates, malformed dates and expired countries do not remain online", () => {
  const result = model.presenceSnapshot([row("a", "u1", 180000), row("a", "u1", 200000), row("b", null, 700000), { ...row("bad", null, 0), last_seen: "invalid" }], now)
  assert.equal(result.total, 0)
  assert.equal(result.users.u1.online, false)
  assert.deepEqual(result.users.u1.countries, [])
  assert.deepEqual(result.visitors, [])
})
test("valid country codes have localized names; arbitrary locations and unknown codes are rejected", () => {
  assert.equal(model.countryCode(" rs "), "RS")
  assert.equal(model.countryName("RS"), "Srbija")
  assert.equal(model.countryName("RS", "en"), "Serbia")
  for (const country of [null, undefined, "XX", "ZZ", "EU", "<script>", "Serbia", "RS\nDE", "192.0.2.1"]) assert.equal(model.countryCode(country), null)
})
test("public projection includes no user IDs, countries, guest identifiers or private snapshot data", () => {
  const safe = model.publicPresence(model.presenceSnapshot(rows, now))
  assert.deepEqual(Object.keys(safe).sort(), ["checkedAt", "guests", "loggedIn", "total"])
  assert.doesNotMatch(JSON.stringify(safe), /RS|visitor_id|u1|country/)
  assert.equal(model.validCounts({ ...safe, total: 10 }), false)
  assert.equal(model.validSnapshot({ ...safe, users: {}, visitors: [] }), false)
})
test("public SQL deduplicates user accounts and uses the same active cutoff and user validity rules", async () => {
  const response = await route.GET()
  assert.equal(response.status, 200)
  const data = await response.json()
  assert.equal(data.total, data.loggedIn + data.guests)
  assert.deepEqual(Object.keys(data).sort(), ["checkedAt", "guests", "loggedIn", "total"])
  assert.match(queries[0].text, /COUNT\(DISTINCT user_id\)/)
  assert.match(queries[0].text, /NOT u.banned/)
  assert.ok(queries[0].values[0] instanceof Date)
  assert.match(response.headers.get("cache-control"), /no-store/)
})
test("admin endpoint rechecks current admin access and never queries presence for forbidden users", async () => {
  for (const identity of [null, { user: { id: "user", role: "admin" } }]) {
    session = identity
    const response = await adminRoute.GET()
    assert.equal(response.status, identity ? 403 : 401)
    assert.equal(queries.length, 0)
    assert.equal(writes.length, 0)
    assert.match(response.headers.get("cache-control"), /private/)
  }
  assert.equal(checks, 2)
})
test("admin snapshot masks visitor cookie values, includes countries and recent activity only", async () => {
  admin = true
  const response = await adminRoute.GET(), data = await response.json()
  assert.equal(response.status, 200)
  assert.equal(data.total, 3)
  assert.equal(data.users.u1.online, true)
  assert.deepEqual(data.users.u1.countries, ["RS", "DE"])
  assert.notEqual(data.visitors[0].id, "guest")
  assert.doesNotMatch(JSON.stringify(data), new RegExp(visitor))
  assert.equal(checks, 1)
})
test("heartbeat trusts the session identity, validates cookies and never stores IP or city", async () => {
  session = { user: { id: "u1" } }
  const previous = process.env.VERCEL; process.env.VERCEL = "1"
  try {
    const response = await route.POST(new Request("https://site.test/api/online", { method: "POST", headers: { origin: "https://site.test", cookie: `ga_visitor=${visitor}`, "x-vercel-ip-country": "RS", "x-vercel-ip-city": "Private City", "x-forwarded-for": "192.0.2.1" } }))
    assert.equal(response.status, 200)
    const insert = writes.find(write => write.sql.includes("INSERT"))
    assert.deepEqual(insert.values, [visitor, "u1", "RS"])
    assert.doesNotMatch(JSON.stringify(writes), /Private City|192\.0\.2\.1/)
    assert.match(response.headers.get("set-cookie"), /HttpOnly/)
    assert.match(response.headers.get("set-cookie"), /Secure/)
    assert.match(response.headers.get("set-cookie"), /Max-Age=1800/)
  } finally { if (previous === undefined) delete process.env.VERCEL; else process.env.VERCEL = previous }
})
test("logout replaces the same visitor's user ID with null and untrusted local geo headers are ignored", async () => {
  const previous = process.env.VERCEL; delete process.env.VERCEL
  try {
    await route.POST(new Request("https://site.test/api/online", { method: "POST", headers: { cookie: `ga_visitor=${visitor}`, "x-vercel-ip-country": "RS" } }))
    assert.deepEqual(writes.find(write => write.sql.includes("INSERT")).values, [visitor, null, null])
  } finally { if (previous !== undefined) process.env.VERCEL = previous }
  assert.notEqual(server.visitorId("malicious-cookie"), "malicious-cookie")
})
test("cross-site writes are refused and service failures are unavailable, never fake zero counts", async () => {
  assert.equal((await route.POST(new Request("https://site.test/api/online", { method: "POST", headers: { origin: "https://evil.test" } }))).status, 403)
  assert.equal(writes.length, 0)
  down = true
  const response = await route.GET(), data = await response.json()
  assert.equal(response.status, 503)
  assert.equal(data.total, undefined)
  assert.doesNotMatch(JSON.stringify(data), /private-db-secret/)
})


test('presence cleanup is shared and throttled; HTTP paths never provision tables or indexes',async()=>{
 const originalNow=Date.now;Date.now=()=>now+10*60*1000
 try{await Promise.all([server.getPresenceCounts(),server.getPresenceCounts(),server.getPresenceCounts()]);assert.equal(writes.filter(write=>write.sql.includes('DELETE')).length,1);await server.getPresenceCounts();assert.equal(writes.filter(write=>write.sql.includes('DELETE')).length,1);assert.ok(!writes.some(write=>/CREATE TABLE|CREATE INDEX/.test(write.sql)))}finally{Date.now=originalNow}
 assert.equal(model.HEARTBEAT_INTERVAL_MS,60000);assert.ok(model.HEARTBEAT_INTERVAL_MS<model.ACTIVE_WINDOW_MS)
})

test('Render heartbeat accepts the trusted public origin and emits a secure cookie',async()=>{
 const before=process.env.NEXTAUTH_URL;process.env.NEXTAUTH_URL='https://www.gitarakordi.com'
 try{const result=await route.POST(new Request('http://localhost:10000/api/online',{method:'POST',headers:{origin:'https://www.gitarakordi.com','sec-fetch-site':'same-origin'}}));assert.equal(result.status,200);assert.match(result.headers.get('set-cookie'),/Secure/);writes.length=0;assert.equal((await route.POST(new Request('http://localhost:10000/api/online',{method:'POST',headers:{origin:'https://evil.test','x-forwarded-host':'evil.test'}}))).status,403);assert.equal(writes.length,0)}finally{if(before===undefined)delete process.env.NEXTAUTH_URL;else process.env.NEXTAUTH_URL=before}
})

test('last visit survives expired presence and logout without making accounts online or retaining countries', async () => {
  admin = true
  const previous = new Date(now - 3 * 86400000).toISOString()
  rows = [row('current', 'u1', 1000, 'RS')]
  lastVisits = [{ user_id: 'offline', last_seen: previous }, { user_id: 'u1', last_seen: new Date(now - 5000) }]
  const snapshot = await server.getAdminPresence()
  assert.equal(snapshot.loggedIn, 1)
  assert.deepEqual(snapshot.users.offline, { online: false, lastSeen: previous, countries: [] })
  assert.equal(snapshot.users.u1.lastSeen, new Date(now - 1000).toISOString())
  assert.ok(model.validSnapshot(snapshot))
  rows = []
  const afterLogout = await server.getAdminPresence()
  assert.equal(afterLogout.loggedIn, 0)
  assert.equal(afterLogout.users.u1.online, false)
  assert.ok(afterLogout.users.u1.lastSeen)
  assert.deepEqual(afterLogout.users.u1.countries, [])
  assert.doesNotMatch(JSON.stringify(model.publicPresence(afterLogout)), /offline|lastSeen|countries/)
})

test('only signed-in heartbeats persist one timestamp per existing active account; logout does not erase it', async () => {
  await server.recordPresence(visitor, 'u1', 'RS')
  const stored = writes.find(write => write.sql.includes('INSERT INTO public.user_last_presence'))
  assert.deepEqual(stored.values, ['u1'])
  assert.match(stored.sql, /AND NOT banned/)
  assert.match(stored.sql, /ON CONFLICT \(user_id\)/)
  assert.match(stored.sql, /GREATEST/)
  writes = []
  await server.recordPresence(visitor, null, null)
  assert.equal(writes.length, 1)
  assert.doesNotMatch(writes[0].sql, /user_last_presence/)
  await server.getPresenceCounts()
  assert.ok(!queries.some(query => query.text.includes('user_last_presence')))
})

test('last visit labels use seconds, minutes, hours and days with invalid dates rejected', () => {
  assert.match(model.visitAge(new Date(now - 20000).toISOString(), now, 'en'), /20 sec/)
  assert.match(model.visitAge(new Date(now - 120000).toISOString(), now, 'en'), /2 min/)
  assert.match(model.visitAge(new Date(now - 7200000).toISOString(), now, 'en'), /2 hours/)
  assert.match(model.visitAge(new Date(now - 3 * 86400000).toISOString(), now, 'en'), /3 days/)
  assert.equal(model.visitAge('invalid', now), null)
})

test('Render reads only country metadata from its edge; local requests never trust geo headers', () => {
  const {requestCountry} = require('../lib/presence/country.ts')
  const previous = {VERCEL:process.env.VERCEL, RENDER:process.env.RENDER}
  const req = country => new Request('https://site.test', {headers:{'cf-ipcountry':country,'x-vercel-ip-country':'US'}})
  try {
    delete process.env.VERCEL;delete process.env.RENDER
    assert.equal(requestCountry(req('RS')),null)
    process.env.RENDER='true'
    assert.equal(requestCountry(req('rs')),'RS')
    assert.equal(requestCountry(req('XX')),null)
    process.env.VERCEL='1'
    assert.equal(requestCountry(req('RS')),'US')
  } finally { for (const [key,value] of Object.entries(previous)) {if(value===undefined)delete process.env[key];else process.env[key]=value} }
})

test('an unapplied history migration does not break online counts and is explicitly reported to the admin', async () => {
  admin = true
  session = { user: { id: 'u1' } }
  historyFailure = new Prisma.PrismaClientKnownRequestError('missing history table', {code:'P2010',clientVersion:'test',meta:{code:'42P01'}})
  assert.equal((await route.POST(new Request('https://site.test/api/online',{method:'POST'}))).status,200)
  const snapshot = await server.getAdminPresence()
  assert.equal(snapshot.lastVisitHistoryAvailable,false)
  assert.equal(snapshot.loggedIn,2)
  assert.ok(model.validSnapshot(snapshot))
  assert.equal(model.publicPresence(snapshot).lastVisitHistoryAvailable,undefined)
  historyFailure = new Error('private-history-db-failure')
  assert.equal((await adminRoute.GET()).status,503)
})
