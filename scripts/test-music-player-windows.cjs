/* eslint-disable @typescript-eslint/no-require-imports -- Isolated browser-document fixtures. */
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node'}})
const {test}=require('node:test'),assert=require('node:assert/strict')
const {loadYouTubeAPI}=require('../lib/music/youtubePlayer.ts')
const frame=require('../app/(sr)/music-player-frame/route.ts')
function host(){
  const scripts=[],timers=new Set()
  const result={document:{createElement:()=>({dataset:{},addEventListener(){},removeEventListener(){},remove(){this.removed=true}}),head:{appendChild:script=>scripts.push(script)}},setTimeout:fn=>{timers.add(fn);return fn},clearTimeout:fn=>timers.delete(fn)}
  return {result,scripts,timers}
}
test('each player window loads its own YouTube API; concurrent callers share only that document',async()=>{
  const main=host(),pip=host()
  const a=loadYouTubeAPI(main.result),b=loadYouTubeAPI(main.result),c=loadYouTubeAPI(pip.result)
  assert.equal(a,b);assert.notEqual(a,c)
  assert.equal(main.scripts.length,1);assert.equal(pip.scripts.length,1)
  main.result.YT={Player:class Main{}};main.result.onYouTubeIframeAPIReady()
  pip.result.YT={Player:class Floating{}};pip.result.onYouTubeIframeAPIReady()
  assert.equal(await a,main.result.YT);assert.equal(await c,pip.result.YT)
  assert.notEqual(await a,await c);assert.equal(main.timers.size,0);assert.equal(pip.timers.size,0)
})
test('a failed window can retry without resetting the working player in another window',async()=>{
  const main=host(),pip=host();main.result.YT={Player:class{}}
  const failed=loadYouTubeAPI(pip.result)
  for(const timeout of [...pip.timers])timeout()
  await assert.rejects(failed,/YouTube plejer nije dostupan/)
  assert.equal(pip.scripts[0].removed,true)
  const retried=loadYouTubeAPI(pip.result)
  assert.equal(pip.scripts.length,2)
  pip.result.YT={Player:class{}};pip.result.onYouTubeIframeAPIReady()
  assert.equal(await retried,pip.result.YT)
  assert.equal(await loadYouTubeAPI(main.result),main.result.YT)
})
test('the floating player document identifies its real origin and stays out of search results',async()=>{
  const response=frame.GET()
  assert.equal(response.headers.get('referrer-policy'),'strict-origin-when-cross-origin')
  assert.equal(response.headers.get('x-frame-options'),'SAMEORIGIN')
  assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow')
  assert.match(response.headers.get('content-type'),/text\/html/)
  assert.match(await response.text(),/<!doctype html>/)
})
