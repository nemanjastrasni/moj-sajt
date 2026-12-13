/* eslint-disable @typescript-eslint/no-require-imports -- Temporary-table renewal regression; never writes production rows. */
const path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict'),{parseArgs}=require('node:util')
require('@next/env').loadEnvConfig(path.resolve(__dirname,'..'))
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node'}})
let db,cacheFailure=false
const id='779ce586-ef67-4c20-a66d-7268fc30cf44'
const tx={
  user:{findUnique:async({where})=>(await db.query('SELECT role,banned FROM pg_temp.renewal_user WHERE id=$1',[where.id])).rows[0]??null},
  partnerAd:{
    findFirst:async({where})=>{
      const ad=(await db.query('SELECT * FROM pg_temp.renewal_ad WHERE id=$1 AND version=$2 AND "archivedAt" IS NULL',[where.id,where.version])).rows[0]
      if(!ad)return null
      ad._count={placements:(await db.query('SELECT count(*)::int AS n FROM pg_temp.renewal_placement WHERE "adId"=$1',[where.id])).rows[0].n};return ad
    },
    updateMany:async({where,data})=>{
      assert.deepEqual(Object.keys(data).sort(),['active','endsAt','version'])
      return{count:(await db.query('UPDATE pg_temp.renewal_ad SET active=$1,"endsAt"=$2,version=version+1 WHERE id=$3 AND version=$4 AND "archivedAt" IS NULL',[data.active,data.endsAt,where.id,where.version])).rowCount}
    },
  },
}
const prisma={$transaction:async work=>{
  await db.query('SAVEPOINT renewal_action')
  try{const value=await work(tx);await db.query('RELEASE SAVEPOINT renewal_action');return value}
  catch(error){await db.query('ROLLBACK TO SAVEPOINT renewal_action');await db.query('RELEASE SAVEPOINT renewal_action');throw error}
}}
const original=Module._load
Module._load=function(request,parent,main){
  if(request==='server-only')return{}
  if(request==='@/lib/prisma')return{prisma}
  if(request==='@/lib/adminSongs/server')return{requireSongAdmin:async()=>({id:'fixture-admin'})}
  if(request==='next/cache')return{unstable_cache:fn=>fn,revalidateTag(){if(cacheFailure)throw Error('cache')},revalidatePath(){}}
  if(request.startsWith('@/'))request=path.join(__dirname,'..',request.slice(2))
  return original.call(this,request,parent,main)
}
let renewAd;try{({renewAd}=require('../lib/partnerAds/server.ts'))}finally{Module._load=original}
async function main(){
  const{values}=parseArgs({options:{ca:{type:'string'}}});db=await require('./lib/artist-image-source.cjs').databaseClient(values.ca)
  try{
    await db.query('BEGIN')
    await db.query('CREATE TEMP TABLE renewal_user(id TEXT PRIMARY KEY,role TEXT,banned BOOLEAN) ON COMMIT DROP')
    await db.query('CREATE TEMP TABLE renewal_ad(id UUID PRIMARY KEY,version INTEGER,active BOOLEAN,"startsAt" TIMESTAMPTZ,"endsAt" TIMESTAMPTZ,"archivedAt" TIMESTAMPTZ,format TEXT,media JSONB,title TEXT,link TEXT,notes TEXT) ON COMMIT DROP')
    await db.query('CREATE TEMP TABLE renewal_placement("adId" UUID,position TEXT,priority INTEGER) ON COMMIT DROP')
    await db.query('CREATE TEMP TABLE renewal_stat("adId" UUID,impressions INTEGER,clicks INTEGER) ON COMMIT DROP')
    await db.query("INSERT INTO pg_temp.renewal_user VALUES ('fixture-admin','admin',false)")
    await db.query("INSERT INTO pg_temp.renewal_ad VALUES ($1,1,true,'2026-01-01T00:00:00Z','2028-12-13T14:20:00Z',NULL,'TEXT',NULL,'Fixture','https://fixture.example/','Keep notes')",[id])
    await db.query("INSERT INTO pg_temp.renewal_placement VALUES ($1,'TUNER',7)",[id]);await db.query('INSERT INTO pg_temp.renewal_stat VALUES ($1,123,9)',[id])
    const read=async()=>(await db.query('SELECT * FROM pg_temp.renewal_ad WHERE id=$1',[id])).rows[0]
    const before=await read(),request={id,version:1,days:90,confirmed:true}
    cacheFailure=true
    const result=await renewAd(request);cacheFailure=false
    const after=await read()
    assert.equal(Date.parse(result.endsAt),before.endsAt.getTime()+90*86400000)
    assert.deepEqual(after,{...before,version:2,endsAt:new Date(result.endsAt)})
    await assert.rejects(renewAd(request),error=>error.status===409)
    assert.deepEqual(await read(),after)
    assert.deepEqual((await db.query('SELECT position,priority FROM pg_temp.renewal_placement')).rows,[{position:'TUNER',priority:7}])
    assert.deepEqual((await db.query('SELECT impressions,clicks FROM pg_temp.renewal_stat')).rows,[{impressions:123,clicks:9}])
    await db.query("UPDATE pg_temp.renewal_ad SET active=false,\"endsAt\"=NOW()-interval '2 days'")
    const start=Date.now(),expired=await renewAd({...request,version:2,days:30})
    assert.ok(Date.parse(expired.endsAt)>=start+30*86400000&&Date.parse(expired.endsAt)<=Date.now()+30*86400000)
    assert.equal((await read()).active,true)
    await db.query("UPDATE pg_temp.renewal_user SET banned=true")
    await assert.rejects(renewAd({...request,version:3}),error=>error.status===403)
    await db.query("UPDATE pg_temp.renewal_user SET banned=false")
    await db.query('UPDATE pg_temp.renewal_ad SET "archivedAt"=NOW()')
    await assert.rejects(renewAd({...request,version:3}),error=>error.status===409)
    await db.query('UPDATE pg_temp.renewal_ad SET "archivedAt"=NULL,"endsAt"=NULL')
    await assert.rejects(renewAd({...request,version:3}),error=>error.status===422)
    await db.query('ROLLBACK')
    console.log('PASS: future/expired renewals, stale version, banned admin, archive, indefinite end, preserved link/notes/placements/stats and committed-cache failure. Only temporary tables used; rolled back.')
  }catch(error){await db.query('ROLLBACK').catch(()=>{});throw error}finally{await db.end()}
}
main().catch(error=>{console.error('Ad renewal DB regression failed:',error.code||error.name);process.exitCode=1})
