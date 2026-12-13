/* eslint-disable @typescript-eslint/no-require-imports -- Read-only relevance audit against PostgreSQL. */
const path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict'),{parseArgs}=require('node:util')
const root=path.resolve(__dirname,'..')
require('@next/env').loadEnvConfig(root)
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node'}})
let db
const original=Module._load
Module._load=function(request,parent,main){
  if(request==='@/lib/prisma')return{prisma:{$queryRaw:async(sql,...args)=>{
    const text=typeof sql.text==='string'?sql.text:sql.map((part,index)=>part+(index<args.length?'$'+(index+1):'')).join('')
    assert.match(text,/^\s*(?:SELECT|WITH)\b/)
    return(await db.query(text,typeof sql.text==='string'?sql.values:args)).rows
  }}}
  if(request.startsWith('@/'))request=path.join(root,request.slice(2))
  return original.call(this,request,parent,main)
}
let server;try{server=require('../lib/songSearchServer.ts')}finally{Module._load=original}
const {prepareSongQuery,rankSearchResults,searchPhrase}=require('../lib/songSearch.ts')
const {Prisma}=require('@prisma/client')
async function main(){
  const {values}=parseArgs({options:{ca:{type:'string'},plans:{type:'boolean',default:false}}})
  db=await require('./lib/artist-image-source.cjs').databaseClient(values.ca)
  try{
    await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    const samples=['АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ','S.A.R.S.','S.A.R.S','A.B','Bajaga – Moji drugovi',"Don't stop",'Don’t stop','Rock / Blues','100%_literal']
    const normalization=Prisma.sql`SELECT value, ${server.canonicalSearchSql(Prisma.sql`value`)} AS folded FROM jsonb_array_elements_text(${JSON.stringify(samples)}::jsonb) sample(value)`
    for(const row of (await db.query(normalization.text,normalization.values)).rows)assert.equal(row.folded,searchPhrase(row.value))
    const results=[]
    const run=async query=>{const start=performance.now(),rows=rankSearchResults(await server.normalizedSongSearch(prepareSongQuery(query)),query);assert.ok(rows.length<=12);assert.ok(rows.every(row=>!('lyrics'in row)&&!('popularity'in row)));results.push({query,count:rows.length,elapsedMs:Math.round(performance.now()-start),similar:rows.some(row=>row.match==='similar')});return rows}
    for(const variants of [['Zemlja','земља'],['Djordje Balasevic','Ђорђе Балашевић'],['Riblja Corba','Рибља чорба'],['SARS','S.A.R.S.','S.A.R.S'],['Bajaga - Moji drugovi','Bajaga moji drugovi']]){
      let ids
      for(const query of variants){const rows=await run(query);assert.ok(rows.length);if(ids)assert.deepEqual(rows.map(row=>row.id),ids);else ids=rows.map(row=>row.id)}
    }
    const exact=await run('Hotel California'),typo=await run('Hotel Calfornia')
    assert.ok(exact.length&&typo.some(row=>row.id===exact[0].id));assert.ok(typo.every(row=>row.match==='similar'));assert.ok(exact.every(row=>!row.match))
    assert.ok((await run('Zmelja')).some(row=>searchPhrase(row.title)==='zemlja'))
    assert.ok((await run('Balasevci')).every(row=>searchPhrase(row.artist.name).includes('balasevic')))
    assert.ok((await run('SARS')).slice(0,3).every(row=>searchPhrase(row.artist.name).startsWith('sars')))
    const plans=[]
    if(values.plans)for(const query of ['Zemlja','Riblja Corba','SARS']){
      const sql=server.normalizedSearchQuery(prepareSongQuery(query)),plan=(await db.query('EXPLAIN (ANALYZE, FORMAT JSON, TIMING OFF) '+sql.text,sql.values)).rows[0]['QUERY PLAN'][0]
      const indexes=node=>[node['Index Name'],...(node.Plans??[]).flatMap(indexes)].filter(Boolean)
      plans.push({query,executionMs:plan['Execution Time'],indexes:[...new Set(indexes(plan.Plan))]})
    }
    await db.query('ROLLBACK');console.log(JSON.stringify({readOnly:true,passed:true,results,...(values.plans?{plans}:{})},null,2))
  }catch(error){await db.query('ROLLBACK').catch(()=>{});throw error}finally{await db.end()}
}
main().catch(error=>{console.error('Search relevance audit failed:',error.code||error.name);process.exitCode=1})
