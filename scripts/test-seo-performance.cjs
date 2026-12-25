/* eslint-disable @typescript-eslint/no-require-imports -- Public SEO/cache fixtures, without live database writes. */
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', moduleResolution: 'Node', jsx: 'react-jsx' } })
const { test, beforeEach, afterEach } = require('node:test'), assert = require('node:assert/strict'), Module = require('node:module'), path = require('node:path'), fs = require('node:fs'), sharp = require('sharp')
const root = path.join(__dirname, '..'), cacheStore = new Map(), requestCache = new Map(), definitions = []
const cacheContext = new (require('node:async_hooks').AsyncLocalStorage)()
let data, calls, jobs, down, songReadGate, functionId = 0
const prisma = {
  $queryRawUnsafe: async () => [],
  song: {
    findFirst: async query => {
      calls.push(['song', 'first', query])
      if (down) throw Error('private-database-secret')
      const song = query.where.slug === 'missing' ? null : data.song
      if (songReadGate) await songReadGate
      return song
    },
    count: async query => { calls.push(['song', 'count', query]); if (down) throw Error('private-database-secret'); return 1001 },
    findMany: async query => { calls.push(['song', 'many', query]); if (down) throw Error('private-database-secret'); return query.take === 5 ? [data.song] : data.sitemapSongs ?? [{ slug: 'pesma', artist: data.artist }] },
    update: async query => { calls.push(['song', 'update', query]); if (down) throw Error('private-database-secret'); return {} },
  },
  artist: {
    findFirst: async query => { calls.push(['artist', 'first', query]); if (down) throw Error('private-database-secret'); return query.where.slug === 'missing' ? null : data.artist },
    count: async query => { calls.push(['artist', 'count', query]); if (down) throw Error('private-database-secret'); return data.artists.length },
    findMany: async query => { calls.push(['artist', 'many', query]); if (down) throw Error('private-database-secret'); return data.artists },
  },
}
const original = Module._load
Module._load = function(request, parent, main) {
  if (request === "@/lib/playlists/server") return { playlistViewerId: async () => null }
  if (request === "@/lib/playlists/omiljene") return { omiljeneId: async () => null }
  if (request === '@/lib/prisma') return { prisma }
  if (request === 'next/cache') return {
    unstable_cache: (fn, keys, options) => {
      definitions.push({ keys, options })
      return (...args) => {
        const run = () => cacheContext.run(true, () => Promise.resolve().then(() => fn(...args)))
        if (cacheContext.getStore()) return run() // Next 15 skips nested cache lookup.
        const key = JSON.stringify([keys, args])
        if (!cacheStore.has(key)) cacheStore.set(key, run().catch(error => { cacheStore.delete(key); throw error }))
        return cacheStore.get(key)
      }
    },
  }
  if (request === 'react') {
    const react = original.call(this, request, parent, main)
    return { ...react, cache: fn => { const id = functionId++; return (...args) => { const key = JSON.stringify([id, args]); if (!requestCache.has(key)) requestCache.set(key, fn(...args)); return requestCache.get(key) } } }
  }
  if (request === 'next/server') return { NextResponse: original.call(this, request, parent, main).NextResponse, after: fn => jobs.push(fn) }
  if (request === 'next/headers') return { headers: async () => new Headers({ 'user-agent': 'Mozilla browser' }) }
  if (request === 'next/navigation') return { notFound: () => { throw Object.assign(Error('not found'), { code: 'NEXT_NOT_FOUND' }) } }
  if (request === '@/lib/adminContent/server') return { artistContentVersion: () => 'version' }
  if (request === '@/lib/songReview/server') return { songReviewVersion: () => 'version' }
  if (request.includes('/components/') || request.endsWith('.css')) return { __esModule: true, default: () => null, BackNavigationTarget: () => null }
  if (request.startsWith('@/')) request = path.join(root, request.slice(2))
  return original.call(this, request, parent, main)
}
let site, maps, songViews, home, homeModel, pages, routes, config, biographyIndex, publicPages
try {
  site = require('../lib/seo/site.ts'); maps = require('../lib/seo/sitemaps.ts'); songViews = require('../lib/songViews.ts'); home = require('../lib/homeSongsServer.ts'); homeModel = require('../lib/homeSongs.ts')
  biographyIndex = require('../lib/biographies/server.ts')
  publicPages = require('../lib/publicPages.ts')
  pages = { song: require('../app/(sr)/pesme/[category]/[artist]/[slug]/page.tsx'), artist: require('../app/(sr)/pesme/[category]/[artist]/page.tsx'), bio: require('../app/(sr)/biografija/[category]/[artist]/page.tsx') }
  routes = { index: require('../app/sitemap.xml/route.ts'), map: require('../app/sitemaps/[file]/route.ts'), popular: require('../app/api/popular/route.ts'), latest: require('../app/api/latest/route.ts'), robots: require('../app/robots.ts') }
  config = require('../next.config.ts').default
} finally { Module._load = original }
const warning = console.warn
beforeEach(() => {
  data = { artist: { id: 'artist', name: '\u017deljko Joksimovi\u0107', slug: 'zeljko', category: 'domace', image: null, bio: 'Probna biografija.', bioShort: null, discography: null, _count: { songs: 1, performances: 0 } } }
  data.song = { id: 'song', title: '\u010cuvena pesma', slug: 'pesma', lyrics: 'Am C\nProbni stih.', chords: null, category: 'stale-category', artist: data.artist, performers: [], privateField: 'must-not-leak' }
  data.artists = [data.artist, { ...data.artist, slug: 'empty', bio: null, _count: { songs: 0, performances: 0 } }, { ...data.artist, slug: 'discography', bio: null, discography: [{ title: 'Probni album', year: 2001 }], _count: { songs: 0, performances: 0 } }]
  calls = []; jobs = []; down = false; songReadGate = null; cacheStore.clear(); requestCache.clear(); publicPages.clearPublicSongCache()
  publicPages.clearPublicArtistCache()
})
afterEach(() => { console.warn = warning })
const props = (slug = 'pesma', extra = {}) => ({ params: Promise.resolve({ category: 'domace', artist: 'zeljko', slug }), searchParams: Promise.resolve(extra) })
const indexRequest = headers => routes.index.GET(new Request('https://site.test/sitemap.xml', { headers }))
const mapRequest = (file, headers) => routes.map.GET(new Request('https://site.test/sitemaps/' + file, { headers }), { params: Promise.resolve({ file }) })

test('site origin is stable across preview URLs and ready for one future owned domain setting', () => {
  assert.equal(site.resolveSiteOrigin({}), site.DEFAULT_SITE_URL)
  assert.equal(site.resolveSiteOrigin({ VERCEL_URL: 'temporary-preview.vercel.app' }), site.DEFAULT_SITE_URL)
  assert.equal(site.resolveSiteOrigin({ SITE_URL: 'https://owned.example/', VERCEL_PROJECT_PRODUCTION_URL: 'production.vercel.app' }), 'https://owned.example')
  assert.equal(site.resolveSiteOrigin({ VERCEL_PROJECT_PRODUCTION_URL: 'production.vercel.app' }), 'https://production.vercel.app')
  for (const SITE_URL of ['http://owned.example', 'https://user:pass@owned.example', 'https://owned.example/path', 'https://owned.example/?x=1', 'https://owned.example/#x', 'https://owned.example:444']) assert.throws(() => site.resolveSiteOrigin({ SITE_URL }))
})
test('canonical paths encode route segments and remove private navigation query strings', () => {
  assert.equal(site.routePath('pesme', 'domace', '\u017deljko', 'pesma #1'), '/pesme/domace/%C5%BDeljko/pesma%20%231')
  assert.equal(site.publicUrl('/pesme/a/b/c?playlist=private#notes'), site.SITE_URL + '/pesme/a/b/c')
  for (const value of ['//evil.example', 'https://evil.example', '/\\evil.example']) assert.throws(() => site.publicUrl(value))
  assert.throws(() => site.routePath('pesme', '..'))
})
test('song metadata uses the real title/diacritics and one canonical for all personal contexts', async () => {
  const actual = await pages.song.generateMetadata(props('pesma', { playlist: '/plejliste/private', from: 'favorites' }))
  assert.equal(actual.title, '\u010cuvena pesma \u2013 \u017deljko Joksimovi\u0107: akordi i tekst')
  assert.equal(actual.alternates.canonical, site.SITE_URL + '/pesme/domace/zeljko/pesma')
  assert.equal(actual.openGraph.url, actual.alternates.canonical)
  assert.equal(actual.twitter.card, 'summary_large_image')
  assert.equal(jobs.length, 0)
})
test('metadata and song rendering share a request read; view counting is deferred', async () => {
  await pages.song.generateMetadata(props()); await pages.song.default(props())
  assert.equal(calls.filter(call => call[0] === 'song' && call[1] === 'first').length, 1)
  assert.equal(calls.filter(call => call[1] === 'update').length, 0); assert.equal(jobs.length, 1)
  await jobs[0](); assert.equal(calls.filter(call => call[1] === 'update').length, 1)
  assert.deepEqual(calls.find(call => call[1] === 'update')[2], { where: { id: 'song' }, data: { popularity: { increment: 1 } } })
})

test('separate song requests share public data until expiry or a content edit', async t => {
  let now = 1000
  t.mock.method(Date, 'now', () => now)
  const read = () => { requestCache.clear(); return publicPages.getPublicSong('domace', 'zeljko', 'pesma') }
  const title = data.song.title
  assert.equal((await read()).title, title)
  data.song = { ...data.song, title: 'Izmenjen naslov' }
  assert.equal((await read()).title, title)
  assert.equal(calls.length, 1)
  publicPages.clearPublicSongCache()
  assert.equal((await read()).title, 'Izmenjen naslov')
  now += 60_000
  data.song = { ...data.song, title: 'Nova verzija' }
  assert.equal((await read()).title, 'Nova verzija')
  assert.equal(calls.length, 3)
})

test('song cache rereads misses, database errors and oversized charts', async () => {
  const read = (slug = 'pesma') => { requestCache.clear(); return publicPages.getPublicSong('domace', 'zeljko', slug) }
  assert.equal(await read('missing'), null)
  assert.equal(await read('missing'), null)
  down = true
  await assert.rejects(read(), /private-database-secret/)
  down = false
  data.song = { ...data.song, lyrics: 'X'.repeat(16_385) }
  assert.ok(await read())
  assert.ok(await read())
  assert.equal(calls.length, 5)
})

test('an in-flight song read cannot restore a cache entry after invalidation', async () => {
  let resolveOld
  songReadGate = new Promise(resolve => { resolveOld = resolve })
  const old = publicPages.getPublicSong('domace', 'zeljko', 'pesma')
  requestCache.clear()
  publicPages.clearPublicSongCache()
  songReadGate = null
  data.song = { ...data.song, title: 'Nova verzija' }
  const current = publicPages.getPublicSong('domace', 'zeljko', 'pesma')
  resolveOld()
  assert.notEqual((await old).title, 'Nova verzija')
  assert.equal((await current).title, 'Nova verzija')
  requestCache.clear()
  assert.equal((await publicPages.getPublicSong('domace', 'zeljko', 'pesma')).title, 'Nova verzija')
  assert.equal(calls.length, 2)
})

test('the normal song route exposes diagram shortcuts from the displayed chart only', async () => {
  const references = page => page.props.children.find(child => child?.props?.song)?.props.chordReferences
  const page = await pages.song.default(props())
  const [shapes, chart] = references(page).props.children
  assert.deepEqual(shapes.map(link => link.props.href), ['/akordi#hvat-Am', '/akordi#hvat-C'])
  assert.equal(chart.props.href, '/akordi#tabela-akorda')
  assert.ok(!page.props.children.some(child => child?.props?.['aria-labelledby'] === 'hvatovi-za-pesmu'))
  assert.equal(calls.filter(call => call[0] === 'song' && call[1] === 'first').length, 1)

  data.song.lyrics = 'Običan tekst pesme.\nDrugi stih.'
  data.song.chords = 'Am C'
  assert.equal(references(await pages.song.default(props())), undefined)
})

test('song search snippets describe rendered text, notation and missing content without inventing chords', async () => {
  data.song.lyrics = 'A kada pođem daleko\nBiće mi drago.'
  data.song.chords = 'Am Dm E7'
  const text = await pages.song.generateMetadata(props())
  assert.match(text.title, /tekst pesme$/)
  assert.doesNotMatch(text.description, /[Aa]kordi|capo|tonalitet/)
  assert.equal(text.openGraph.description, text.description)
  assert.equal(text.twitter.title, text.title)
  data.song.lyrics = 'e|---0---2---3---|\nB|---1---3---0---|'
  assert.match((await pages.song.generateMetadata(props())).title, /zapis za sviranje$/)
  data.song.lyrics = ' \n\u200b'
  const empty = await pages.song.generateMetadata(props())
  assert.deepEqual(empty.robots, { index: false, follow: true })
  assert.equal(calls.filter(call => call[0] === 'song').length, 1)
})

test('artist catalog and biography share a public profile across requests and refresh after an edit', async () => {
  const catalog = await pages.artist.generateMetadata(props())
  requestCache.clear()
  const bio = await pages.bio.generateMetadata(props())
  assert.match(catalog.alternates.canonical, /\/pesme\/domace\/zeljko$/)
  assert.match(bio.alternates.canonical, /\/biografija\/domace\/zeljko$/)
  assert.equal(calls.length, 1)
  assert.deepEqual(Object.keys(calls[0][2].select).sort(), ['bio', 'bioShort', 'category', 'discography', 'id', 'image', 'name', 'slug'])
  data.artist = { ...data.artist, name: 'Novi naziv' }
  publicPages.clearPublicArtistCache()
  requestCache.clear()
  assert.match((await pages.bio.generateMetadata(props())).title, /^Novi naziv/)
  assert.equal(calls.length, 2)
})
test('artist misses remain uncached so a newly created profile can open immediately', async () => {
  const read = () => { requestCache.clear(); return publicPages.getPublicArtist('domace', 'missing') }
  assert.equal(await read(), null)
  assert.equal(await read(), null)
  assert.equal(calls.length, 2)
})

test('biography metadata advertises only the content actually available on the profile', async () => {
  const bio = await pages.bio.generateMetadata(props())
  assert.match(bio.title, /– Biografija$/)
  assert.doesNotMatch(bio.description, /diskografija|albumi|godine izdanja/i)
  data.artist.bio = 'Biografija nije dostupna.'
  data.artist.discography = [{ title: 'Probni album' }]
  const discs = await pages.bio.generateMetadata(props())
  assert.match(discs.title, /– Diskografija$/)
  assert.doesNotMatch(discs.description, /biografija|godine izdanja/i)
  assert.equal(discs.robots, undefined)
  data.artist.bioShort = 'Kratka proverena biografija.'
  assert.match((await pages.bio.generateMetadata(props())).title, /Biografija i diskografija$/)
})
test('unknown songs and categories are 404s, not plausible-looking SEO pages', async () => {
  await assert.rejects(pages.song.generateMetadata(props('missing')), error => error.code === 'NEXT_NOT_FOUND')
  await assert.rejects(pages.song.generateMetadata({ params: Promise.resolve({ category: 'invalid', artist: 'zeljko', slug: 'pesma' }) }), error => error.code === 'NEXT_NOT_FOUND')
  assert.equal(calls.filter(call => call[1] === 'first').length, 1)
})
test('artist and biography pages use descriptive canonical metadata without indexing empty biographies', async () => {
  const artist = await pages.artist.generateMetadata(props()), bio = await pages.bio.generateMetadata(props())
  assert.equal(artist.alternates.canonical, site.SITE_URL + '/pesme/domace/zeljko')
  assert.equal(bio.alternates.canonical, site.SITE_URL + '/biografija/domace/zeljko')
  assert.equal(calls.filter(call => call[0] === 'artist' && call[1] === 'first').length, 1)
  data.artist.bio = ''; const empty = await pages.bio.generateMetadata(props())
  assert.deepEqual(empty.robots, { index: false, follow: true })
})
test('prefetches and known crawlers do not inflate song popularity', () => {
  for (const values of [{ 'next-router-prefetch': '1' }, { 'x-middleware-prefetch': '1' }, { purpose: 'prefetch' }, { 'sec-purpose': 'prefetch;prerender' }, { 'user-agent': 'Googlebot' }, { 'user-agent': 'HeadlessChrome' }, { 'user-agent': 'facebookexternalhit' }]) {
    assert.equal(songViews.shouldCountSongView(new Headers(values)), false)
    songViews.countSongViewAfterResponse('song', new Headers(values))
  }
  assert.equal(jobs.length, 0); assert.equal(songViews.shouldCountSongView(new Headers({ 'user-agent': 'Mozilla Chrome Safari' })), true)
})
test('a failed deferred view count never fails the already-rendered song or logs credentials', async () => {
  const warnings = []; console.warn = message => warnings.push(message)
  songViews.countSongViewAfterResponse('song', new Headers()); down = true
  await assert.doesNotReject(jobs[0]()); assert.equal(warnings.length, 1); assert.doesNotMatch(warnings.join(''), /private|secret/)
})
test('sitemap index partitions large catalogs instead of silently truncating them', async () => {
  assert.deepEqual(maps.sitemapFiles(1001, 1), ['pages.xml', 'songs-0.xml', 'songs-1.xml', 'artists-0.xml'])
  assert.deepEqual(maps.sitemapFiles(0, 0), ['pages.xml'])
  for (const count of [-1, NaN, Infinity, 1.5, 10000001]) assert.throws(() => maps.sitemapFiles(count, 0))
  const response = await indexRequest(), text = await response.text()
  assert.equal(response.status, 200); assert.match(text, /<sitemapindex/); assert.match(text, /songs-1\.xml/)
  assert.ok(response.headers.get('content-type').startsWith('application/xml'))
})
test('song sitemap batches are bounded, stable and contain only canonical public URLs', async () => {
  const response = await mapRequest('songs-1.xml'), text = await response.text()
  assert.match(text, /<urlset/); assert.match(text, /\/pesme\/domace\/zeljko\/pesma/)
  assert.doesNotMatch(text, /private|playlist=|lyrics|lastmod/)
  const query = calls.find(call => call[0] === 'song' && call[1] === 'many' && call[2].take === maps.SITEMAP_BATCH_SIZE)[2]
  assert.equal(query.take, maps.SITEMAP_BATCH_SIZE); assert.equal(query.skip, maps.SITEMAP_BATCH_SIZE); assert.deepEqual(query.orderBy, { id: 'asc' })
  assert.deepEqual(Object.keys(query.select).sort(), ['artist', 'slug'])
})
test('index and separate cold song shards reuse one shared editorial exclusion read', async () => {
  assert.equal((await indexRequest()).status, 200)
  for (const file of ['songs-0.xml', 'songs-1.xml', 'songs-0.xml']) assert.equal((await mapRequest(file)).status, 200)
  assert.equal(calls.filter(([table, operation, query]) => table === 'song' && operation === 'many' && Array.isArray(query.where.id?.in)).length, 1)
  assert.equal(calls.filter(([table, operation]) => table === 'song' && operation === 'count').length, 1)
  assert.equal(calls.filter(([table, operation, query]) => table === 'song' && operation === 'many' && query.take === maps.SITEMAP_BATCH_SIZE).length, 2)
})
test('artist maps omit empty profiles and include biographies only when content exists', async () => {
  const text = await (await mapRequest('artists-0.xml')).text()
  assert.match(text, /\/pesme\/domace\/zeljko/); assert.match(text, /\/biografija\/domace\/zeljko/)
  assert.match(text, /\/biografija\/domace\/discography/); assert.doesNotMatch(text, /\/empty|\/pesme\/domace\/discography/)
  assert.ok(calls.every(([table]) => table === 'artist'))
})
test('artist sitemap dates reviewed English biographies and skips unknown Serbian edit dates', async () => {
  const { biographyRoutes } = require('../lib/biographies/routes.ts')
  const [first, ...rest] = biographyRoutes
  const mismatchedRoute = rest.pop()
  data.artists = [
    ...[first, ...rest].map(route => ({ ...data.artist, id: route.artistId, slug: route.slug, category: route.category })),
    { ...data.artist, slug: mismatchedRoute.slug, category: mismatchedRoute.category },
  ]
  const result = await mapRequest('artists-0.xml')
  const text = await result.text()
  for (const route of [first, ...rest]) {
    assert.ok(text.includes(`<loc>${site.SITE_URL}${route.en}</loc><lastmod>2026-11-24</lastmod>`))
    assert.ok(text.includes(`<loc>${site.SITE_URL}${route.sr}</loc></url>`))
  }
  assert.ok(text.includes(mismatchedRoute.sr) && !text.includes(mismatchedRoute.en))
  assert.equal((text.match(/<lastmod>/g) || []).length, biographyRoutes.length - 1)
  const cached = await mapRequest('artists-0.xml', { 'If-None-Match': result.headers.get('etag') })
  assert.equal(cached.status, 304)
  assert.equal(await cached.text(), '')
  assert.equal(calls.filter(([table, operation]) => table === 'artist' && operation === 'many').length, 1)
})
test('Serbian-only corrections date matching edited content without creating translations', async () => {
  const fixtures = require('./fixtures/biography-recovery.json')
  const corrections = require('../lib/biographies/serbian-corrections.json')
  data.artists = fixtures.map(artist => ({ ...data.artist, ...artist }))
  const text = await (await mapRequest('artists-0.xml')).text()
  for (const correction of corrections) {
    const url = site.SITE_URL + '/biografija/' + correction.category + '/' + correction.slug
    assert.ok(text.includes('<loc>' + url + '</loc><lastmod>' + correction.updatedOn + '</lastmod>'))
    assert.ok(!text.includes('/en/biography/' + correction.slug))
  }
})

test('Serbian biography correction dates expire after an administrator changes the text', async () => {
  const fixtures = require('./fixtures/biography-recovery.json')
  data.artists = fixtures.map(artist => ({ ...data.artist, ...artist, bio: artist.bio + ' Nova urednička izmena.' }))
  const text = await (await mapRequest('artists-0.xml')).text()
  assert.doesNotMatch(text, /<lastmod>/)
})

test('a reviewed English biography remains in the sitemap when its Serbian profile has no indexable content', async () => {
  const { biographyRoutes } = require('../lib/biographies/routes.ts')
  const route = biographyRoutes[0]
  data.artists = [{ ...data.artist, id: route.artistId, slug: route.slug, category: route.category, bio: null, bioShort: null, discography: null }]
  const text = await (await mapRequest('artists-0.xml')).text()
  assert.ok(text.includes(`<loc>${site.SITE_URL}${route.en}</loc>`))
  assert.ok(!text.includes(`<loc>${site.SITE_URL}${route.sr}</loc>`))
  assert.equal(calls.filter(([table, operation]) => table === 'artist' && operation === 'many').length, 1)
})

test('malformed legacy slugs are skipped without dropping a whole sitemap batch', async () => {
  data.sitemapSongs = ['', ' ', '.', '..', 'pesma'].map(slug => ({ slug, artist: data.artist }))
  const response = await mapRequest('songs-0.xml'), text = await response.text()
  assert.equal(response.status, 200); assert.equal((text.match(/<url>/g) || []).length, 1)
  assert.match(text, /\/pesme\/domace\/zeljko\/pesma/)
  assert.ok(definitions.some(definition => /^seo-sitemap-pages-v\d+$/.test(definition.keys[0]) && definition.keys.includes(site.SITE_URL) && definition.keys.includes(require('../lib/seo/song-search-review.ts').songSearchReviewRevision)))
})
test('static sitemap excludes personal/admin screens and safely serializes XML', async () => {
  const text = await (await mapRequest('pages.xml')).text()
  assert.match(text, /\/o-nama/)
  assert.match(text, /\/public-listening-playlists<\/loc>/)
  assert.doesNotMatch(text, /\/(?:admin|profile|favorite|login|listening-playlist)(?:\/|<\/loc>)/)
  assert.equal(calls.length, 0)
  const xml = maps.xmlUrlset(['https://site.test/?a=1&b=<script>', 'https://site.test/?a=1&b=<script>'])
  assert.match(xml, /&amp;/); assert.doesNotMatch(xml, /<script>/); assert.equal((xml.match(/<url>/g) || []).length, 1)
})
test('only verified static content changes receive dates in the sitemap', async () => {
  const xml = await (await mapRequest('pages.xml')).text()
  const dated = [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)]
  const paths = dated.map(([, url]) => new URL(url).pathname)
  const roots = require('../lib/seo/catalog.ts').CHORD_ROOTS
  const categories = ['domace', 'narodne', 'strane']
  const updated = ['/oglasavanje', '/kontakt', '/plejliste/beginner', ...categories.map(category => '/pesme/' + category)]
  const datedBiographies = categories.map(category => '/biografija/' + category)
  const datedGuides = require('../lib/i18n/routes.ts').staticTranslatedRoutes.filter(pair => pair.sr.startsWith('/vodici/')).flatMap(pair => [pair.sr, pair.en])
  assert.deepEqual(paths.sort(), [
    ...updated, ...datedBiographies, ...datedGuides, '/skola-gitare', '/skale', '/en/guitar-school', '/en/guitar-scales', '/akordi', '/en/guitar-chords', ...roots.map(root => '/akordi/' + encodeURIComponent(root)),
  ].sort())
  for (const [, url, date] of dated) {
    const path = new URL(url).pathname
    const hasNewChordTable = roots.some(root => path === '/akordi/' + encodeURIComponent(root))
    const expected = datedGuides.includes(path) ? '2026-12-16' : ['/skola-gitare','/skale','/en/guitar-school','/en/guitar-scales'].includes(path) ? '2026-12-13' : updated.includes(path) ? '2026-12-11'
      : hasNewChordTable || ['/akordi', '/en/guitar-chords', ...datedBiographies].includes(path) ? '2026-12-08' : '2026-12-06'
    assert.equal(date, expected, path)
  }
  for (const alias of ['Bb', 'Db', 'Eb', 'Gb', 'Ab', 'H']) assert.doesNotMatch(xml, new RegExp(`/akordi/${alias}<\\/loc>`))
  assert.equal(calls.length, 0)
})
test('sitemaps return 304 only for existing content matching the request validator', async () => {
  for (const read of [indexRequest, headers => mapRequest('pages.xml', headers), headers => mapRequest('songs-0.xml', headers)]) {
    const first = await read()
    const etag = first.headers.get('etag')
    const xml = await first.text()
    assert.equal(first.status, 200)
    assert.match(etag, /^W\/"[a-f0-9]{64}"$/)
    assert.match(xml, /^<\?xml /)
    for (const validator of [etag, `"unrelated", ${etag.slice(2)}`, '*']) {
      const cached = await read({ 'If-None-Match': validator })
      assert.equal(cached.status, 304)
      assert.equal(cached.headers.get('etag'), etag)
      assert.equal(cached.headers.get('cache-control'), first.headers.get('cache-control'))
      assert.equal(await cached.text(), '')
    }
    const stale = await read({ 'If-None-Match': '"old-data"' })
    assert.equal(stale.status, 200)
    assert.equal(await stale.text(), xml)
    assert.equal(stale.headers.get('etag'), etag)
  }
  const newer = maps.sitemapResponse('<new-xml/>', maps.sitemapResponse('<old-xml/>', null).headers.get('etag'))
  assert.equal(newer.status, 200)
  assert.equal(await newer.text(), '<new-xml/>')
  assert.equal((await mapRequest('songs-99.xml', { 'If-None-Match': '*' })).status, 404)
})
test('invalid/out-of-range sitemap pages never issue large offset data queries', async () => {
  for (const file of ['songs--1.xml', 'songs-01.xml', 'songs-999999999.xml', 'private-0.xml', 'songs-2.xml', 'artists-1.xml']) assert.equal((await mapRequest(file)).status, 404)
  assert.equal(calls.filter(call => call[1] === 'many' && call[2].skip !== undefined).length, 0)
})
test('sitemap database failures return retryable 503, never an empty successful catalog', async () => {
  down = true
  const conditional = { 'If-None-Match': '*' }
  for (const response of [await indexRequest(conditional), await mapRequest('songs-0.xml', conditional)]) {
    assert.equal(response.status, 503); assert.equal(response.headers.get('cache-control'), 'no-store'); assert.equal(response.headers.get('retry-after'), '60')
    assert.doesNotMatch(await response.text(), /private|secret/)
  }
})
test('public lists cache by kind and serialize only whitelisted song metadata', async () => {
  const response = await routes.popular.GET(), songs = await response.json()
  assert.equal(response.status, 200); assert.equal(homeModel.isHomeSongList(songs), true)
  assert.equal(songs[0].category, 'domace'); assert.doesNotMatch(JSON.stringify(songs), /lyrics|bio|discography|privateField|must-not-leak|_count/)
  await routes.popular.GET(); assert.equal(calls.filter(call => call[1] === 'many').length, 1)
  await routes.latest.GET(); assert.equal(calls.filter(call => call[1] === 'many').length, 2)
  const queries = calls.filter(call => call[1] === 'many').map(call => call[2])
  assert.equal(queries[0].take, 5); assert.deepEqual(queries[1].orderBy[0], { createdAt: { sort: 'desc', nulls: 'last' } })
  assert.match(response.headers.get('cache-control'), /s-maxage=60/)
  assert.ok(definitions.every(definition => definition.options.revalidate <= 300))
})
test('public list outages remain retryable and a failed request does not poison the cache', async () => {
  down = true; const failed = await home.homeSongsResponse('popular')
  assert.equal(failed.status, 503); assert.equal(failed.headers.get('cache-control'), 'no-store'); assert.doesNotMatch(await failed.text(), /secret/)
  down = false; assert.equal((await home.homeSongsResponse('popular')).status, 200)
  for (const value of [null, {}, [{ id: 'bad' }], Array(6).fill({}), [{ ...data.song, artist: null }]]) assert.equal(homeModel.isHomeSongList(value), false)
})
test('robots advertises the sitemap while public JSON can render and private screens remain excluded', () => {
  const result = routes.robots.default()
  assert.equal(result.sitemap, site.SITE_URL + '/sitemap.xml')
  assert.ok(result.rules[0].allow.includes('/api/popular')); assert.ok(result.rules[0].allow.includes('/api/latest'))
  for (const route of ['/admin', '/profile', '/favorite', '/login']) assert.ok(result.rules[0].disallow.includes(route))
})
test('immutable image caching is restricted to the content-hashed derivative directory', async () => {
  const headers = await config.headers(), image = headers.find(rule => rule.source.startsWith('/images/optimized'))
  assert.match(image.headers[0].value, /31536000.*immutable/)
  assert.ok(headers.find(rule => rule.source === '/api/:path*').headers.some(header => header.key === 'X-Robots-Tag'))
  assert.equal(headers.some(rule => rule.source === '/:path*'), false)
})

test('origin cache headers cover public static files only and preserve versioned lifetimes', async () => {
  const { getPathMatch } = require('next/dist/shared/lib/router/utils/path-match')
  const headers = await config.headers()
  const cacheFor = pathname => headers
    .filter(rule => getPathMatch(rule.source)(pathname))
    .flatMap(rule => rule.headers)
    .filter(header => header.key.toLowerCase() === 'cache-control').at(-1)?.value

  for (const pathname of ['/chords_final/F%23m_v1.png', '/chord_variants_final/Am_v2.png',
    '/artist-photos/portrait.webp', '/images/hero/image.jpg', '/brand/logo.svg',
    '/pwa/icon-192.png', '/guide/plejlista.png', '/fonts/songbook/example.woff2']) {
    assert.equal(cacheFor(pathname), 'public, max-age=86400, s-maxage=604800', pathname)
  }
  for (const pathname of ['/images/optimized/home-ab12.webp', '/artist-photos/responsive/artist-ab12.webp']) {
    assert.equal(cacheFor(pathname), 'public, max-age=31536000, immutable', pathname)
  }
  for (const pathname of ['/', '/akordi', '/api/auth/session', '/api/playlist/private', '/admin', '/profile',
    '/login', '/plejliste/private', '/listening-playlist/private', '/avatars/person.webp',
    '/_next/image', '/_next/static/chunks/hash.js', '/offline-sw.js', '/robots.txt',
    '/artist-photos/responsive/manifest.json', '/images/optimized/private.html']) {
    assert.equal(cacheFor(pathname), undefined, pathname)
  }
})
test('public biography indexes share category results and cache only small public cards', async () => {
  const first = await biographyIndex.readBiographyArtists('domace')
  await biographyIndex.readBiographyArtists('domace')
  assert.equal(calls.filter(call => call[0] === 'artist' && call[1] === 'many').length, 1)
  assert.deepEqual(first.map(artist => artist.slug), ['zeljko', 'discography'])
  assert.deepEqual(Object.keys(first[0]).sort(), ['category', 'id', 'image', 'name', 'slug'])
  await biographyIndex.readBiographyArtists('strane')
  assert.equal(calls.filter(call => call[0] === 'artist' && call[1] === 'many').length, 2)
  const definition = definitions.find(item => item.keys[0] === 'public-biography-index-v1')
  assert.equal(definition.options.revalidate, 300)
  assert.ok(definition.options.tags.includes('seo-sitemap'), 'existing artist/admin invalidation must expire this index')
})

test('biography index errors are retried and an invalidated index observes new content', async () => {
  down = true
  await assert.rejects(biographyIndex.readBiographyArtists('domace'))
  down = false
  data.artists = []
  assert.deepEqual(await biographyIndex.readBiographyArtists('domace'), [])
  data.artists = [data.artist]
  cacheStore.clear()
  assert.equal((await biographyIndex.readBiographyArtists('domace')).length, 1)
})

test('responsive derivatives exist, retain aspect ratio, and meet the mobile first-image budget', async () => {
  const images = require('../lib/site-image-manifest.json')
  assert.equal(Object.keys(images).length, 8)
  for (const image of Object.values(images)) {
    assert.equal(fs.statSync(path.join(root, 'public', image.source)).size, image.sourceBytes)
    for (const variant of image.variants) {
      assert.match(variant.src, /^\/images\/optimized\/[A-Za-z]+-\d+-[a-f0-9]{12}\.webp$/)
      const file = path.join(root, 'public', variant.src), actual = await sharp(file).metadata()
      assert.equal(actual.format, 'webp'); assert.equal(actual.width, variant.width); assert.equal(actual.height, variant.height)
      assert.equal(fs.statSync(file).size, variant.bytes); assert.ok(variant.bytes < image.sourceBytes)
    }
    assert.match(image.srcSet, /640w|480w/)
  }
  assert.ok(images.heroStrane.variants[0].bytes < 40000)
})
