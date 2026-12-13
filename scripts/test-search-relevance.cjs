/* eslint-disable @typescript-eslint/no-require-imports -- Isolated query orchestration and safety fixtures. */
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node'}})
const {test}=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module'),path=require('node:path')
const {prepareSongQuery,rankSearchResults}=require('../lib/songSearch.ts')
const calls=[];let strict=[],similar=[]
const prisma={$queryRaw:async sql=>{
  const text=sql.text??sql.join('');calls.push(text)
  assert.doesNotMatch(text,/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE|DROP|set_config)\b/i)
  if(text.includes('pg_extension'))return[{schema:'extensions'}]
  if(text.includes('WITH artists'))return similar
  return strict
}}
const original=Module._load
Module._load=function(request,parent,main){if(request==='@/lib/prisma')return{prisma};if(request.startsWith('@/'))request=path.join(__dirname,'..',request.slice(2));return original.call(this,request,parent,main)}
let server;try{server=require('../lib/songSearchServer.ts')}finally{Module._load=original}
const hotel={id:'hotel',title:'Hotel California',slug:'hotel-california',category:'strane',artist:{name:'Eagles',slug:'eagles'},popularity:1}
test('strict matches never invoke suggestions; empty searches use bounded, visibly marked corrections only',async()=>{
  strict=[hotel];calls.length=0
  assert.deepEqual(await server.normalizedSongSearch(prepareSongQuery('Hotel California')),[hotel]);assert.equal(calls.length,1)
  strict=[];similar=[hotel,{...hotel,id:'unrelated',title:'Hotel Metallica',popularity:999}];calls.length=0
  const result=rankSearchResults(await server.normalizedSongSearch(prepareSongQuery('Hotel Calfornia')),'Hotel Calfornia')
  assert.deepEqual(result,[{id:'hotel',title:hotel.title,slug:hotel.slug,category:hotel.category,artist:hotel.artist,match:'similar'}]);assert.equal(calls.length,3)
  for(const query of ['zz','ab%_','x'.repeat(41)]){calls.length=0;assert.deepEqual(await server.normalizedSongSearch(prepareSongQuery(query)),[]);assert.equal(calls.length,1)}
  similar=[hotel];assert.deepEqual(await server.normalizedSongSearch(prepareSongQuery('Hotel Metalicca')),[])
})
test('similarity SQL binds hostile terms, rejects injected namespaces and reads only bounded public metadata',()=>{
  assert.throws(()=>server.similarSearchQuery(prepareSongQuery('Hotel'), 'extensions";DROP TABLE "Song";--'))
  const query=server.similarSearchQuery(prepareSongQuery('ab%_ OR 1=1'), 'extensions')
  assert.ok(query.values.includes('ab%_'));assert.equal(query.text.includes('ab%_'),false)
  assert.match(query.text,/"extensions"\.word_similarity/);assert.match(query.text,/LIMIT 80/)
  assert.doesNotMatch(query.text,/lyrics|password|email|phone|userId/i)
})
