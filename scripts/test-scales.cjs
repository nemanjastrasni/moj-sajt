/* eslint-disable @typescript-eslint/no-require-imports -- Independent musical fixtures and controlled Web Audio clock. */
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node',jsx:'react-jsx'}})
const {test}=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module'),path=require('node:path')
const {scales,scaleById,scaleNotes,scalePosition,scaleSequence,fretboard,guitarTuning,pitchClass}=require('../lib/scales/model.ts')
const {ScaleAudio,midiFrequency}=require('../lib/scales/audio.ts')

test('independent C-scale fixtures verify every formula and enharmonic spelling',()=>{
 const expected={
  'minor-pentatonic':['C','E♭','F','G','B♭'],major:['C','D','E','F','G','A','B'],
  'natural-minor':['C','D','E♭','F','G','A♭','B♭'],'major-pentatonic':['C','D','E','G','A'],
  'minor-blues':['C','E♭','F','G♭','G','B♭'],dorian:['C','D','E♭','F','G','A','B♭'],
  mixolydian:['C','D','E','F','G','A','B♭'],'jazz-minor':['C','D','E♭','F','G','A','B'],
  'whole-tone':['C','D','E','F♯','G♯','B♭'],
  'diminished-half-whole':['C','D♭','D♯','E','F♯','G','A','B♭'],
  'diminished-whole-half':['C','D','E♭','F','G♭','A♭','A','B'],
  'bebop-dominant':['C','D','E','F','G','A','B♭','B'],
  'harmonic-minor':['C','D','E♭','F','G','A♭','B'],
  chromatic:['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],
  phrygian:['C','D♭','E♭','F','G','A♭','B♭'],lydian:['C','D','E','F♯','G','A','B'],
  locrian:['C','D♭','E♭','F','G♭','A♭','B♭'],
  'phrygian-dominant':['C','D♭','E','F','G','A♭','B♭'],
  'double-harmonic':['C','D♭','E','F','G','A♭','B'],
  'hungarian-minor':['C','D','E♭','F♯','G','A♭','B'],
  'lydian-dominant':['C','D','E','F♯','G','A','B♭'],
  altered:['C','D♭','D♯','E','G♭','A♭','B♭'],
 }
 assert.deepEqual(scales.map(s=>s.id).sort(),Object.keys(expected).sort())
 for(const scale of scales){assert.deepEqual(scaleNotes(0,scale).map(n=>n.name),expected[scale.id],scale.id);assert.equal(new Set(scale.intervals).size,scale.intervals.length)}
 assert.deepEqual(scaleNotes(1,scaleById('minor-pentatonic')).map(n=>n.name),['C♯','E','F♯','G♯','B'])
 assert.deepEqual(scaleNotes(1,scaleById('major')).map(n=>n.name),['D♭','E♭','F','G♭','A♭','B♭','C'])
})

test('all 264 combinations preserve pitch spelling, fret position, octaves and reachable suggested fingerings',()=>{
 assert.equal(scales.length*12,264)
 const natural={C:0,D:2,E:4,F:5,G:7,A:9,B:11}
 for(let root=0;root<12;root++)for(const scale of scales){
  const notes=scaleNotes(root,scale),wanted=new Set(notes.map(n=>n.pitch))
  for(const note of notes){const acc=[...note.name.slice(1)].reduce((n,c)=>n+(c==='♯'?1:-1),0);assert.equal(pitchClass(natural[note.name[0]]+acc),note.pitch)}
  const board=fretboard(root,scale,24)
  assert.ok(board.length>0)
  for(const note of board){assert.equal(note.midi,guitarTuning[6-note.string]+note.fret);assert.ok(wanted.has(pitchClass(note.midi)))}
  const position=scalePosition(root,scale)
  for(const note of position.positions){assert.ok(wanted.has(pitchClass(note.midi)));assert.ok(note.fret>=0&&note.fret<=24);if(position.fingering)assert.ok(note.finger>=1&&note.finger<=4)}
  const up=scaleSequence(root,scale,'up')
  assert.equal(pitchClass(up[0]),root);assert.equal(up.at(-1)-up[0],12)
  assert.ok(up.every((m,i)=>i===0||m>up[i-1]))
  assert.deepEqual(scaleSequence(root,scale,'down'),[...up].reverse())
  if(position.fingering)for(const midi of up)assert.ok(position.positions.some(note=>note.midi===midi),`${root}/${scale.id}/${midi}`)
 }
})

test('new modes match their parent scales and preserve the distinction between dominant and double harmonic',()=>{
 const mode=(id,start)=>{const intervals=scaleById(id).intervals;return [...intervals.slice(start),...intervals.slice(0,start)].map(n=>pitchClass(n-intervals[start]))}
 for(const [id,parent,start] of [['phrygian','major',2],['lydian','major',3],['locrian','major',6],['phrygian-dominant','harmonic-minor',4],['lydian-dominant','jazz-minor',3],['altered','jazz-minor',6],['hungarian-minor','double-harmonic',3]]){
  assert.deepEqual(scaleById(id).intervals,mode(parent,start),id)
  for(let root=0;root<12;root++)assert.equal(scalePosition(root,scaleById(id)).fingering,false)
 }
 assert.equal(scaleById('double-harmonic').intervals.at(-1),11)
 assert.equal(scaleById('phrygian-dominant').intervals.at(-1),10)
 assert.equal(scaleById('minor-pentatonic').id,scales[0].id,'keep the initial selection unchanged')
})

test('pentatonic A box is a practical reference and chromatic and symmetric collections are explicit',()=>{
 const position=scalePosition(9,scaleById('minor-pentatonic'))
 assert.equal(position.first,5);assert.equal(position.last,8)
 assert.deepEqual(position.positions.filter(n=>n.string===6).map(n=>[n.fret,n.finger,n.name]),[[5,1,'A'],[8,4,'C']])
 for(let root=0;root<12;root++)assert.equal(new Set(scaleNotes(root,scaleById('chromatic')).map(n=>n.pitch)).size,12)
 assert.deepEqual(scaleNotes(0,scaleById('whole-tone')).map(n=>n.pitch),[0,2,4,6,8,10])
 assert.equal(scalePosition(0,scaleById('jazz-minor')).fingering,false)
 const both=scaleSequence(9,scaleById('minor-pentatonic'),'both')
 assert.deepEqual(both,[45,48,50,52,55,57,55,52,50,48,45])
 const loop=scaleSequence(9,scaleById('minor-pentatonic'),'both',true)
 assert.notEqual(loop.at(-1),loop[0],'loop boundary must not repeat the same root twice')
})

function clockFixture(work){
 const saved={setTimeout,clearTimeout,setInterval,clearInterval},timers=new Map(),intervals=new Map(),voices=[],gains=[]
 let now=0,serial=0,closed=0
 global.setTimeout=(fn,ms)=>{const id=++serial;timers.set(id,{fn,when:now+ms/1000});return id}
 global.clearTimeout=id=>timers.delete(id)
 global.setInterval=fn=>{const id=++serial;intervals.set(id,fn);return id}
 global.clearInterval=id=>intervals.delete(id)
 const context={get currentTime(){return now},state:'running',destination:{},close(){closed++;this.state='closed';return Promise.resolve()},
  createGain(){const row={value:0,setValueAtTime(v,t){this.value=v;gains.push([v,t])},linearRampToValueAtTime(v,t){this.value=v;gains.push([v,t])}};return{gain:row,connect(){},disconnect(){}}},
  createOscillator(){const node={frequency:{value:0},type:'sine',connect(){},disconnect(){},start(time){this.startTime=time},stop(time){this.stopTime=time??now}};voices.push(node);return node},
 }
 const advance=seconds=>{const until=now+seconds;while(now<until){now+=.025;for(const fn of [...intervals.values()])fn();for(const [id,timer]of [...timers])if(timer.when<=now){timers.delete(id);timer.fn()}for(const voice of voices)if(!voice.ended&&voice.stopTime<=now){voice.ended=true;voice.onended?.()}}}
 try{work({context,advance,jump:seconds=>{now+=seconds},voices,gains,timers,intervals,closed:()=>closed})}finally{Object.assign(global,saved)}
}

test('audio schedules correct pitches and beat spacing at minimum, normal and maximum tempo',()=>{
 assert.equal(midiFrequency(69),440);assert.equal(midiFrequency(81),880)
 for(const bpm of [40,80,240])clockFixture(({context,advance,voices,closed,timers,intervals})=>{
  const heard=[];let completed=0
  const audio=new ScaleAudio(context,n=>heard.push(n),()=>completed++)
  audio.start({notes:[60,64,67],bpm,volume:50,click:true,loop:false});advance(6)
  assert.deepEqual(heard,[60,64,67]);assert.equal(completed,1);assert.equal(closed(),1)
  const tones=voices.filter(v=>v.type==='triangle');assert.equal(tones.length,3)
  assert.ok(Math.abs(tones[1].startTime-tones[0].startTime-60/bpm)<1e-8)
  assert.equal(tones[0].frequency.value,midiFrequency(60));assert.equal(voices.filter(v=>v.type==='sine').length,3)
  assert.equal(timers.size,0);assert.equal(intervals.size,0);audio.dispose();assert.equal(closed(),1)
 })
})

test('loop cancellation releases scheduled audio and mute never schedules positive gain',()=>clockFixture(({context,advance,voices,gains,timers,intervals,closed})=>{
 const heard=[],audio=new ScaleAudio(context,n=>heard.push(n),()=>assert.fail('Stopped loop completed'))
 audio.start({notes:[60,62],bpm:240,volume:0,click:false,loop:true});advance(1)
 const count=heard.length;assert.ok(count>=3);assert.ok(gains.every(([value])=>value===0))
 audio.dispose();advance(3);assert.equal(heard.length,count);assert.equal(closed(),1)
 assert.equal(timers.size,0);assert.equal(intervals.size,0);assert.ok(voices.every(v=>v.stopTime<=context.currentTime))
}))

test('malformed audio requests do not start a clock or create voices',()=>clockFixture(({context,voices,intervals})=>{
 for(const data of [{notes:[]},{notes:[NaN]},{notes:[128]},{bpm:0},{bpm:Infinity},{volume:101}]){
  const audio=new ScaleAudio(context,()=>{},()=>{})
  assert.throws(()=>audio.start({notes:[60],bpm:80,volume:50,click:false,loop:false,...data}));assert.equal(voices.length,0);assert.equal(intervals.size,0)
 }
}))

test('a stalled browser skips missed beats instead of bursting queued notes on recovery',()=>clockFixture(({context,advance,jump,voices})=>{
 const audio=new ScaleAudio(context,()=>{},()=>{})
 audio.start({notes:[60,62],bpm:240,volume:50,click:true,loop:true})
 const initial=voices.length;jump(10);advance(.025)
 assert.ok(voices.length-initial<=2,'only the current note/click may be scheduled after a long stall')
 audio.dispose()
}))

test('initial page renders all root choices and a usable fretboard without starting audio',()=>{
 const original=Module._load,React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{load}=require('cheerio')
 Module._load=function(request,parent,main){
  if(request==='./UiText')return{useI18n:()=>({locale:'sr'})}
  if(request.endsWith('.module.css'))return{__esModule:true,default:new Proxy({},{get:(_,key)=>key})}
  if(request.startsWith('@/'))request=path.join(__dirname,'..',request.slice(2))
  return original.call(this,request,parent,main)
 }
 try{
  const Explorer=require('../app/components/ScaleExplorer.tsx').default,$=load(renderToStaticMarkup(React.createElement(Explorer)))
  assert.equal($('fieldset button').length,12);assert.equal($('select').first().find('option').length,22)
  assert.match($('h2').text(),/C.*Molska pentatonika/);assert.match($.text(),/C – E♭ – F – G – B♭/)
  assert.ok($('button[aria-label*="žica"]').length>20);assert.equal($('button[aria-pressed=true]').first().text(),'C')
 }finally{Module._load=original}
})
