/* eslint-disable @typescript-eslint/no-require-imports -- Source-backed domain and HTML fixtures; no public writes. */
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node',jsx:'react-jsx'}})
const{test}=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module'),path=require('node:path'),{renderToStaticMarkup}=require('react-dom/server'),React=require('react')
const{domainRedirects,PRIMARY_SITE_URL}=require('../lib/seo/domain.cjs'),{resolveSiteOrigin}=require('../lib/seo/site.ts')
let fail=false,reads=0
const songs=Array.from({length:5},(_,i)=>({id:'s'+i,title:'Pesma '+i,slug:'pesma-'+i,category:'domace',artist:{name:'Izvođač',slug:'izvodjac'}}))
const original=Module._load
require.extensions['.css']=module=>{module.exports={}}
Module._load=function(request,parent,main){if(request==='@/lib/homeSongsServer')return{getHomeSongs:async()=>{reads++;if(fail)throw Error('private-db-secret');return songs}};if(request==='./UiText')return{useI18n:()=>({t:s=>s})};if(request==='../components/UiText')return{__esModule:true,default:({text})=>React.createElement('span',null,text)};if(['../components/HomeRepertoire','../components/Hero','../components/StructuredData'].includes(request))return{__esModule:true,default:()=>null};if(request==='next/link')return{__esModule:true,default:props=>React.createElement('a',props)};if(request.startsWith('@/'))request=path.join(__dirname,'..',request.slice(2));return original.call(this,request,parent,main)}
let Page,robots,config
try{Page=require('../app/(sr)/page.tsx').default;robots=require('../app/robots.ts').default;config=require('../next.config.ts').default}finally{Module._load=original}
test('official www domain replaces the known aliases without redirecting preview or development',()=>{
  for(const env of [{},{SITE_URL:'https://gitarakordi.com/'},{SITE_URL:'www.gitarakordi.com'},{SITE_URL:'https://moj-sajt-rho.vercel.app/'},{SITE_URL:'gitarakordi.onrender.com'},{VERCEL_PROJECT_PRODUCTION_URL:'moj-sajt-rho.vercel.app'}])assert.equal(resolveSiteOrigin(env),PRIMARY_SITE_URL)
  assert.equal(domainRedirects({NODE_ENV:'development',SITE_URL:PRIMARY_SITE_URL}).length,0)
  assert.equal(domainRedirects({NODE_ENV:'production',VERCEL_ENV:'preview',SITE_URL:PRIMARY_SITE_URL}).length,0)
})
test('production redirect rules use the official default and normalize a stale hosting-domain setting',()=>{
  for(const settings of [{},{SITE_URL:'https://moj-sajt-rho.vercel.app'},{SITE_URL:'https://gitarakordi.onrender.com'},{VERCEL_PROJECT_PRODUCTION_URL:'www.gitarakordi.com'},{VERCEL_PROJECT_PRODUCTION_URL:'moj-sajt-rho.vercel.app'}]){
    const rules=domainRedirects({NODE_ENV:'production',...settings})
    assert.equal(rules.length,3)
    assert.ok(rules.every(rule=>rule.destination===PRIMARY_SITE_URL+'/:path*'))
  }
})
test('production redirects match only the three exact legacy hosts',()=>{
  const rules=domainRedirects({NODE_ENV:'production',VERCEL_ENV:'production',SITE_URL:PRIMARY_SITE_URL})
  assert.equal(rules.length,3)
  const matchers=rules.map(r=>new RegExp('^'+r.has[0].value+'$'))
  for(const host of ['gitarakordi.com','moj-sajt-rho.vercel.app','gitarakordi.onrender.com'])assert.equal(matchers.filter(pattern=>pattern.test(host)).length,1)
  for(const host of ['www.gitarakordi.com','gitarakordi-xonrender.com','gitarakordi-pr-12.onrender.com','other.onrender.com'])assert.ok(matchers.every(pattern=>!pattern.test(host)))
  for(const rule of rules){assert.equal(rule.permanent,true);assert.equal(rule.source,'/:path*')}
  for(const SITE_URL of ['https://evil.example','https://gitarakordi.com/bad','https://user:pass@gitarakordi.com','http://gitarakordi.com'])assert.deepEqual(domainRedirects({NODE_ENV:'production',SITE_URL}),[])
})
test('preview robots and headers prohibit indexing without advertising a preview sitemap',async()=>{const previous=process.env.VERCEL_ENV;try{process.env.VERCEL_ENV='preview';const value=robots();assert.equal(value.rules[0].disallow,'/');assert.equal(value.sitemap,undefined);assert.ok((await config.headers()).some(r=>r.source==='/:path*'&&r.headers.some(h=>h.key==='X-Robots-Tag'&&h.value.includes('noindex'))))}finally{if(previous===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=previous}})
test('home lists render ten canonical song links in HTML before client JavaScript',async()=>{fail=false;reads=0;const html=renderToStaticMarkup(await Page());assert.equal((html.match(/href="\/pesme\/domace\/izvodjac\/pesma-/g)||[]).length,10);assert.ok(html.includes('Pesma 0')&&html.includes('Izvođač'));assert.equal(reads,2);assert.doesNotMatch(html,/private-db-secret|lyrics|userId/)})
test('a temporary database outage leaves client retry available instead of failing the entire home page',async()=>{fail=true;try{const html=renderToStaticMarkup(await Page());assert.ok(html.includes('Popularne pesme')&&html.includes('Najnovije pesme'));assert.doesNotMatch(html,/private-db-secret/)}finally{fail=false}})
