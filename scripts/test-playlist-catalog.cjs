/* eslint-disable @typescript-eslint/no-require-imports -- Node tests isolate server reads with fixtures. */
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node", jsx: "react-jsx" } })
const { test } = require("node:test")
const assert = require("node:assert/strict")
const Module = require("node:module"), path = require("node:path")
const { renderToStaticMarkup } = require("react-dom/server")
const React = require("react")
let rows = [], selection, sessionId = "owner", skillLevel = "beginner"
const catalogLinks = [], navigated = []
const original = Module._load
Module._load = function(request, parent, main) {
  if(request==='@/lib/prisma'){const tx={$queryRaw:async()=>rows.map(({lyrics,chords,...row})=>({...row,sourceHash:'changed-fixture'})),song:{findMany:async args=>{selection=args;return rows.filter(row=>args.where.id.in.includes(row.id))}}};return{prisma:{...tx,$transaction:async work=>work(tx),user:{findUnique:async()=>({skillLevel})}}}}
  if (request === "@/lib/playlists/server") return { playlistViewerId: async () => sessionId }
  if (request === "next/cache") return { unstable_cache: fn => fn }
  if (request === "next/navigation") return { useRouter: () => ({ push: target => navigated.push(target) }) }
  if (request === "next/link") return { __esModule: true, default: ({ children, onNavigate, prefetch, ...props }) => {
    if (onNavigate) catalogLinks.push({ href: props.href, navigate: onNavigate, prefetch })
    return React.createElement("a", props, children)
  } }
  if (request === "@/lib/topSongsServer") return { readTopSongs: async category => [fixture("top-song", "C G", category)] }
  if (request.endsWith("UiText")) return { __esModule: true, default: ({ text, values = {} }) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]), CategoryLabel: ({ value }) => value, useI18n: () => ({ t: value => value, locale: "sr" }) }
  if (request.endsWith(".module.css")) return { __esModule: true, default: new Proxy({}, { get: (_, key) => key }) }
  if (request.startsWith("@/")) request = path.join(__dirname, "..", request.slice(2))
  return original.call(this, request, parent, main)
}
let Catalog, ForSkill, ByChords, publicCatalogPage, topPages
try {
  Catalog = require("../app/components/PlaylistCatalog.tsx").default
  ForSkill = require("../app/(sr)/plejliste/pesme-koje-znam/page.tsx").default
  ByChords = require("../app/(sr)/plejliste/po-akordima/page.tsx").default
  publicCatalogPage = require("../lib/playlists/catalog-server.ts").publicCatalogPage
  topPages = ["domace", "narodne", "strane"].map(category => [category, require("../app/(sr)/top-50/" + category + "/page.tsx").default])
}
finally { Module._load = original }
const fixture = (id, lyrics = "C G Am", category = "domace") => ({ id, title: id, slug: id, category, lyrics, chords: null, difficulty: "beginner", artist: { name: "Band", slug: "band" } })
async function catalogHtml(slug, page, category) {
  return renderToStaticMarkup(Catalog({ slug, listing: await publicCatalogPage(slug, category ?? null, page), category }))
}
test("filtered catalog HTML links to canonical songs and normal navigation retains the source page and category", async () => {
  rows = Array.from({ length: 61 }, (_, index) => fixture("song-" + index)); rows.push(fixture("hard", "E(#9) A7"))
  catalogLinks.length = 0
  const html = await catalogHtml("veoma-lako", "2", "domace")
  assert.ok(html.includes("song-50")); assert.ok(!html.includes("song-49")); assert.ok(!html.includes("E(#9)"))
  assert.match(html, /href="\/pesme\/domace\/band\/song-50"/)
  assert.doesNotMatch(html, /href="[^"]*\?playlist=/)
  assert.ok(html.includes("61"))
  const link = catalogLinks.find(item => item.href.endsWith("/song-50"))
  assert.equal(link.prefetch, false)
  let prevented = false
  link.navigate({ preventDefault: () => { prevented = true } })
  assert.equal(prevented, true)
  const destination = new URL(navigated.pop(), "https://site.test")
  assert.equal(destination.pathname, link.href)
  assert.equal(destination.searchParams.get("playlist"), "/plejliste/veoma-lako?page=2&category=domace")
  assert.equal(selection.select.lyrics, true)
})
test("all public Top 50 lists expose canonical song anchors and retain their own return destinations", async () => {
  for (const [category, Page] of topPages) {
    catalogLinks.length = 0
    const html = renderToStaticMarkup(await Page())
    const href = "/pesme/" + category + "/band/top-song"
    assert.ok(html.includes(`href="${href}"`))
    assert.doesNotMatch(html, /href="[^"]*\?playlist=/)
    const link = catalogLinks.find(item => item.href === href)
    assert.equal(link.prefetch, false)
    link.navigate({ preventDefault() {} })
    assert.equal(new URL(navigated.pop(), "https://site.test").searchParams.get("playlist"), "/top-50/" + category)
  }
})
test("an empty valid filter stays empty and category filtering does not leak another category", async () => {
  rows = [fixture("folk", "C G", "narodne"), fixture("foreign", "E(#9)", "strane")]
  const empty = await catalogHtml("veoma-lako", undefined, "strane")
  assert.ok(empty.includes("Nema pesama u ovom izboru.")); assert.ok(!empty.includes("folk")); assert.ok(!empty.includes("foreign"))
  const foreign = await catalogHtml("strane")
  assert.ok(foreign.includes("foreign")); assert.ok(!foreign.includes("folk"))
})

test("exact chord results link back to the same selection and page", async () => {
  rows = [...Array.from({ length: 51 }, (_, index) => fixture("exact-" + index)), fixture("extra-chord", "C G Am F")]
  catalogLinks.length = 0
  const html = renderToStaticMarkup(await ByChords({ searchParams: Promise.resolve({ akord: ["Am", "C", "G"], page: "2" }) }))
  assert.match(html, /exact-50/)
  assert.doesNotMatch(html, /exact-49|extra-chord/)
  assert.match(html, /href="\/plejliste\/po-akordima\?akord=Am&amp;akord=C&amp;akord=G"/)
  const link = catalogLinks.find(item => item.href.endsWith("/exact-50"))
  link.navigate({ preventDefault() {} })
  assert.equal(new URL(navigated.pop(), "https://site.test").searchParams.get("playlist"), "/plejliste/po-akordima?akord=Am&akord=C&akord=G&page=2")
})
test("songs I can play uses the current account skill instead of the old hardcoded beginner field", async () => {
  rows = [fixture("simple"), fixture("barre", "F#m Bm E"), fixture("altered", "E(#9) A7")]
  sessionId = "owner"; skillLevel = "beginner"
  const beginner = renderToStaticMarkup(await ForSkill({}))
  assert.ok(beginner.includes("simple")); assert.ok(!beginner.includes("barre")); assert.ok(!beginner.includes("altered"))
  skillLevel = "advanced"
  const advanced = renderToStaticMarkup(await ForSkill({}))
  assert.ok(advanced.includes("barre")); assert.ok(advanced.includes("altered"))
  sessionId = null
  assert.equal(renderToStaticMarkup(await ForSkill({})), "<p>Nisi ulogovan</p>")
})
