/* eslint-disable @typescript-eslint/no-require-imports -- PostgreSQL temporary-table regression. */
require("./lib/test-public-origin.cjs")
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node" } })
const fs = require("node:fs/promises")
const path = require("node:path")
const assert = require("node:assert/strict")
const Module = require("node:module")
const { loadEnvConfig } = require("@next/env")
const { databaseClient } = require("./lib/artist-image-source.cjs")
async function main() {
  loadEnvConfig(path.resolve(__dirname, ".."))
  const db = await databaseClient()
  const scoped = sql => sql.replaceAll('public."Playlist"', 'pg_temp."Playlist"')
  const read = async () => (await db.query('SELECT id FROM pg_temp."Playlist" WHERE "userId"=\'owner\' ORDER BY position ASC NULLS FIRST, "createdAt" DESC, id ASC')).rows
  const tx = {
    user: { findUnique: async () => ({ banned: false }) },
    playlist: { findMany: read },
    $executeRaw: async (strings, ...values) => (await db.query(scoped(strings.map((part, index) => part + (index < values.length ? "$" + (index + 1) : "")).join("")), values)).rowCount,
  }
  const original = Module._load
  Module._load = function(request, parent, isMain) {
    if (request === "@/lib/submissions/server") return { submissionUser: async () => ({ id: "owner" }) }
    if (request === "next/cache") return { revalidatePath() {} }
    if (request === "@/lib/playlists/server") return {
      playlistBody: async request => request.json(), privateHeaders: {},
      playlistTransaction: async work => work(tx),
      playlistFailure: error => new Response(null, { status: error.status || 503 }),
    }
    if (request.startsWith("@/")) request = path.join(__dirname, "..", request.slice(2))
    return original.call(this, request, parent, isMain)
  }
  let route
  try { route = require("../app/api/playlist/catalog-order/route.ts") } finally { Module._load = original }
  const save = (previous, items) => route.PUT(new Request("https://site.test/api/playlist/catalog-order", { method: "PUT", body: JSON.stringify({ previous, items }) }))
  try {
    await db.query("BEGIN")
    await db.query('CREATE TEMP TABLE "Playlist" (id TEXT PRIMARY KEY, "userId" TEXT NOT NULL, name TEXT, "createdAt" INTEGER) ON COMMIT DROP')
    await db.query('INSERT INTO pg_temp."Playlist" VALUES (\'old\',\'owner\',\'Old\',1),(\'new\',\'owner\',\'New\',2),(\'foreign\',\'other\',\'Other\',3)')
    const sql = scoped(await fs.readFile(path.join(__dirname, "../prisma/sql/personal-playlist-order.sql"), "utf8"))
    await db.query(sql); await db.query(sql)
    assert.deepEqual((await read()).map(row => row.id), ["new", "old"])
    assert.equal((await save(["new", "old"], ["old", "new"])).status, 200)
    assert.deepEqual((await read()).map(row => row.id), ["old", "new"])
    assert.equal((await save(["new", "old"], ["old", "new"])).status, 200)
    assert.equal((await save(["new", "old"], ["new", "old"])).status, 409)
    assert.equal((await save(["old", "foreign"], ["foreign", "old"])).status, 409)
    assert.equal((await db.query('SELECT position FROM pg_temp."Playlist" WHERE id=\'foreign\'')).rows[0].position, null)
    await db.query('INSERT INTO pg_temp."Playlist" (id,"userId",name,"createdAt") VALUES (\'latest\',\'owner\',\'Latest\',4)')
    assert.deepEqual((await read()).map(row => row.id), ["latest", "old", "new"])
    assert.equal((await save(["latest", "old", "new"], ["new", "latest", "old"])).status, 200)
    assert.deepEqual((await read()).map(row => row.id), ["new", "latest", "old"])
    assert.deepEqual((await db.query('SELECT name FROM pg_temp."Playlist" ORDER BY id')).rows.map(row => row.name), ["Other", "Latest", "New", "Old"])
    await db.query("ROLLBACK")
    console.log("PASS: repeatable migration preserves rows; actual route SQL persists order, keeps new lists first, rejects stale/foreign requests and leaves other owners untouched. Temporary tables only; rolled back.")
  } catch (error) { await db.query("ROLLBACK").catch(() => {}); throw error }
  finally { await db.end() }
}
main().catch(error => { console.error("Playlist order database check failed:", error.code || error.name); process.exitCode = 1 })
