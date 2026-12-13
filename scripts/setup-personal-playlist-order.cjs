/* eslint-disable @typescript-eslint/no-require-imports -- Opt-in CommonJS schema setup. */
const fs = require("node:fs/promises")
const path = require("node:path")
const { parseArgs } = require("node:util")
const { loadEnvConfig } = require("@next/env")
const { databaseClient } = require("./lib/artist-image-source.cjs")
async function main() {
  const { values } = parseArgs({ options: { ca: { type: "string" }, apply: { type: "boolean", default: false } } })
  const root = path.resolve(__dirname, "..")
  loadEnvConfig(root)
  const client = await databaseClient(values.ca)
  try {
    await client.query(values.apply ? "BEGIN" : "BEGIN READ ONLY")
    await client.query("SET LOCAL lock_timeout = '5s'")
    const inspect = async () => (await client.query("SELECT data_type, is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='Playlist' AND column_name='position'")).rows[0]
    const before = await inspect()
    if (before && (before.data_type !== "integer" || before.is_nullable !== "YES")) throw Error("Unexpected Playlist.position definition")
    if (values.apply) {
      await client.query(await fs.readFile(path.join(root, "prisma/sql/personal-playlist-order.sql"), "utf8"))
      if ((await inspect())?.data_type !== "integer") throw Error("Playlist.position unavailable")
    }
    await client.query("COMMIT")
    console.log(JSON.stringify({ mode: values.apply ? "applied" : "read-only", positionPreviouslyAvailable: Boolean(before), playlistContentsUnchanged: true }))
  } catch (error) { await client.query("ROLLBACK").catch(() => {}); throw error }
  finally { await client.end() }
}
main().catch(error => { console.error("Playlist order setup failed:", error.code || error.name); process.exitCode = 1 })
