/* eslint-disable @typescript-eslint/no-require-imports -- Validate reviewed public metadata only; no live database access. */
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node'}})
const {test}=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto')
const rules=require('../lib/seo/song-search-review-rules.json'),{songSearchReviewRevision,reviewedSongIds}=require('../lib/seo/song-search-review.ts')
test('reviewed source IDs are unique and canonical rules do not create chains, loops or cross-artist merges',()=>{
 const sources=new Set()
 for(const rule of rules){
  assert.ok(!sources.has(rule.source.id));sources.add(rule.source.id)
  if(rule.target)assert.notEqual(rule.source.id,rule.target.id)
  else assert.equal(rule.kind,'incomplete')
  if(rule.kind==='duplicate'||rule.kind==='transposed'){
   assert.ok(rule.target)
   assert.equal(rule.source.artistId,rule.target.artistId)
   if(rule.kind==='duplicate')assert.equal(rule.source.fingerprint,rule.target.fingerprint)
   else {
    assert.equal(rule.source.title,rule.target.title)
    assert.notEqual(rule.source.fingerprint,rule.target.fingerprint)
   }
   assert.ok(!rules.some(other=>other.source.id===rule.target.id))
  }
 }
 assert.equal(reviewedSongIds.length,new Set(reviewedSongIds).size)
})
test('existing fragment and Bela Ladja editorial decisions remain intact',()=>{
 assert.equal(rules.find(r=>r.source.id==='cmnab8ez5000nobz4aymhen3e').kind,'incomplete')
 const bela=rules.find(r=>r.source.id==='cmn7xacvi01g1objwhdkln28z');assert.equal(bela.target.id,'cmn7vkg2l00d2ob8gmtkujn4s');assert.equal(bela.source.fingerprint,'750aaa56cd45a2c11c5110e387c66478cf2cf63cefbac30814693f2a3ca5a601')
})
test('the reviewed relocation of Zombie preserves the title, fingerprint and link to its existing alternative',()=>{
 const rule=rules.find(r=>r.source.id==='cmnab8ez5000nobz4aymhen3e')
 assert.deepEqual(rule.sourceAfterArtistMerge,{slug:'zombie-2',artistId:rule.target.artistId,artistSlug:rule.target.artistSlug})
 assert.equal(rule.source.title,rule.target.title)
 assert.equal(rule.source.category,rule.target.category)
 assert.notEqual(rule.source.fingerprint,rule.target.fingerprint)
 assert.notEqual(rule.sourceAfterArtistMerge.slug,rule.target.slug)
})
test('every reviewed snapshot has identity and full content guards, without exporting lyrics or personal data',()=>{
 for(const rule of rules)for(const snapshot of [rule.source,rule.target].filter(Boolean)){assert.deepEqual(Object.keys(snapshot).sort(),['id','title','slug','artistId','artistSlug','category','fingerprint'].sort());assert.match(snapshot.fingerprint,/^[a-f0-9]{64}$/);assert.ok(['domace','narodne','strane'].includes(snapshot.category));assert.ok(snapshot.id&&snapshot.artistId&&snapshot.slug&&snapshot.artistSlug)}
})
test('sitemap cache revision depends on all editorial rule values, including fingerprints',()=>{
 assert.equal(songSearchReviewRevision,createHash('sha256').update(JSON.stringify(rules)).digest('hex'));const edited=structuredClone(rules);edited.at(-1).source.fingerprint='0'.repeat(64);assert.notEqual(songSearchReviewRevision,createHash('sha256').update(JSON.stringify(edited)).digest('hex'))
})
test('distinct chart pairs have unique identities, different content and bilingual labels',()=>{
 const versions=require('../lib/seo/song-version-pairs.json')
 const seen=new Set(reviewedSongIds)
 for(const {first,second} of versions){
  assert.equal(first.snapshot.artistId,second.snapshot.artistId)
  assert.equal(first.snapshot.category,second.snapshot.category)
  assert.notEqual(first.snapshot.fingerprint,second.snapshot.fingerprint)
  assert.notEqual(first.snapshot.slug,second.snapshot.slug)
  assert.notEqual(first.label.sr,second.label.sr)
  for(const {snapshot,label} of [first,second]){
   assert.ok(!seen.has(snapshot.id))
   seen.add(snapshot.id)
   assert.match(snapshot.fingerprint,/^[a-f0-9]{64}$/)
   assert.ok(label.sr&&label.en)
  }
 }
})
