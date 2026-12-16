/* eslint-disable @typescript-eslint/no-require-imports -- exercise both SSR entries without a live database. */
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', moduleResolution: 'Node', jsx: 'react-jsx' } })
const { test } = require('node:test'), assert = require('node:assert/strict'), Module = require('node:module'), path = require('node:path')
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server'), { load } = require('cheerio')
const root = path.resolve(__dirname, '..'), original = Module._load
Module._load = function (request, parent, main) {
  if (request === 'next/cache') return { unstable_cache: fn => fn }
  if (request === '@/lib/prisma') return {
    prisma: new Proxy({}, { get() { throw Error('Static landing pages and their sitemap must not query the database') } }),
  }
  if (request === 'next/link') return { __esModule: true, default: ({ prefetch: _ignored, ...props }) => React.createElement('a', props) }
  if (request.endsWith('.css')) return {}
  if (request.startsWith('@/')) request = path.join(root, request.slice(2))
  return original.call(this, request, parent, main)
}
let sr, en, maps, routes
try {
  sr = require('../app/(sr)/ultimate-guitar-alternatives-serbian-chords/page.tsx')
  en = require('../app/en/ultimate-guitar-alternatives-serbian-chords/page.tsx')
  maps = require('../lib/seo/sitemaps.ts')
  routes = require('../lib/i18n/routes.ts')
} finally { Module._load = original }

const base = 'https://www.gitarakordi.com', { guitarAlternativeRoute: pair } = routes
const render = page => load(renderToStaticMarkup(page.default()))
const schemas = $ => $('script[type="application/ld+json"]').map((_, el) => JSON.parse($(el).text())).get()

test('both alternatives ship matching metadata, language alternates and one canonical sitemap entry each', async () => {
  const xml = await maps.sitemapPage('pages.xml'), $ = load(xml, { xml: true })
  for (const [locale, page] of [['sr', sr], ['en', en]]) {
    const { alternates, openGraph, description } = page.metadata
    assert.equal(alternates.canonical, base + pair[locale])
    assert.deepEqual(alternates.languages, { 'sr-Latn': base + pair.sr, en: base + pair.en, 'x-default': base + pair.sr })
    assert.equal(openGraph.type, 'article'); assert.equal(openGraph.url, alternates.canonical)
    assert.ok(description.length >= 120 && description.length <= 160)
    assert.equal($('loc').filter((_, el) => $(el).text() === alternates.canonical).length, 1)
  }
  assert.notEqual(sr.metadata.description, en.metadata.description)
})

test('both static pages render localized answers, verified features and one Article without a database', () => {
  for (const [locale, page, expected] of [
    ['sr', sr, ['Transpozicija', 'Automatsko skrolovanje', 'Dijagrami akorda', 'Pesme bez interneta', 'Plejliste za sviranje', 'PDF pesmarice', 'Biografije i diskografije']],
    ['en', en, ['Transposition', 'Auto-scroll', 'Chord diagrams', 'Offline access', 'Guitar playlists', 'PDF songbooks', 'Artist biographies and discographies']],
  ]) {
    const $ = render(page)
    assert.equal($('h1').length, 1)
    assert.match($('h1').text(), /Ultimate Guitar/)
    assert.deepEqual($('th[scope=row]').map((_, el) => $(el).text()).get(), expected)
    assert.equal($('table caption').length, 1)
    assert.equal($('#catalog-totals').length, 0)
    assert.match($('#alternative-transpose').next('p').text(), locale === 'sr' ? /polustepen/ : /semitone/)
    assert.match($('#alternative-offline').next('p').text(), /Sačuvaj listu za offline/)
    assert.equal($('a[href="https://www.ultimate-guitar.com/"]').length, 1)
    assert.equal($('a[href="/pesme/domace"]').attr('hreflang'), 'sr-Latn')
    const graph = schemas($)
    const article = graph.find(node => node['@type'] === 'Article')
    assert.equal(graph.filter(node => node['@type'] === 'Article').length, 1)
    assert.equal(article.headline, $('h1').text())
    assert.equal(article.description, $('h1').next('p').text())
    assert.equal(article.inLanguage, locale === 'sr' ? 'sr-Latn' : 'en')
    assert.equal(article.mainEntityOfPage['@id'], base + pair[locale] + '#webpage')
    assert.ok(!article.author && !article.datePublished && !article.aggregateRating)
  }
})
