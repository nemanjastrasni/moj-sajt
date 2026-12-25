/* eslint-disable @typescript-eslint/no-require-imports -- Offline identity, stale-content and SSR regression checks. */
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', moduleResolution: 'Node', jsx: 'react-jsx' } })
const { test } = require('node:test')
const assert = require('node:assert/strict')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { load } = require('cheerio')
const fixtures = require('./fixtures/biography-recovery.json')
const { reviewedSerbianBiography, getReviewedBiography } = require('../lib/biographies/reviewed.ts')
const { biographyMetadataText } = require('../lib/seo/content.ts')
const ReviewedBio = require('../app/(sr)/biografija/components/ReviewedBio.tsx').default

test('verified incomplete biographies render complete paragraphs and public source links on the server', () => {
  for (const artist of fixtures) {
    const correction = reviewedSerbianBiography(artist)
    assert.ok(correction)
    const $ = load(renderToStaticMarkup(React.createElement(ReviewedBio, { paragraphs: correction.paragraphs.sr, sources: correction.sources, language: 'sr' })))
    assert.equal($('p').length, correction.paragraphs.sr.length + 1)
    assert.deepEqual($('a').toArray().map(el => $(el).attr('href')), correction.sources.map(source => source.href))
    assert.equal(getReviewedBiography(artist), null)
    assert.ok(correction.paragraphs.sr.every(paragraph => paragraph.endsWith('.')))
    assert.ok(correction.paragraphs.sr.every(paragraph => $('body').text().includes(paragraph)))
    const metadata = biographyMetadataText({ ...artist, bio: correction.paragraphs.sr.join(' ') })
    assert.ok(metadata.description.includes(artist.name.split(' ')[0]))
    assert.doesNotMatch($('body').text(), /Kao deo grupe Miligram Kao solo izvođač|Schott musi$/)
  }
})

test('later administrator edits and mismatched identities never receive an old correction', () => {
  for (const artist of fixtures) {
    for (const change of [{ bio: artist.bio + ' Izmenjeno.' }, { bio: null }, { id: 'other' }, { category: 'domace' }, { slug: 'other' }]) {
      assert.equal(reviewedSerbianBiography({ ...artist, ...change }), null)
    }
    assert.ok(reviewedSerbianBiography({ ...artist, bio: null, bioShort: artist.bio }))
    assert.equal(reviewedSerbianBiography({ ...artist, bio: 'Novi glavni tekst.', bioShort: artist.bio }), null)
  }
})
