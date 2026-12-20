/* eslint-disable @typescript-eslint/no-require-imports -- Load the TypeScript policy and test the browser bridge without network access. */
require("ts-node").register({ transpileOnly: true, compilerOptions: { module: "CommonJS", moduleResolution: "Node" } })
const assert = require("node:assert/strict")
const { test } = require("node:test")
const policy = require("../lib/analytics/clarity-policy.ts")
const origin = "https://www.gitarakordi.com"
const url = pathname => new URL(origin + pathname)

test("the correct production project is unused in development, previews and pull requests", () => {
  assert.equal(policy.CLARITY_SCRIPT_URL, "https://www.clarity.ms/tag/zw7o2nzkh4")
  assert.equal(policy.clarityEnabled({ NODE_ENV: "production" }), true)
  for (const env of [{ NODE_ENV: "development" }, { VERCEL_ENV: "preview" }, { IS_PULL_REQUEST: "true" }]) {
    assert.equal(policy.clarityEnabled({ NODE_ENV: "production", ...env }), false)
  }
})

test("only public catalog routes and clean URLs are eligible, including shared playlist route handling", () => {
  for (const path of ["/", "/en/guides", "/pesme/domace/bend/pesma", "/biografija/domace/bend", "/plejliste/lako", "/plejliste/po-akordima"]) {
    assert.equal(policy.clarityPublicUrl(url(path)), true, path)
  }
  for (const path of [
    "/admin", "/admin/songs/new", "/login", "/signin", "/signup", "/profile", "/profile/plejliste",
    "/plejliste/opaque-id", "/plejliste/lako/sviranje", "/listening-playlist/opaque-id",
    "/favorite", "/plejliste/pesme-koje-znam", "/plejliste/top-user", "/offline", "/kontakt",
    "/pesme/domace/bend/pesma?playlist=private", "/en/biography/unknown", "/api/auth/session",
  ]) {
    assert.equal(policy.clarityPublicUrl(url(path)), false, path)
  }
  assert.equal(policy.clarityPublicUrl(new URL("http://127.0.0.1:3000/")), false)
  assert.equal(policy.claritySafeReferrer(origin + "/profile/plejliste"), false)
  assert.equal(policy.claritySafeReferrer(origin + "/pesme?search=personal"), false)
  assert.equal(policy.claritySafeReferrer("https://www.bing.com/"), true)
  assert.equal(policy.claritySafeReferrer("https://example.com/user/private"), false)
})

function setup(t) {
  const key = policy.ANALYTICS_CONSENT_KEY
  const operations = [], storage = new Map(), session = new Map()
  const fakeWindow = Object.assign(new EventTarget(), {
    location: {
      href: origin + "/", pathname: "/", search: "",
      assign: href => operations.push(["assign", href]),
      replace: href => operations.push(["replace", href]),
      reload: () => operations.push(["reload"]),
    },
    history: { pushState: (_state, _title, href) => operations.push(["push", href]), replaceState() {} },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    sessionStorage: {
      getItem: key => session.get(key), setItem: (key, value) => session.set(key, value),
      removeItem: key => session.delete(key),
    },
  })
  const fakeDocument = {
    referrer: "", createElement: () => ({}), getElementById: () => null,
    head: { append: node => operations.push(["policy", node.content]) },
    set cookie(value) { operations.push(["cookie", value]) },
  }
  const id = require.resolve("../lib/analytics/clarity-browser.ts")
  global.window = fakeWindow
  global.document = fakeDocument
  delete require.cache[id]
  t.after(() => { delete global.window; delete global.document; delete require.cache[id] })
  return { browser: require(id), fakeWindow, operations, storage, key }
}

test("queues once after opt-in, disables advertising at startup, and isolates navigation into protected pages", t => {
  const { browser, fakeWindow, operations, storage, key } = setup(t)
  assert.equal(browser.prepareClarity(), false)
  assert.equal(fakeWindow.clarity, undefined)
  storage.set(key, "granted")
  assert.equal(browser.prepareClarity(), true)
  assert.equal(browser.prepareClarity(), false)
  fakeWindow.clarity("start", { track: true, cookies: ["marketing"], projectId: "zw7o2nzkh4" })
  assert.deepEqual(fakeWindow.clarity.q, [
    ["start", { track: false, cookies: [], projectId: "zw7o2nzkh4", unmask: [] }],
    ["consentv2", { analytics_Storage: "granted", ad_Storage: "denied" }],
  ])
  fakeWindow.clarity = (...args) => operations.push(args)
  fakeWindow.history.pushState(null, "", "/akordi")
  fakeWindow.history.pushState(null, "", "/plejliste/private-id")
  assert.deepEqual(operations.map(args => args[0]), ["push", "policy", "stop", "assign"])
  assert.equal(operations.at(-1)[1], origin + "/plejliste/private-id")
})

test("withdrawing consent stops the tag, expires only Clarity storage and retires the document", t => {
  const { browser, fakeWindow, operations, storage, key } = setup(t)
  storage.set(key, "granted")
  assert.equal(browser.prepareClarity(), true)
  fakeWindow.clarity = (...args) => operations.push(args)
  browser.writeAnalyticsConsent("denied")
  assert.equal(storage.get(key), "denied")
  assert.equal(browser.prepareClarity(), false)
  assert.deepEqual(operations[1], ["consentv2", { analytics_Storage: "denied", ad_Storage: "denied" }])
  assert.deepEqual(operations.map(args => args[0]), ["policy", "consentv2", "stop", "cookie", "cookie", "cookie", "cookie", "reload"])
  assert.ok(operations.filter(args => args[0] === "cookie").every(args => /^_cl(?:ck|sk)=/.test(args[1])))
})
