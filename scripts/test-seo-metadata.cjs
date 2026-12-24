/* eslint-disable @typescript-eslint/no-require-imports -- Public metadata regressions use synthetic content only. */
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', moduleResolution: 'Node' } })
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { publicTitle, publicPageMetadata } = require('../lib/seo/metadata.ts')
const { songMetadataText, biographyMetadataText } = require('../lib/seo/content.ts')
const { descriptionForPage } = require('../lib/seo/descriptions.ts')
const legacyRedirects = require('../lib/seo/legacy-redirects.json')

test('long song titles preserve the full identity and a truthful content qualifier', () => {
  const artist = { name: 'Poznati domaći izvođač' }
  const song = { title: 'Pesma sa izrazito dugačkim naslovom', artist, lyrics: 'Am G\nProbni red.' }
  for (const [lyrics, qualifier] of [[song.lyrics, 'akordi'], ['Probni red bez muzičkih oznaka.', 'tekst']]) {
    const text = songMetadataText({ ...song, lyrics })
    const metadata = publicPageMetadata(text.title, text.description, '/pesme/domace/bend/proba', { shortTitle: text.shortTitle })
    assert.deepEqual(metadata.title, { absolute: `${song.title} – ${artist.name}: ${qualifier}` })
    assert.equal(metadata.openGraph.title, metadata.title.absolute)
    assert.equal(metadata.alternates.canonical, 'https://www.gitarakordi.com/pesme/domace/bend/proba')
  }
  const identity = 'Naslov koji mora ostati potpun '.repeat(5).trim()
  assert.equal(publicTitle(identity).text, identity)
})

test('brand suppression changes only the title and preserves canonical filters and alternates', () => {
  assert.deepEqual(publicTitle('Gitarski akordi'), { text: 'Gitarski akordi', absolute: false })
  assert.deepEqual(publicTitle('Gitarski akordi | GitarAkordi'), { text: 'Gitarski akordi | GitarAkordi', absolute: true })
  const title = 'Dugačak naziv javne liste za gitaru sa dodatnim opisom sadržaja'
  const metadata = publicPageMetadata(title, 'Opis liste.', '/plejliste/beginner', { canonicalQuery: { category: 'strane', page: '2' } })
  assert.deepEqual(metadata.title, { absolute: title })
  assert.equal(metadata.alternates.canonical, 'https://www.gitarakordi.com/plejliste/beginner?category=strane&page=2')
  const english = publicPageMetadata(title, 'Guide description.', '/en/guitar-chords')
  assert.equal(english.alternates.languages.en, 'https://www.gitarakordi.com/en/guitar-chords')
  assert.equal(english.alternates.languages['sr-Latn'], 'https://www.gitarakordi.com/akordi')
})

test('descriptions retain actual profile content and end at a sentence or word boundary', () => {
  const opening = 'Ovo je provereni uvodni pasus sa konkretnim podacima o muzičkom radu izvođača i njegovim objavljenim snimcima.'
  const metadata = biographyMetadataText({ name: 'Probni izvođač', bio: opening + ' ' + 'Druga rečenica je dugačka. '.repeat(8) })
  assert.ok(metadata.description.startsWith('Probni izvođač: '))
  assert.ok(metadata.description.includes(opening))
  assert.ok(metadata.description.length <= 160)
  assert.equal(metadata.description.at(-1), '.')
  const unicode = descriptionForPage('A'.repeat(158) + '🎸' + 'B'.repeat(10), '')
  assert.ok(unicode.length <= 160)
  assert.doesNotMatch(unicode, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/u)
})

test('the reviewed Block Out URL has one direct 301 without changing older permanent redirects', () => {
  const source = '/pesme/domace/block-out/finansijska-konstrukcija'
  const rules = legacyRedirects.filter(rule => rule.source === source)
  assert.deepEqual(rules, [{ source, destination: '/pesme/domace/block-out/block-out-finansijska-konstrukcija', statusCode: 301 }])
  assert.equal(legacyRedirects.some(rule => rule.source === rules[0].destination), false)
  assert.equal(legacyRedirects.find(rule => rule.source === '/pesme/strane/the-beatles/yesterday').permanent, true)
})
