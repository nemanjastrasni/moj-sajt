/* eslint-disable @typescript-eslint/no-require-imports -- Server-rendered UI regression fixtures. */
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node", jsx: "react-jsx" } })
const { test } = require("node:test")
const assert = require("node:assert/strict")
const Module = require("node:module")
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const original = Module._load
Module._load = function(request, parent, isMain) {
  if (request === "next/link") return ({ children, ...props }) => React.createElement("a", props, children)
  if (request === "next/image") return () => null
  if (request === "next/navigation") return { useRouter: () => ({ refresh() {} }) }
  if (request.endsWith(".module.css")) return { button: "button", primary: "primary", danger: "danger" }
  if (request === "@/app/components/UiText") return ({ text }) => text
  if (request === "@/app/components/AdminPresence") return {
    AdminPresenceProvider: ({ children }) => children,
    GuestPresenceList: () => React.createElement("p", null, "Gosti trenutno online"),
    UserPresenceCells: () => null,
  }
  if (request === "@/lib/adminSongs/client") return {}
  return original.call(this, request, parent, isMain)
}
let View
try { View = require("../app/(sr)/admin/korisnici/AdminUsersView.tsx").default }
finally { Module._load = original }
const active = { id: "active", email: "active@example.test", name: "Active", city: null, birthYear: null, image: null, role: "user", banned: false }
const blocked = { ...active, id: "blocked", email: "blocked@example.test", banned: true }
const render = (users, status) => renderToStaticMarkup(React.createElement(View, { users, actorId: "admin", snapshot: null, status }))

test("default list contains only active users and shows both category counts", () => {
  const html = render([active, blocked])
  assert.match(html, /active@example.test/)
  assert.doesNotMatch(html, /blocked@example.test/)
  assert.match(html, /Aktivni nalozi \(1\)/)
  assert.match(html, /Blokirani nalozi \(1\)/)
  assert.match(html, /Blokiraj/)
  assert.match(html, /href="\/admin\/korisnici"[^>]*aria-current="page"/)
})

test("blocked list exposes unblock instead of role promotion and keeps guest presence", () => {
  const html = render([active, blocked], "blocked")
  assert.match(html, /blocked@example.test/)
  assert.doesNotMatch(html, /active@example.test|Postavi za admina|>Blokiraj</)
  assert.match(html, />Odblokiraj</)
  assert.match(html, /Gosti trenutno online/)
  assert.match(html, /href="\/admin\/korisnici\?status=blocked"[^>]*aria-current="page"/)
})

test("status changes move accounts and update counts, including the last blocked account", () => {
  const afterBan = [{ ...active, banned: true }, blocked]
  assert.doesNotMatch(render(afterBan), /active@example.test|blocked@example.test/)
  assert.match(render(afterBan), /Nema aktivnih naloga/)
  assert.match(render(afterBan, "blocked"), /Blokirani nalozi \(2\)/)
  const afterUnban = [active, { ...blocked, banned: false }]
  assert.match(render(afterUnban), /blocked@example.test/)
  assert.match(render(afterUnban), /Aktivni nalozi \(2\)/)
  assert.match(render(afterUnban, "blocked"), /Nema blokiranih naloga/)
  assert.match(render(afterUnban, "blocked"), /Blokirani nalozi \(0\)/)
})

test("the signed-in admin cannot block their own account", () => {
  const html = render([{ ...active, id: "admin", role: "admin" }])
  assert.doesNotMatch(html, />Blokiraj</)
})
