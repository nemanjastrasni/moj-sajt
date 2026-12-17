/* eslint-disable @typescript-eslint/no-require-imports -- Isolated Node fixtures load TypeScript components through CommonJS. */
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node", jsx: "react-jsx" } })
const { test } = require("node:test")
const assert = require("node:assert/strict")
const path = require("node:path")
const Module = require("node:module")
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const cheerio = require("cheerio")
let session = null, pathname = "/kontakt"
const original = Module._load
Module._load = function(request, parent, isMain) {
  if (request === "next-auth/react") return { useSession: () => ({ data: session, status: session ? "authenticated" : "unauthenticated" }), signOut: () => {} }
  if (request === "next/navigation") return { usePathname: () => pathname, useRouter: () => ({ push: () => {} }) }
  if (request === "next/link") return { __esModule: true, default: props => { const dom = { ...props }; delete dom.prefetch; return React.createElement("a", dom) } }
  if (request === "next/image") return { __esModule: true, default: props => { const dom = { ...props }; delete dom.unoptimized; return React.createElement("img", dom) } }
  if (request === "./TunerButton" || request === "./MetronomeButton") return { __esModule: true, default: () => React.createElement("button", { "data-audio-tool": request }, request) }
  if (request.endsWith(".module.css")) return {}
  if (request.startsWith("@/")) request = path.join(__dirname, "..", request.slice(2))
  return original.call(this, request, parent, isMain)
}
let Menu, BackButton, HeaderSearch
try {
  Menu = require("../app/components/Menu.tsx").default
  BackButton = require("../app/components/BackButton.tsx").default
  HeaderSearch = require("../app/components/HeaderSearch.tsx").default
} finally { Module._load = original }

const render = component => cheerio.load(renderToStaticMarkup(component))
const { pageShareUrl } = require("../lib/navigation/share.ts")

test("only public page routes offer the header share control and songs use their own tools", () => {
  session = null
  for (const route of ["/", "/en/guitar-scales", "/biografija/strane/bread", "/pesme/strane/slovo/b", "/plejliste/veoma-lako"]) {
    pathname = route
    assert.equal(render(React.createElement(Menu))('.header-tool-buttons button[aria-label="Podeli ovu stranicu"]').length, 1, route)
  }
  for (const route of ["/pesme/strane/bread/if", "/admin/korisnici", "/profile/plejliste", "/plejliste/pesme-koje-znam", "/plejliste/private-id", "/listening-playlist/private-id", "/login"]) {
    pathname = route
    assert.equal(render(React.createElement(Menu))('button[aria-label="Podeli ovu stranicu"]').length, 0, route)
  }
})

test("shared song links drop playlist context and public catalog links preserve their filters", () => {
  const songPath = "/pesme/domace/bend/no%C4%87"
  assert.equal(pageShareUrl(new URL("https://example.com" + songPath + "?playlist=%2Fplejliste%2Fprivate-id&play=1"), songPath), "https://example.com" + songPath)
  assert.equal(pageShareUrl(new URL("https://example.com/plejliste/veoma-lako?category=strane&page=2&ref=extra")), "https://example.com/plejliste/veoma-lako?category=strane&page=2")
  assert.equal(pageShareUrl(new URL("https://example.com/plejliste/po-akordima?akord=C%2FE&akord=F%23m&page=2&ref=extra")), "https://example.com/plejliste/po-akordima?akord=C%2FE&akord=F%23m&page=2")
  assert.equal(pageShareUrl(new URL("https://example.com/en/guides#chords")), "https://example.com/en/guides#chords")
})

test("mobile navigation stays collapsed while search has moved to the shared permanent strip", () => {
  session = null; pathname = "/kontakt"
  const $ = render(React.createElement(Menu))
  const buttons = $(".mobile-header-buttons button")
  assert.equal(buttons.length, 1)
  assert.equal(buttons.last().attr("aria-expanded"), "false")
  assert.equal(buttons.last().attr("aria-label"), "Otvori meni")
  assert.equal($(".header-panel").attr("id"), buttons.last().attr("aria-controls"))
  assert.equal($(".header-panel").attr("data-open"), "false")
  assert.equal($(".site-brand").length, 0)
})

test("anonymous, user and admin menus retain role-aware links and all three song categories", () => {
  for (const role of [null, "user", "admin"]) {
    session = role ? { user: { id: "fixture", role, name: "Fixture", email: "fixture@example.com" } } : null
    const $ = render(React.createElement(Menu))
    assert.equal($(".mobile-menu-content a[href='/admin']").length, role === "admin" ? 1 : 0)
    assert.equal($(".desktop-guitar-nav a[href='/admin']").length, role === "admin" ? 1 : 0)
    assert.equal($(".mobile-account a[href='/profile/plejliste']").length, role ? 1 : 0)
    assert.equal($(".mobile-account a[href='/favorite']").length, 0)
    if (!role) assert.equal($(".mobile-account button").text(), "Prijavi se")
    assert.deepEqual($(".mobile-menu-categories a").toArray().map(node => $(node).attr("href")), ["/pesme/narodne", "/pesme/domace", "/pesme/strane"])
  }
})

test("only one shared audio/settings control set is mounted for desktop and mobile", () => {
  const $ = render(React.createElement(Menu))
  assert.equal($("[data-audio-tool='./TunerButton']").length, 1)
  assert.equal($("[data-audio-tool='./MetronomeButton']").length, 1)
  assert.equal($("[data-theme-toggle]").length, 1)
  assert.equal($(".language-select select").length, 1)
})

test("school replaces the old top-level chords link and remains active for chords, scales and English routes",()=>{
 session=null
 for(const route of ['/skola-gitare','/akordi','/akordi/A','/skale','/en/guitar-scales','/en/guitar-school']){
  pathname=route
  const $=render(React.createElement(Menu))
  assert.equal($('.desktop-guitar-nav a[href="/skola-gitare"][aria-current="page"]').length,1,route)
  assert.equal($('.mobile-menu-grid a[href="/skola-gitare"][aria-current="page"]').length,1,route)
  assert.equal($('.desktop-guitar-nav a[href="/akordi"]').length,0)
 }
})

test("compact Back retains the logical parent and an accessible label, and is absent on home", () => {
  pathname = "/akordi/a"
  const $ = render(React.createElement(BackButton, { compact: true }))
  assert.equal($("a").attr("href"), "/akordi")
  assert.equal($("a").attr("aria-label"), "Nazad")
  assert.equal($("a span.sr-only").text(), "Nazad")
  pathname = "/"
  assert.equal(renderToStaticMarkup(React.createElement(BackButton, { compact: true })), "")
})

test("Vercel root ISR alias renders the same header and Back buttons as the browser root", () => {
  session = null
  pathname = "/"
  const root = renderToStaticMarkup(React.createElement(Menu))
  pathname = "/index"
  const regenerated = renderToStaticMarkup(React.createElement(Menu))
  assert.equal(regenerated, root, "root regeneration must not replace the hydrated header")
  const $ = cheerio.load(regenerated)
  assert.equal($(".responsive-header").attr("data-home"), "true")
  assert.equal($(".mobile-header-back, .desktop-header-back a").length, 0)
  assert.equal(renderToStaticMarkup(React.createElement(BackButton)), "")
  assert.equal(renderToStaticMarkup(React.createElement(BackButton, { compact: true })), "")
  pathname = "/pesme/domace/index"
  assert.equal(render(React.createElement(BackButton))("a").attr("href"), "/pesme/domace")
})

test("permanent search strip is server-renderable, labeled and closed until a query is typed", () => {
  const $ = render(React.createElement(HeaderSearch))
  assert.equal($("[data-header-search] input[role=combobox]").length, 1)
  assert.equal($("input").attr("aria-expanded"), "false")
  assert.equal($("label").attr("for"), $("input").attr("id"))
  assert.equal($("dialog").length, 0)
  assert.equal($(".search-header-brand").attr("href"), "/")
  assert.equal($(".search-header-brand svg[role=img]").attr("aria-label"), "GitarAkordi.com")
})

test("mobile account text is escaped, not injected as markup", () => {
  pathname = "/kontakt"
  session = { user: { id: "fixture", role: "user", name: "<script>unsafe()</script>", email: "<b>mail</b>" } }
  const $ = render(React.createElement(Menu))
  assert.equal($(".mobile-account script, .mobile-account b").length, 0)
  assert.equal($(".mobile-account-name").text(), session.user.name)
  assert.equal($(".mobile-account-email").text(), session.user.email)
})
