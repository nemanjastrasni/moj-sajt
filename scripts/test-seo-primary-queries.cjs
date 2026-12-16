/* eslint-disable @typescript-eslint/no-require-imports -- Render public entry pages without network or DB. */
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node',jsx:'react-jsx'}})
const {test}=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module'),path=require('node:path'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{load}=require('cheerio')
const {NextRequest}=require('next/server')
const root=path.resolve(__dirname,'..'),original=Module._load
let locale='sr',chords,chordRootPage,basics,content,guides,middleware,references
Module._load=function(request,parent,main){
 if(request==='next/link')return{__esModule:true,default:props=>{const clean={...props};delete clean.prefetch;return React.createElement('a',clean,clean.children)}}
 if(request==='next-auth/middleware')return{withAuth:()=>()=>new Response(null,{status:401})}
 if(request.endsWith('/UiText')||request==='./UiText')return{__esModule:true,default:({text})=>text,useI18n:()=>({locale})}
 if(request.endsWith('/prisma'))throw Error('Unexpected database access')
 if(request.endsWith('.css'))return{__esModule:true,default:{}}
 if(request.startsWith('@/'))request=path.join(root,request.slice(2))
 return original.call(this,request,parent,main)
}
try{chords=require('../app/(sr)/akordi/page.tsx');chordRootPage=require('../app/(sr)/akordi/[root]/page.tsx');basics=require('../lib/guitarBasics.ts');content=require('../lib/seo/content.ts');guides=require('../lib/guitarGuides.ts');middleware=require('../middleware.ts');references=require('../lib/chords/songReferenceLinks.ts')}finally{Module._load=original}

test('guitar chord landing renders eight real shapes and crawlable root links without JavaScript',()=>{
 const $=load(renderToStaticMarkup(React.createElement(chords.default)))
 assert.equal($('h1').length,1);assert.equal($('h1').text(),'Akordi za gitaru')
 assert.match(chords.metadata.title,/^Akordi za gitaru/);assert.equal(new URL(chords.metadata.alternates.canonical).pathname,'/akordi')
 assert.equal($('figure svg').length,8)
 const expected={Em:[0,2,2,0,0,0],Am:[-1,0,2,2,1,0],C:[-1,3,2,0,1,0],G:[3,2,0,0,0,3],D:[-1,-1,0,2,3,2],Dm:[-1,-1,0,2,3,1],E:[0,2,2,1,0,0],A:[-1,0,2,2,2,0]}
 assert.deepEqual(Object.fromEntries(basics.basicGuitarChords.map(c=>[c.name,[...c.frets]])),expected)
 const rowByChord=Object.fromEntries($('#tabela-akorda tbody tr').map((_, row)=>[
   [$(row).find('th a').text(), $(row).find('td').map((_, cell)=>$(cell).text()).get()],
 ]).get())
 assert.deepEqual(rowByChord,Object.fromEntries(Object.entries(expected).map(([name,frets])=>[name,frets.map(fret=>fret<0?'X':String(fret))])))
 for(const c of basics.basicGuitarChords){const fig=$('figure').filter((_,el)=>$(el).find('figcaption').text()===c.name);assert.equal(fig.length,1);assert.equal(fig.find('svg circle').length,c.frets.filter(f=>f>0).length);assert.equal(fig.find('svg').attr('role'),'img');assert.ok($(`a[href="/akordi/${c.root}"]`).length)}
 for(const a of $('a[href^="#"]').toArray())assert.equal($(`[id="${$(a).attr('href').slice(1)}"]`).length,1)
 assert.equal($('[hidden],.sr-only').length,0)
})
test('finger positions align with the fretted strings and the local note names link to the correct roots',()=>{
 const $=load(renderToStaticMarkup(React.createElement(chords.default)))
 assert.match($('#prstored').text(),/kažiprst, srednji, domali i mali prst/)
 for(const chord of basics.basicGuitarChords) {
   assert.equal(chord.fingers.length,6)
   assert.ok(chord.fingers.every((finger,index)=>chord.frets[index]>0?finger>=1&&finger<=4:finger===0))
   const visible=$('#hvat-'+chord.name+' p[aria-describedby="prstored"] code').text()
   assert.equal(visible,chord.fingers.map(finger=>finger||'–').join(' '))
 }
 const noteNames=$('#oznake-h-b')
 assert.match(noteNames.next('p').text(),/Hm je Bm/)
 assert.deepEqual(noteNames.next('p').next('div').find('a').map((_,link)=>$(link).attr('href')).get(),['/akordi/B','/akordi/A%23'])
})
test('new chord explanations remain available in English',()=>{
 locale='en';try{const $=load(renderToStaticMarkup(React.createElement(chords.default)));assert.match($('p').text(),/standard E–A–D–G–B–E tuning/);assert.match($('h2').text(),/Basic guitar chords/);assert.match($('#tabela-akorda caption').text(),/Chord shapes/);assert.match($('#prstored').text(),/suggested fingering/);assert.match($('#oznake-h-b').text(),/What do H, B and B♭ mean/)}finally{locale='sr'}
})
test('both beginner guides link to the fret table',()=>{
 for(const slug of ['kako-se-citaju-akordi-za-gitaru','vezbanje-promene-akorda']){
   assert.ok(guides.getGuitarGuide(slug).links.some(link=>link.href==='/akordi#tabela-akorda'))
 }
})
test('all twelve chord root pages link to their own major, minor and seventh diagrams',async()=>{
 const roots=chordRootPage.generateStaticParams()
 const $landing=load(renderToStaticMarkup(React.createElement(chords.default)))
 const flats={'A#':'Bb','C#':'Db','D#':'Eb','F#':'Gb','G#':'Ab'}
 const alternateRoots={...flats,B:'H'}
 assert.equal(roots.length,12)
 for(const {root} of roots){
   const props={params:Promise.resolve({root})}
   const slug=encodeURIComponent(root)
   const metadata=await chordRootPage.generateMetadata(props)
   const $=load(renderToStaticMarkup(await chordRootPage.default(props)))
   assert.equal(new URL(metadata.alternates.canonical).pathname,`/akordi/${slug}`)
   const card=$landing(`section[aria-labelledby="svi-akordi"] a[href="/akordi/${slug}"]`)
   assert.equal(card.length,1)
   assert.deepEqual(card.find('span').map((_,el)=>$landing(el).text()).get(),alternateRoots[root]?[root,alternateRoots[root]]:[root])
   const label=alternateRoots[root]?`${root} (${alternateRoots[root]})`:root
   assert.equal($('h1').text(),`${label} akordi za gitaru`)
   assert.ok(metadata.title.startsWith(`${label} akordi za gitaru`))
   if(flats[root]) {
     assert.ok($('p').text().includes(`${flats[root]}m i ${flats[root]}7`))
     assert.ok(metadata.description.includes(`${flats[root]}-mol`))
   }
   assert.match(metadata.title, /-dur, .+-mol i .+7$/)
   if(root==='B') {
     assert.match(metadata.description,/H-mol \(Bm\)/)
     assert.match($('p').text(),/H-mol \(Hm\)/)
     assert.equal($('p a[href="/akordi/A%23"]').length,1)
   }
   if(root==='A#') assert.equal($('p a[href="/akordi/B"]').length,1)
   const links=$('nav').find('a[href^="#hvat-"]').toArray()
   assert.deepEqual(links.map(link=>$(link).text()),[`${root}-dur (${root})`,`${root}-mol (${root}m)`,`${root}7`])
   for(const link of links){
     const id=decodeURIComponent($(link).attr('href').slice(1))
     assert.equal($(`[id="${id}"] img`).length,1)
   }
   assert.equal($(`[id="hvat-${root}maj"] span`).text(),root)
   assert.equal($('a[href="/akordi#tabela-akorda"]').length,1)
 }
})
test('all 36 displayed fret examples produce the named chord in standard tuning',async()=>{
 const chromatic=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
 const openMidi=[40,45,50,55,59,64]
 const intervals=[[0,4,7],[0,3,7],[0,4,7,10]]
 for(const {root} of chordRootPage.generateStaticParams()){
  const props={params:Promise.resolve({root})}
  const $=load(renderToStaticMarkup(await chordRootPage.default(props)))
  const table=$('section[aria-labelledby="pragovi-hvatova"] table')
  assert.equal(table.attr('aria-describedby'),'citanje-pragova')
  assert.deepEqual(table.find('thead th span:last-child').map((_,el)=>$(el).text()).get(),['E','A','D','G','B','E'])
  const rows=table.find('tbody tr').toArray()
  assert.deepEqual(rows.map(row=>$(row).find('th').text()),[root,root+'m',root+'7'])
  for(const [index,row] of rows.entries()){
   const frets=$(row).find('td').map((_,cell)=>$(cell).text()).get()
   assert.equal(frets.length,6)
   assert.ok(frets.every(fret=>/^(?:X|[0-9]+)$/.test(fret)))
   const notes=frets.flatMap((fret,string)=>fret==='X'?[]:[openMidi[string]+Number(fret)])
   const rootPitch=chromatic.indexOf(root)
   assert.equal(Math.min(...notes)%12,rootPitch,root)
   const actual=[...new Set(notes.map(note=>(note-rootPitch+12)%12))].sort((a,b)=>a-b)
   // The standard open C7 shape omits the fifth.
   const expected = root === 'C' && index === 2 ? [0,4,10] : intervals[index]
   assert.deepEqual(actual,expected,$(row).find('th').text())
   const target=decodeURIComponent($(row).find('th a').attr('href').slice(1))
   assert.equal($('[id="'+target+'"] img').length,1)
  }
 }
})
test('chord aliases use a permanent redirect before static HTML or authentication',()=>{
 const origin='https://www.gitarakordi.com'
 for(const [alias,canonical] of [
   ['c','C'],['c%23','C%23'],['%43','C'],['Bb','A%23'],['bB','A%23'],['Eb','D%23'],['Ab','G%23'],
   ['Gb','F%23'],['Db','C%23'],['B%E2%99%AD','A%23'],['F%E2%99%AF','F%23'],['Cb','B'],['Fb','E'],['E%23','F'],['B%23','C'],['H','B'],['h','B'],['%48','B'],
 ]){
   const response=middleware.default(new NextRequest(`${origin}/akordi/${alias}`))
   assert.equal(response.status,308)
   assert.equal(response.headers.get('location'),`${origin}/akordi/${canonical}`)
 }
 const tracked=middleware.default(new NextRequest(`${origin}/akordi/Bb?utm_source=guide&view=chart`))
 assert.equal(tracked.headers.get('location'),`${origin}/akordi/A%23?utm_source=guide&view=chart`)
 for(const slug of ['C','C%23','unknown']){
   const response=middleware.default(new NextRequest(`${origin}/akordi/${slug}`))
   assert.equal(response.headers.get('x-middleware-next'),'1')
 }
 assert.equal(middleware.default(new NextRequest(`${origin}/admin`)).status,401)
})
test('practice songs have crawlable links and translated practice instructions',()=>{
 for(const [language,heading] of [['sr','Pesme za vežbanje akorda'],['en','Songs for practising guitar chords']]){
   locale=language
   try {
     const $=load(renderToStaticMarkup(React.createElement(chords.default)))
     const section=$('section[aria-labelledby="pesme-za-vezbanje"]')
     assert.equal(section.find('h2').text(),heading)
     assert.deepEqual(section.find('a').map((_,link)=>$(link).attr('href')).get(),[
       '/pesme/strane/the-beatles/let-it-be-2',
       '/pesme/domace/bajaga/moji-su-drugovi',
       '/pesme/domace/s-a-r-s/lutka',
       '/pesme/narodne/svetlana-ceca-raznatovic/necu-dugo',
     ])
     assert.match(section.find('li').first().text(),language==='sr'?/Počni od prelaza C–G/:/Start with the C–G/)
     assert.match(section.find('li').last().text(),language==='sr'?/A · E · D.*prelaz A–E/s:/A · E · D.*switching from A to E/s)
   } finally { locale='sr' }
 }
})
test('song diagram links are bounded, match the parsed chart and preserve practice order',()=>{
 const links=references.songReferenceLinks('Am Am C Cmaj F#m D/F# Bb G D E')
 assert.deepEqual(links,[
   {chord:'Am',href:'/akordi#hvat-Am'},
   {chord:'C',href:'/akordi#hvat-C'},
   {chord:'F#m',href:'/akordi/F%23#hvat-F%23m'},
   {chord:'D/F#',href:'/akordi/D#hvat-D_f%23'},
   {chord:'Bb',href:'/akordi/A%23#hvat-A%23maj'},
   {chord:'G',href:'/akordi#hvat-G'},
 ])
 assert.deepEqual(references.songReferenceLinks('[C]Probni [G]stih.\nF(#9)').map(link=>link.chord),['C','G'])
 assert.deepEqual(references.songReferenceLinks('e|---0---2---3---|\nB|---1---3---0---|\nBas: C G'),[])
 assert.deepEqual(references.songReferenceLinks('C G Am F E',['G','Am','C','F','D']).map(link=>link.href),[
   '/akordi/G#hvat-Gmaj','/akordi/A#hvat-Am','/akordi/C#hvat-Cmaj','/akordi/F#hvat-Fmaj',
 ])
})
test('biography description uses existing opening text, preserves names and never cuts a word',()=>{
 const bio='Bilja Krstić je pevačica poznata po izvođenju tradicionalne muzike. '+ 'Dodatni podaci o muzičkoj karijeri. '.repeat(15)
 const metadata=content.biographyMetadataText({name:'Bilja Krstić',bio})
 assert.ok(metadata.description.startsWith('Bilja Krstić je pevačica'))
 assert.ok(metadata.description.length<=165);assert.ok(metadata.description.endsWith('…'))
 assert.ok(bio.startsWith(metadata.description.slice(0,-1)))
 assert.equal(content.biographySummary('Kratko.'),'')
 assert.equal(content.biographyMetadataText({name:'X',bio:'Biografija nije dostupna.'}).title,'X – Profil izvođača')
})
test('song descriptions advertise guitar chords only when present in the visible chart',()=>{
 const song={title:'Pesma',artist:{name:'Izvođač'},lyrics:'Am Dm E7\nProbni tekst'}
 assert.match(content.songMetadataText(song).description,/Akordi za gitaru/)
 assert.doesNotMatch(content.songMetadataText({...song,lyrics:'Samo običan tekst.'}).description,/akordi za gitaru/i)
 assert.equal(content.songMetadataText(song,true).index,false)
})
test('an explicitly marked tab is described as tablature only when the visible chart contains tab rows',()=>{
 const song={title:'Probna pesma (Tab)',artist:{name:'Probni bend'},lyrics:'Am\nProbni stih\ne|---0---2---3---|\nB|---1---3---0---|'}
 const tab=content.songMetadataText(song)
 assert.equal(tab.title,'Probna pesma – Probni bend: tabulatura')
 assert.match(tab.description,/Gitarska tabulatura.*sa akordima/)
 assert.equal(tab.index,true)
 assert.doesNotMatch(content.songMetadataText({...song,lyrics:'Am Dm\nOvo je zapis bez tabova.'}).title,/tabulatura/)
 assert.equal(content.songMetadataText(song,true).index,false)
})
