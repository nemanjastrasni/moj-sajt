/* eslint-disable @typescript-eslint/no-require-imports -- Isolated public SSR, attribution and offline audit regressions. */
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', moduleResolution: 'Node', jsx: 'react-jsx' } })
const { test } = require('node:test'), assert = require('node:assert/strict'), Module = require('node:module'), path = require('node:path'), fs = require('node:fs'), vm = require('node:vm')
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server'), { load } = require('cheerio')
const ROOT = path.resolve(__dirname, '..'), original = Module._load
let rows = []
Module._load = function (request, parent, main) {
  if (request === 'next/font/google') return { Poppins: () => ({ className: 'same-font' }) }
  if (request.endsWith('.css')) return {}
  if (request === '../providers' || /\/(?:MusicWorkspace)$/.test(request)) return { __esModule: true, default: ({ children }) => children }
  if (request === 'next/link') return { __esModule: true, default: props => { const clean = { ...props }; delete clean.prefetch; return React.createElement('a', clean, clean.children) } }
  if (request === 'next/navigation') return { notFound: () => { throw Object.assign(Error('not found'), { status: 404 }) }, permanentRedirect: url => { throw Object.assign(Error('redirect'), { status: 308, url }) } }
  if (request === '@/lib/artistWikiServer') return { allArtistWikiCredits: async () => rows }
  if (/\/(?:Menu|HeaderSearch|PageLoading|FooterPartnerAds)$/.test(request)) return { __esModule: true, default: () => null }
  if (request.startsWith('@/')) request = path.join(ROOT, request.slice(2))
  return original.call(this, request, parent, main)
}
let sr, en, credits, wiki, first, paged, detail, photos, photoManifest, data, metadata, routes
try {
  sr = require('../app/(sr)/layout.tsx'); en = require('../app/en/layout.tsx'); credits = require('../lib/seo/credits.ts')
  wiki = require('../app/components/WikiCredits.tsx').default; first = require('../app/(sr)/wiki-izvori/page.tsx'); paged = require('../app/(sr)/wiki-izvori/strana/[page]/page.tsx'); detail = require('../app/(sr)/wiki-izvori/izvodjac/[id]/page.tsx')
  photos = require('../app/components/PhotoCredits.tsx').default; photoManifest = require('../public/artist-photos/manifest.json'); data = require('../lib/seo/structured-data.ts'); metadata = require('../lib/seo/metadata.ts'); routes = require('../lib/i18n/routes.ts')
} finally { Module._load = original }
const render = node => load(renderToStaticMarkup(node))
test('both root layouts emit the correct HTML language before any JavaScript runs', () => {
  for (const [layout, language] of [[sr, 'sr-Latn'], [en, 'en']]) {
    const $ = render(React.createElement(layout.default, null, React.createElement('h1', null, 'Content')))
    assert.equal($('html').attr('lang'), language); assert.equal($('body h1').text(), 'Content'); assert.equal($('html').length, 1)
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'app/layout.tsx')))
})

test('each server-rendered document has one official Organization and the website refers to its ID', () => {
  const expectedId = 'https://www.gitarakordi.com/#organization'
  const organization = data.organizationData()
  assert.equal(organization['@type'], 'Organization'); assert.equal(organization['@id'], expectedId)
  assert.equal(organization.name, 'GitarAkordi'); assert.equal(organization.url, 'https://www.gitarakordi.com/')
  assert.equal(organization.logo, 'https://www.gitarakordi.com/brand/gitarakordi-guitar.svg')
  assert.equal(new URL(organization.logo).search, '')
  assert.match(fs.readFileSync(path.join(ROOT, 'public/brand/gitarakordi-guitar.svg'), 'utf8'), /aria-label="GitarAkordi.com"/)
  assert.match(organization.description, /Akordi za gitaru i tekstovi/)
  assert.deepEqual(organization.sameAs, ['https://www.instagram.com/gitarakordi/', 'https://www.facebook.com/gitarakordi/', 'https://www.tiktok.com/@gitarakordi'])
  for (const layout of [sr, en]) {
    const website = data.websiteData(), child = React.createElement('script', { type: 'application/ld+json', dangerouslySetInnerHTML: { __html: data.serializeStructuredData(website) } })
    const dom = render(React.createElement(layout.default, null, child))
    const nodes = dom('script[type="application/ld+json"]').toArray().map(el => JSON.parse(dom(el).text()))
    assert.equal(nodes.filter(node => node['@type'] === 'Organization').length, 1)
    const headNodes = dom('head script[type="application/ld+json"]').toArray().map(el => JSON.parse(dom(el).text()))
    assert.deepEqual(headNodes.filter(node => node['@type'] === 'Organization'), [organization])
    assert.deepEqual(nodes.find(node => node['@type'] === 'WebSite').publisher, { '@id': expectedId })
    assert.deepEqual(data.articleData('Guide', '/vodici/test').publisher, { '@id': expectedId })
    const definitions = []; const visit = value => { if (!value || typeof value !== 'object') return; if (value['@type'] === 'Organization') definitions.push(value); Object.values(value).forEach(v => Array.isArray(v) ? v.forEach(visit) : visit(v)) }; nodes.forEach(visit)
    assert.equal(definitions.length, 1)
  }
})
test('all 13 English static routes and all reviewed biography translations have reciprocal alternates', () => {
  assert.equal(routes.staticTranslatedRoutes.length, 13)
  for (const pair of routes.translatedRoutes) for (const language of ['sr', 'en']) {
    const meta = metadata.publicPageMetadata('Title', 'Description', pair[language])
    assert.equal(new URL(meta.alternates.canonical).pathname, pair[language]); assert.equal(new URL(meta.alternates.languages.en).pathname, pair.en); assert.equal(new URL(meta.alternates.languages['sr-Latn']).pathname, pair.sr)
  }
  assert.equal(metadata.publicPageMetadata('Title', 'Description', '/en/not-a-translation').alternates.languages, undefined)
})
test('40-row wiki pagination retains every real license and attribution without shipping the full catalog', async () => {
  const source = require('../public/artist-wiki/manifest.json').artists.find(a => a.bio && a.discography)
  rows = Array.from({ length: 1600 }, (_, i) => ({ ...source, artistId: 'fixture-' + i, artistName: 'Fixture ' + i }))
  const seen = new Set()
  for (let number = 1; number <= 40; number++) {
    const node = number === 1 ? await first.default() : await paged.default({ params: Promise.resolve({ page: String(number) }) })
    const html = renderToStaticMarkup(node), $ = load(html)
    assert.equal($('article').length, 40); assert.ok(Buffer.byteLength(html) < 200000)
    for (const el of $('article').toArray()) { const id = $(el).attr('id'); assert.ok(!seen.has(id)); seen.add(id); assert.equal($(el).find('a[rel*="license"]').length, 2); assert.ok($(el).find(`a[href="${source.bio.historyUrl}"]`).length) }
    assert.equal($('a[aria-current="page"]').first().attr('href'), credits.creditsPagePath('/wiki-izvori', number))
  }
  assert.equal(seen.size, rows.length)
  await assert.rejects(paged.default({ params: Promise.resolve({ page: '0002' }) }), e => e.status === 404)
  await assert.rejects(paged.default({ params: Promise.resolve({ page: '41' }) }), e => e.status === 404)
  await assert.rejects(paged.default({ params: Promise.resolve({ page: '1' }) }), e => e.status === 308 && e.url === '/wiki-izvori')
  assert.equal(render(await detail.default({ params: Promise.resolve({ id: 'fixture-1599' }) }))('article').attr('id'), 'fixture-1599')
})
test('photo pagination preserves every published photo, author and license exactly once', () => {
  const seen = new Set(), count = Math.ceil(photoManifest.photos.length / credits.CREDITS_PAGE_SIZE)
  for (let page = 1; page <= count; page++) {
    const listing = credits.creditsSlice(photoManifest.photos, page), $ = render(React.createElement(photos, { photos: listing.rows, page, pages: count }))
    for (const photo of listing.rows) { assert.ok(!seen.has(photo.artistId)); seen.add(photo.artistId); const article = $('article').filter((_, el) => $(el).attr('id') === photo.artistId); assert.ok(article.text().includes(photo.author)); assert.ok(article.find(`a[href="${photo.source}"]`).length) }
  }
  assert.equal(seen.size, photoManifest.photos.length)
})
test('legacy fragments resolve to a validated artist path without a client catalog', () => {
  const source = fs.readFileSync(path.join(ROOT, 'app/components/LegacyCreditAnchor.tsx'), 'utf8'), ts = require('typescript')
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText
  for (const [hash, found, target] of [['#fixture-42', false, '/wiki-izvori/izvodjac/fixture-42#fixture-42'], ['#fixture-42', true, null], ['#../admin', false, null], ['#%E0%A4%A', false, null]]) {
    let actual = null
    const context = { exports: {}, require: name => name === 'react' ? { useEffect: callback => callback() } : credits, location: { hash, replace: url => { actual = url } }, document: { getElementById: () => found }, addEventListener() {}, removeEventListener() {} }
    vm.runInNewContext(code, context); context.exports.default({ base: '/wiki-izvori' }); assert.equal(actual, target)
  }
})
test('music schemas do not turn performers into authors or manufacture dates and ratings', () => {
  const composition = data.compositionData({ title: '<Test song>' }, '/pesme/domace/band/song')
  assert.equal(composition['@type'], 'MusicComposition'); assert.equal(composition.composer, undefined); assert.equal(composition.lyricist, undefined)
  const article = data.articleData('Guide', '/vodici/test'); assert.equal(article.author, undefined); assert.equal(article.datePublished, undefined); assert.equal(article.dateModified, undefined)
  assert.equal(data.articleData('Reviewed biography', '/bio', 'en', '2026-11-24').dateModified, '2026-11-24')
  assert.doesNotMatch(data.serializeStructuredData(composition), /<Test/)
  const albums = data.albumListData([{ title: 'Known year', year: '2001' }, { title: 'Unknown date' }, { title: 'Two releases', years: ['2001', '2002'] }])
  assert.equal(albums[0].datePublished, '2001'); assert.equal(albums[1].datePublished, undefined); assert.equal(albums[2].datePublished, undefined)
})
test('offline audit detects language, canonical, JSON-LD, reciprocity and sitemap errors', async () => {
  const audit = require('./seo-audit.cjs')
  const bad = audit.inspectHtml('<html lang="sr-Latn"><title>Test</title><h1>Test</h1><link rel="canonical" href="http://gitarakordi.com/en"><script type="application/ld+json">not json</script></html>', '/en')
  assert.ok(bad.errors.includes('wrong-server-html-language')); assert.ok(bad.errors.includes('noncanonical-origin')); assert.ok(bad.errors.includes('invalid-json-ld'))
  const sitemap = audit.inspectSitemap('<urlset><url><loc>https://www.gitarakordi.com/admin</loc><lastmod>unknown</lastmod></url></urlset>', '/sitemap.xml')
  assert.ok(sitemap.errors.some(e => e.startsWith('private-sitemap-url'))); assert.ok(sitemap.errors.includes('invalid-lastmod'))
  await assert.rejects(audit.capture('https://www.gitarakordi.com', [], 'unused'), /loopback/)
  const a = audit.inspectHtml('<html lang="en"><title>A</title><h1>A</h1><link rel="canonical" href="https://www.gitarakordi.com/en"><link rel="alternate" hreflang="sr-Latn" href="https://www.gitarakordi.com/"></html>', '/en')
  const b = audit.inspectHtml('<html lang="sr-Latn"><title>B</title><h1>B</h1><link rel="canonical" href="https://www.gitarakordi.com/"></html>', '/')
  audit.checkGraph([a, b], []); assert.ok(a.errors.includes('nonreciprocal-hreflang:sr-latn'))
  const xml = '<urlset><url><loc>https://www.gitarakordi.com/</loc></url></urlset>'
  const repeated = [audit.inspectSitemap(xml, '/sitemap.xml'), audit.inspectSitemap(xml, '/sitemap.xml')]
  audit.checkGraph([], repeated); assert.ok(repeated.every(s => s.errors.length === 0))
  await assert.rejects(audit.capture('http://127.0.0.1:3122', ['/safe/../admin'], 'unused'), /canonical public paths/)
})

test('sitemap audit checks actual requested URLs for redirects and non-self canonicals', () => {
  const audit = require('./seo-audit.cjs'), site = 'https://www.gitarakordi.com'
  const legacy = audit.inspectHtml('', '/legacy', { status: 308, headers: { location: '/' } })
  const duplicate = audit.inspectHtml(`<html lang="sr-Latn"><title>Duplicate</title><h1>Duplicate</h1><link rel="canonical" href="${site}/"></html>`, '/duplicate')
  const sitemap = audit.inspectSitemap(`<urlset><url><loc>${site}/legacy</loc></url><url><loc>${site}/duplicate</loc></url><url><loc>${site}/unobserved</loc></url></urlset>`, '/sitemap.xml')
  audit.checkGraph([legacy, duplicate], [sitemap])
  assert.deepEqual(sitemap.errors, [`sitemap-http-308:${site}/legacy`, `noncanonical-in-sitemap:${site}/duplicate`])
})

test('root URL serialization is equivalent, but x-default cannot replace a reciprocal language', () => {
  const audit = require('./seo-audit.cjs'), site = 'https://www.gitarakordi.com'
  const home = audit.inspectHtml(`<html lang="sr-Latn"><title>Početna</title><meta name="description" content="Opis sajta"><h1>Početna</h1><link rel="canonical" href="${site}"><link rel="alternate" hreflang="sr-Latn" href="${site}/"><link rel="alternate" hreflang="en" href="${site}/en"></html>`, '/')
  const english = audit.inspectHtml(`<html lang="en"><title>Home</title><meta name="description" content="Site description"><h1>Home</h1><link rel="canonical" href="${site}/en"><link rel="alternate" hreflang="en" href="${site}/en"><link rel="alternate" hreflang="x-default" href="${site}/"></html>`, '/en')
  const sitemap = audit.inspectSitemap(`<urlset><url><loc>${site}/</loc></url></urlset>`, '/sitemap.xml')
  audit.checkGraph([home, english], [sitemap])
  assert.deepEqual(sitemap.errors, [])
  assert.deepEqual(home.errors, ['nonreciprocal-hreflang:en'])
})
