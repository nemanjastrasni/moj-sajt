/* eslint-disable @typescript-eslint/no-require-imports -- Independent musical fixtures and controlled Web Audio clock. */
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS',moduleResolution:'Node',jsx:'react-jsx'}})
const {test}=require('node:test'),assert=require('node:assert/strict'),Module=require('node:module'),path=require('node:path')
const {scales,scaleById,scaleNotes,scalePosition,scaleSequence,fretboard,guitarTuning,pitchClass}=require('../lib/scales/model.ts')
const {ScaleAudio,midiFrequency}=require('../lib/scales/audio.ts')
const {pentatonicPosition,connectedPositions,connectionSequence,positionSequence,noteLocation}=require('../lib/scales/positions.ts')

test('independent C-scale fixtures verify every formula and enharmonic spelling',()=>{
 const expected={
  'minor-pentatonic':['C','E♭','F','G','B♭'],major:['C','D','E','F','G','A','B'],
  'natural-minor':['C','D','E♭','F','G','A♭','B♭'],'major-pentatonic':['C','D','E','G','A'],
  'minor-blues':['C','E♭','F','G♭','G','B♭'],dorian:['C','D','E♭','F','G','A','B♭'],
  'major-blues':['C','D','E♭','E','G','A'],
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

test('all 276 combinations preserve pitch spelling, fret position, octaves and reachable suggested fingerings',()=>{
 assert.equal(scales.length*12,276)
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

test('five A minor pentatonic positions match independent string/fret fixtures',()=>{
 const expected=[[[5,8],[5,7],[5,7],[5,7],[5,8],[5,8]],[[8,10],[7,10],[7,10],[7,9],[8,10],[8,10]],[[10,12],[10,12],[10,12],[9,12],[10,13],[10,12]],[[12,15],[12,15],[12,14],[12,14],[13,15],[12,15]],[[15,17],[15,17],[14,17],[14,17],[15,17],[15,17]]]
 for(let box=0;box<5;box++)assert.deepEqual([6,5,4,3,2,1].map(string=>pentatonicPosition(9,box).positions.filter(n=>n.string===string).map(n=>n.fret)),expected[box])
 assert.throws(()=>pentatonicPosition(9,5));assert.throws(()=>pentatonicPosition(9,-1))
})

test('all 60 positions and adjacent connections stay playable, retain exact locations and share one note per string',()=>{
 for(let root=0;root<12;root++)for(let index=0;index<5;index++){
  const p=pentatonicPosition(root,index),c=connectedPositions(root,index),wanted=new Set(scaleNotes(root,scaleById('minor-pentatonic')).map(n=>n.pitch))
  assert.equal(p.positions.length,12);assert.equal(c.shared.size,6)
  for(const string of [1,2,3,4,5,6])assert.equal([...c.shared].filter(key=>key.startsWith(string+':')).length,1)
  for(const n of [...p.positions,...c.positions]){
   assert.ok(n.fret>=1&&n.fret<=24);assert.ok(n.finger>=1&&n.finger<=4)
   assert.equal(n.midi,guitarTuning[6-n.string]+n.fret);assert.ok(wanted.has(pitchClass(n.midi)))
  }
  const up=positionSequence(p.positions,'up'),down=positionSequence(p.positions,'down'),both=positionSequence(p.positions,'both'),loop=positionSequence(p.positions,'both',true)
  assert.deepEqual(down,[...up].reverse());assert.equal(both.length,23);assert.equal(loop.length,22)
  assert.ok(up.every((n,i)=>!i||n.midi>up[i-1].midi));assert.notEqual(loop[0].midi,loop.at(-1).midi)
  const route=connectionSequence(c)
  assert.equal(route.length,24);assert.deepEqual(route.slice(0,12).map(noteLocation),c.boxes[0].positions.map(noteLocation))
  assert.deepEqual(route.slice(12).map(noteLocation),[...c.boxes[1].positions].reverse().map(noteLocation))
  assert.equal(route[0].box,index+1);assert.equal(route.at(-1).box,(index+1)%5+1)
 }
 const wrap=connectedPositions(9,4)
 assert.deepEqual(wrap.boxes[1].positions.filter(n=>n.string===6).map(n=>n.fret),[17,20])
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

test('audio cursor follows the exact connection path, wraps indices and accepts longer position exercises',()=>clockFixture(({context,advance})=>{
 const route=connectionSequence(connectedPositions(9,0)),heard=[]
 const audio=new ScaleAudio(context,(midi,index)=>heard.push([midi,index]),()=>{})
 audio.start({notes:route.map(n=>n.midi),bpm:240,volume:0,click:false,loop:true});advance(6.3)
 assert.deepEqual(heard.slice(0,24),route.map((n,i)=>[n.midi,i]));assert.equal(heard[24][1],0);audio.dispose()
 const long=new ScaleAudio(context,()=>{},()=>{})
 assert.doesNotThrow(()=>long.start({notes:Array(59).fill(60),bpm:240,volume:0,click:false,loop:false}));long.dispose()
}))

test('loop cancellation releases scheduled audio and mute never schedules positive gain',()=>clockFixture(({context,advance,voices,gains,timers,intervals,closed})=>{
 const heard=[],audio=new ScaleAudio(context,n=>heard.push(n),()=>assert.fail('Stopped loop completed'))
 audio.start({notes:[60,62],bpm:240,volume:0,click:false,loop:true});advance(1)
 const count=heard.length;assert.ok(count>=3);assert.ok(gains.every(([value])=>value===0))
 audio.dispose();advance(3);assert.equal(heard.length,count);assert.equal(closed(),1)
 assert.equal(timers.size,0);assert.equal(intervals.size,0);assert.ok(voices.every(v=>v.stopTime<=context.currentTime))
}))

test('malformed audio requests do not start a clock or create voices',()=>clockFixture(({context,voices,intervals})=>{
 for(const data of [{notes:[]},{notes:Array(65).fill(60)},{notes:[NaN]},{notes:[128]},{bpm:0},{bpm:Infinity},{volume:101}]){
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
 let locale='sr'
 Module._load=function(request,parent,main){
  if(request==='./UiText')return{useI18n:()=>({locale})}
  if(request.endsWith('.module.css'))return{__esModule:true,default:new Proxy({},{get:(_,key)=>key})}
  if(request.startsWith('@/'))request=path.join(__dirname,'..',request.slice(2))
  return original.call(this,request,parent,main)
 }
 try{
  const Explorer=require('../app/components/ScaleExplorer.tsx').default,$=load(renderToStaticMarkup(React.createElement(Explorer)))
  assert.equal($('fieldset button').length,12);assert.equal($('select').first().find('option').length,23)
  assert.equal($('optgroup[label="Bluz skale"] option').length,2)
  assert.match($.text(),/Poveži pozicije/)
  assert.match($.text(),/Pet pozicija molske pentatonike/)
  assert.equal($('iframe').length,0)
  assert.match($('h2').text(),/C.*Molska pentatonika/);assert.match($.text(),/C – E♭ – F – G – B♭/)
  assert.ok($('button[aria-label*="žica"]').length>20);assert.equal($('button[aria-pressed=true]').first().text(),'C')
  locale='en'
  const english=load(renderToStaticMarkup(React.createElement(Explorer)))
  assert.equal(english('optgroup[label="Blues scales"] option').length,2)
  assert.match(english.text(),/Connect positions/)
 }finally{Module._load=original}
})

test('responsive fret rows preserve every fret and fit the available width', () => {
  const { fretboardRows, fretboardGutter, fretCellWidth } = require('../lib/scales/fretboard-layout.ts')
  for (const [first, last] of [[0, 12], [0, 24], [8, 14], [11, 14]]) {
    assert.equal(fretboardRows(first, last, 1024).length, 1)
    for (const width of [252, 320, 375, 620]) {
      const rows = fretboardRows(first, last, width)
      assert.deepEqual(rows.flatMap(row => row.frets), Array.from({ length: last - first + 1 }, (_, index) => first + index))
      assert.ok(rows.every(row => fretboardGutter + row.frets.length * fretCellWidth <= width))
      assert.ok(rows.every(row => row.frets[0] === row.start && row.frets.at(-1) === row.end))
    }
  }
})
