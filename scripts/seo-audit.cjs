/* eslint-disable @typescript-eslint/no-require-imports -- Offline audit and strictly loopback-only capture. */
const fs = require('node:fs'), path = require('node:path'), { parseArgs } = require('node:util')
const { load } = require('cheerio'), ts = require('typescript')
const { PRIMARY_SITE_URL } = require('../lib/seo/domain.cjs')
const ROOT = path.resolve(__dirname, '..')
const walk = dir => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]) : []
const absolute = url => { try { return url ? new URL(url, PRIMARY_SITE_URL).href : null } catch { return null } }
function inspectHtml(html, route, transport = {}) {
  const $ = load(html), errors = [], warnings = []
  if (transport.status >= 300 && transport.status < 400) return { route, ...transport, redirect: transport.headers?.location || null, canonical: '', alternates: {}, links: [], errors: [], warnings: [] }
  const title = $('title').first().text().trim(), description = $('meta[name="description"]').first().attr('content') || ''
  const canonical = $('link[rel="canonical"]').first().attr('href') || '', lang = $('html').attr('lang') || ''
  const robots = $('meta[name="robots"]').attr('content') || ''
  const noindex = /noindex/i.test(robots + ' ' + (transport.headers?.['x-robots-tag'] || ''))
  const alternateEntries = $('link[rel="alternate"][hreflang]').toArray().map(el => [$(el).attr('hreflang').toLowerCase(), $(el).attr('href')])
  const alternates = Object.fromEntries(alternateEntries)
  if (Object.keys(alternates).length < alternateEntries.length) errors.push('duplicate-hreflang-language')
  if (alternateEntries.length && (!absolute(canonical) || absolute(alternates[lang.toLowerCase()]) !== absolute(canonical))) errors.push('missing-self-hreflang')
  if (!title) errors.push('missing-title')
  if (!description && !noindex) errors.push('missing-description')
  if (!noindex && description && (description.length < 120 || description.length > 160)) warnings.push('description-outside-120-160')
  if (!noindex && title.length > 70) warnings.push('long-title-review-without-truncating-identity')
  if (!canonical && !noindex) errors.push('missing-canonical')
  if ($('link[rel="canonical"]').length > 1) errors.push('multiple-canonicals')
  if ($('meta[name="description"]').length > 1) errors.push('multiple-descriptions')
  if (canonical) { try { const url = new URL(canonical); if (url.origin !== PRIMARY_SITE_URL) errors.push('noncanonical-origin'); if (url.hash || /(?:playlist|favorite|from)=/.test(url.search)) errors.push('private-context-in-canonical') } catch { errors.push('invalid-canonical') } }
  if (lang.toLowerCase() !== (route === '/en' || route.startsWith('/en/') ? 'en' : 'sr-latn')) errors.push('wrong-server-html-language')
  if (!noindex && $('h1').length !== 1) warnings.push('expected-one-h1')
  if ($('main main').length) warnings.push('nested-main')
  const schemas = [], types = new Set()
  function visit(value) { if (!value || typeof value !== 'object') return; if (value['@type']) for (const type of [value['@type']].flat()) types.add(type); for (const child of Object.values(value)) if (typeof child === 'object') Array.isArray(child) ? child.forEach(visit) : visit(child) }
  for (const el of $('script[type="application/ld+json"]').toArray()) { try { const json = JSON.parse($(el).text()); schemas.push(json); visit(json) } catch { errors.push('invalid-json-ld') } }
  if (types.has('Product')) errors.push('inapplicable-product-schema')
  if (!schemas.length && !noindex) warnings.push('no-structured-data')
  const links = [...new Set($('a[href]').toArray().filter(el => !/(?:^|\s)nofollow(?:\s|$)/.test($(el).attr('rel') || '')).flatMap(el => { try { const url = new URL($(el).attr('href'), new URL(route, PRIMARY_SITE_URL)); return url.origin === PRIMARY_SITE_URL ? [url.pathname] : [] } catch { return [] } }))]
  if (Buffer.byteLength(html) > 500000) warnings.push('html-over-500kb')
  if (transport.status && transport.status !== 200) errors.push('http-' + transport.status)
  return { route, ...transport, title, description, descriptionLength: description.length, canonical, lang, robots, noindex, alternates, h1Count: $('h1').length, htmlBytes: Buffer.byteLength(html), schemaTypes: [...types], schemas, links, errors, warnings }
}
function inspectSitemap(xml, source) {
  const $ = load(xml, { xml: true }), errors = [], urls = $('url > loc').toArray().map(el => $(el).text()), maps = $('sitemap > loc').toArray().map(el => $(el).text())
  if (!$('urlset,sitemapindex').length) errors.push('invalid-sitemap-root')
  if (urls.length > 50000 || Buffer.byteLength(xml) > 50 * 1024 * 1024) errors.push('sitemap-limit')
  if (new Set(urls.map(url => absolute(url) ?? url)).size !== urls.length) errors.push('duplicate-sitemap-urls')
  for (const url of [...urls, ...maps]) { try { const parsed = new URL(url); if (parsed.origin !== PRIMARY_SITE_URL || parsed.hash) errors.push('noncanonical-sitemap-url:' + url); if (/^\/(?:admin|api|profile|favorite|signin|login|signup)(?:\/|$)/.test(parsed.pathname)) errors.push('private-sitemap-url:' + url) } catch { errors.push('invalid-sitemap-url') } }
  for (const el of $('lastmod').toArray()) { const date = $(el).text(); if (!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date.slice(0, 10)) errors.push('invalid-lastmod') }
  return { source, urls, maps, errors }
}
function checkGraph(pages, sitemaps) {
  // Join by the URL actually fetched; indexing by declared canonical hides
  // precisely the redirected and noncanonical sitemap entries we need to flag.
  const byRequested = new Map(pages.filter(p => p.status !== 304).map(p => [absolute(p.route), p]))
  const incoming = new Map()
  for (const page of new Map(pages.map(p => [p.route, p])).values()) for (const link of page.links) if (link !== page.route) incoming.set(link, (incoming.get(link) || 0) + 1)
  for (const page of pages) {
    page.incomingInCapturedSubset = incoming.get(page.route) || 0
    for (const [language, url] of Object.entries(page.alternates)) {
      if (language === 'x-default') continue
      const other = byRequested.get(absolute(url))
      if (!other) { page.warnings.push('alternate-not-captured:' + language); continue }
      if (other.status && other.status !== 200) { page.errors.push('alternate-http-' + other.status + ':' + language); continue }
      if (absolute(other.canonical) !== absolute(url)) page.errors.push('alternate-noncanonical:' + language)
      if (other.noindex) page.errors.push('alternate-noindex:' + language)
      if (absolute(other.alternates[page.lang.toLowerCase()]) !== absolute(page.canonical) || !absolute(page.canonical)) page.errors.push('nonreciprocal-hreflang:' + language)
      if (language.toLowerCase() !== other.lang.toLowerCase()) page.errors.push('alternate-language-mismatch:' + language)
    }
  }
  const seen = new Set()
  for (const map of new Map(sitemaps.map(s => [s.source, s])).values()) for (const url of map.urls) {
    const target = absolute(url) ?? url
    if (seen.has(target)) map.errors.push('duplicate-across-sitemaps:' + url)
    seen.add(target)
    const page = byRequested.get(absolute(url))
    if (!page) continue
    if (page.status && page.status !== 200) { map.errors.push('sitemap-http-' + page.status + ':' + url); continue }
    if (page.noindex) map.errors.push('noindex-in-sitemap:' + url)
    if (page.canonical && absolute(page.canonical) !== absolute(url)) map.errors.push('noncanonical-in-sitemap:' + url)
  }
}
function redirectsReport() {
  const rules = [...require('../lib/seo/legacy-redirects.json'), ...require('../lib/seo/exact-song-redirects.json')], map = new Map(rules.map(r => [r.source, r.destination]))
  return { count: rules.length, chains: rules.filter(r => map.has(r.destination)).map(r => ({ source: r.source, destination: r.destination, final: map.get(r.destination) })) }
}
function sourceRoutes() {
  return walk(path.join(ROOT, 'app')).filter(f => /[\\/]page\.tsx$/.test(f)).map(file => {
    const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true), metadataCalls = []
    const visit = node => { if (ts.isCallExpression(node) && node.expression.getText(source) === 'publicPageMetadata') metadataCalls.push(node.arguments.map(a => ts.isStringLiteral(a) ? a.text : { expression: a.getText(source) })); ts.forEachChild(node, visit) }; visit(source)
    const route = '/' + path.relative(path.join(ROOT, 'app'), path.dirname(file)).replaceAll('\\', '/').split('/').filter(s => s && !/^\(.*\)$/.test(s)).join('/')
    return { route, file: path.relative(ROOT, file).replaceAll('\\', '/'), metadataCalls, hasGenerateMetadata: /export (?:async )?function generateMetadata/.test(source.text), sourceOnly: true }
  })
}
function readTsv(file) {
  let input = fs.readFileSync(file); const text = input[0] === 0xff && input[1] === 0xfe ? input.toString('utf16le').replace(/^\uFEFF/, '') : input.toString('utf8').replace(/^\uFEFF/, '')
  // RFC-style quoted records, including multiline JSON/schema cells.
  const rows = []; let row = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++ } else quoted = !quoted } else if (!quoted && (c === '\t' || c === '\n')) { row.push(cell.replace(/\r$/, '')); cell = ''; if (c === '\n') { if (row.some(Boolean)) rows.push(row); row = [] } } else cell += c }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row) }
  const headers = rows.shift() || []; return rows.map(values => Object.fromEntries(headers.map((h, i) => [h, values[i] || ''])))
}
async function capture(base, routes, out) {
  const origin = new URL(base)
  if (!['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) || !['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw Error('Capture is restricted to a loopback server origin. Production crawling is deliberately unavailable.')
  const samples = []
  for (const route of routes) {
    const target = new URL(route, origin); if (!route.startsWith('/') || route.startsWith('//') || target.origin !== origin.origin || target.pathname !== route || target.search || target.hash) throw Error('Use canonical public paths without credentials or query context.')
    if (/^\/(?:admin|api|profile|favorite|login|signin|signup|listening-playlist|predlozi-pesmu|moji-predlozi)(?:\/|$)/.test(route) || /^\/plejliste\/(?:pesme-koje-znam|top-user)(?:\/|$)/.test(route)) throw Error('Private capture path is not allowed.')
    for (const run of ['first', 'repeat']) { const start = performance.now(); const response = await fetch(target, { redirect: 'manual', signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'GitarAkordi-Local-SEO-Audit/1.0', 'accept': 'text/html' } }); const ttfbMs = performance.now() - start, html = await response.text(); const headers = Object.fromEntries(['cache-control', 'x-nextjs-cache', 'x-vercel-cache', 'location', 'x-robots-tag'].flatMap(k => response.headers.has(k) ? [[k, response.headers.get(k)]] : [])); const file = 'page-' + samples.length + (route.endsWith('.xml') ? '.xml' : '.html'); fs.writeFileSync(path.join(out, file), html); samples.push({ route, file, run, status: response.status, ttfbMs, totalMs: performance.now() - start, headers }) }
  }
  fs.writeFileSync(path.join(out, 'capture.json'), JSON.stringify(samples, null, 2)); return samples
}
async function main() {
  const { values } = parseArgs({ options: { out: { type: 'string', default: 'reports/seo-audit' }, html: { type: 'string' }, ahrefs: { type: 'string' }, catalog: { type: 'string' }, 'base-url': { type: 'string' }, routes: { type: 'string' }, 'skip-build': { type: 'boolean', default: false } } })
  const out = path.resolve(ROOT, values.out); fs.mkdirSync(out, { recursive: true })
  const report = { generatedAt: new Date().toISOString(), scope: 'Offline source/build/catalog audit. Network capture accepts loopback only. First/repeat are observations, not proof of a platform cold start. No production requests, database reads or writes.', routes: sourceRoutes(), redirects: redirectsReport(), pages: [], sitemaps: [], ahrefs: [], catalog: [], artifactErrors: [] }
  if (values['base-url']) { if (!values.routes) throw Error('--routes is required for loopback capture'); await capture(values['base-url'], fs.readFileSync(values.routes, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean), out) }
  for (const dir of [...(values['skip-build'] ? [] : [path.join(ROOT, '.next/server/app')]), ...(values.html ? [path.resolve(values.html)] : []), ...(values['base-url'] ? [out] : [])]) {
    const manifest = fs.existsSync(path.join(dir, 'capture.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'capture.json'), 'utf8')) : []
    for (const file of walk(dir).filter(f => /\.(?:html|xml)$/.test(f))) {
      const text = fs.readFileSync(file, 'utf8'), metaFile = file.replace(/\.html$/, '.meta')
      let artifact = {}
      if (file.endsWith('.html') && fs.existsSync(metaFile)) { try { artifact = JSON.parse(fs.readFileSync(metaFile, 'utf8')) } catch { report.artifactErrors.push('Invalid or incomplete build metadata: ' + path.relative(ROOT, metaFile)) } }
      const transport = manifest.find(s => path.resolve(dir, s.file) === file) || artifact
      let route = transport?.route || '/' + path.relative(dir, file).replaceAll('\\', '/').replace(/(?:^|\/)\([^/]+\)/g, '').replace(/^\//, '').replace(/\.html$/, '').replace(/(?:^|\/)index$/, '')
      if (route === '/_not-found') continue
      if (file.endsWith('.xml')) report.sitemaps.push(inspectSitemap(text, route)); else report.pages.push(inspectHtml(text, route, transport))
    }
  }
  if (values.ahrefs) for (const file of walk(path.resolve(values.ahrefs)).filter(f => /\.csv$/i.test(f) && /gitarakordi_16-dec-2026/.test(path.basename(f)))) { const rows = readTsv(file); report.ahrefs.push({ file: path.basename(file), count: rows.length, rows }) }
  if (values.catalog) {
    require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', moduleResolution: 'Node' } })
    const Module = require('node:module'), previous = Module._load
    Module._load = function (name, parent, main) { return previous.call(this, name.startsWith('@/') ? path.join(ROOT, name.slice(2)) : name, parent, main) }
    const { songMetadataText, biographyMetadataText } = require('../lib/seo/content.ts'), { descriptionForPage } = require('../lib/seo/descriptions.ts')
    Module._load = previous
    const snapshot = JSON.parse(fs.readFileSync(path.resolve(values.catalog), 'utf8'))
    for (const song of snapshot.songs || []) { const route = '/pesme/' + [song.artist.category, song.artist.slug, song.slug].map(encodeURIComponent).join('/'), copy = songMetadataText(song); report.catalog.push({ route, title: copy.title, description: descriptionForPage(copy.description, route), index: copy.index }) }
    for (const artist of snapshot.artists || []) { const route = '/biografija/' + [artist.category, artist.slug].map(encodeURIComponent).join('/'), copy = biographyMetadataText(artist); report.catalog.push({ route, title: copy.title, description: descriptionForPage(copy.description, route) }) }
  }
  checkGraph(report.pages, report.sitemaps)
  report.summary = { sourceRoutes: report.routes.length, htmlSamples: report.pages.length, sitemapFiles: report.sitemaps.length, catalogEntries: report.catalog.length, errors: report.pages.reduce((n, p) => n + p.errors.length, 0) + report.sitemaps.reduce((n, p) => n + p.errors.length, 0) + report.artifactErrors.length, warnings: report.pages.reduce((n, p) => n + p.warnings.length, 0), coverage: report.catalog.length ? 'provided-public-snapshot' : 'No complete public catalog snapshot supplied; dynamic content is unverified.' }
  fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify(report, null, 2))
  fs.writeFileSync(path.join(out, 'audit.md'), `# Lokalni SEO audit\n\n${report.scope}\n\n${JSON.stringify(report.summary, null, 2)}\n\n` + report.pages.filter(p => p.errors.length || p.warnings.length).map(p => `- ${p.route}: ${[...p.errors, ...p.warnings].join(', ')}`).join('\n'))
  console.log(JSON.stringify({ ...report.summary, report: path.join(out, 'audit.json') }))
  if (report.summary.errors) process.exitCode = 1
}
module.exports = { inspectHtml, inspectSitemap, checkGraph, sourceRoutes, readTsv, capture }
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1 })
