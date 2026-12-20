"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { Play, Square, Volume2 } from "lucide-react"
import { useI18n } from "./UiText"
import { AUDIO_TOOL_CLAIM } from "@/lib/audio-tools"
import { fretboard, pitchClass, rootLabels, rootName, scaleById, scaleNotes, scalePosition, scales, scaleSequence } from "@/lib/scales/model"
import type { ScaleAudio } from "@/lib/scales/audio"
import { connectedPositions, connectionSequence, pentatonicPosition, positionSequence, type PositionNote } from "@/lib/scales/positions"
import ScaleFretboard, { type ActiveScaleSpot, type ScaleNoteLabels } from "./ScaleFretboard"
import ScaleVideoLessons from "./ScaleVideoLessons"
import styles from "./ScaleExplorer.module.css"

export default function ScaleExplorer() {
  const { locale } = useI18n(), id = useId()
  const copy = (sr: string, en: string) => locale === "en" ? en : sr
  const [root, setRoot] = useState(0), [scaleId, setScaleId] = useState("minor-pentatonic")
  const [view, setView] = useState<"neck" | "position" | "connect">("neck"), [extent, setExtent] = useState<12 | 24>(12)
  const [boxIndex, setBoxIndex] = useState(0), [activeSpot, setActiveSpot] = useState<(ActiveScaleSpot & { box?: number }) | null>(null)
  const [labels, setLabels] = useState<ScaleNoteLabels>("notes")
  const [bpm, setBpm] = useState(80), [volume, setVolume] = useState(50)
  const [bpmInput, setBpmInput] = useState("80")
  const [direction, setDirection] = useState<"up" | "down" | "both">("both"), [click, setClick] = useState(true), [loop, setLoop] = useState(false)
  const [playing, setPlaying] = useState(false), [pending, setPending] = useState(false), [activeMidi, setActiveMidi] = useState<number | null>(null), [error, setError] = useState("")
  const engine = useRef<ScaleAudio | null>(null), raw = useRef<AudioContext | null>(null), generation = useRef(0)
  const deadline = useRef<ReturnType<typeof setTimeout> | null>(null)
  const release = useCallback(() => {
    generation.current++
    if(deadline.current!==null)clearTimeout(deadline.current)
    deadline.current=null
    const audio = engine.current, context = raw.current
    engine.current = null; raw.current = null
    audio?.dispose()
    if (!audio && context && context.state !== "closed") void context.close().catch(()=>{})
  }, [])
  const stop = useCallback(() => { release(); setPlaying(false); setPending(false); setActiveMidi(null); setActiveSpot(null) }, [release])
  useEffect(()=>release,[release])
  useEffect(()=>{
    const claim = (event: Event) => { if(event instanceof CustomEvent && event.detail !== id)stop() }
    const hidden = () => {if(document.hidden)stop()}
    window.addEventListener(AUDIO_TOOL_CLAIM,claim);window.addEventListener("pagehide",stop);document.addEventListener("visibilitychange",hidden)
    return()=>{window.removeEventListener(AUDIO_TOOL_CLAIM,claim);window.removeEventListener("pagehide",stop);document.removeEventListener("visibilitychange",hidden)}
  },[id,stop])
  const scale = scaleById(scaleId), notes = scaleNotes(root,scale), pentatonic = scale.id === "minor-pentatonic"
  const position = pentatonic ? pentatonicPosition(root,boxIndex) : scalePosition(root,scale)
  const connection = pentatonic && view === "connect" ? connectedPositions(root,boxIndex) : null
  const displayed = connection ? connection.positions : view === "position" ? position.positions : fretboard(root,scale,extent)
  const first = connection ? connection.first : view === "position" ? position.first : 0, last = connection ? connection.last : view === "position" ? position.last : extent
  const canFinger = view !== "neck" && position.fingering
  const groupNames = {basic:copy("Osnovne skale","Basic scales"),blues:copy("Bluz skale","Blues scales"),jazz:copy("Džez i simetrične skale","Jazz and symmetric scales"),extra:copy("Dodatne skale","More scales")}
  async function start(single?: PositionNote) {
    stop();setError("")
    const token = ++generation.current
    setPending(true)
    window.dispatchEvent(new CustomEvent(AUDIO_TOOL_CLAIM,{detail:id}))
    try {
      const Audio = window.AudioContext ?? (window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
      if(!Audio)throw Error("Audio unavailable")
      const context = new Audio({latencyHint:"interactive"})
      raw.current = context
      // Resume during the user's gesture, before waiting for the lazy module.
      const resumed = context.resume()
      const [{ScaleAudio}] = await Promise.race([
        Promise.all([import("@/lib/scales/audio"),resumed]),
        new Promise<never>((_,reject)=>{deadline.current=setTimeout(()=>reject(Error("Audio timed out")),10000)}),
      ])
      if(generation.current !== token)return
      if(deadline.current!==null)clearTimeout(deadline.current)
      deadline.current=null
      if(context.state !== "running" || document.hidden)throw Error("Audio interrupted")
      const steps: { midi:number; string?:number; fret?:number; finger?:number|null; box?:number }[] = single ? [single] : connection ? connectionSequence(connection) : view === "position" ? positionSequence(position.positions,direction,loop).map(note=>({...note,box:pentatonic?boxIndex+1:undefined})) : scaleSequence(root,scale,direction,loop).map(midi=>({midi}))
      const audio = new ScaleAudio(context,(midi,index)=>{
        if(generation.current!==token)return
        setActiveMidi(midi)
        const step = steps[index]
        setActiveSpot(step.string!==undefined && step.fret!==undefined ? {string:step.string,fret:step.fret,finger:step.finger??null,box:step.box} : null)
      },()=>{
        if(generation.current!==token)return
        engine.current=null;raw.current=null;setPlaying(false);setActiveMidi(null);setActiveSpot(null)
      })
      engine.current=audio
      audio.start({notes:steps.map(step=>step.midi),bpm:single===undefined?bpm:120,volume,click:single===undefined&&click,loop:single===undefined&&loop})
      context.onstatechange=()=>{if(raw.current===context && context.state!=="running")stop()}
      setPending(false);setPlaying(true)
    } catch {
      if(generation.current!==token)return
      stop();setError(copy("Zvuk nije dostupan. Pokušaj ponovo ili proveri podešavanja zvuka pregledača.","Audio is unavailable. Try again or check your browser's audio settings."))
    }
  }
  function chooseScale(value: string) {stop();setScaleId(scaleById(value).id);setBoxIndex(0);if(view==="connect")setView("position");if(labels==="fingers")setLabels("notes")}
  return <section className={styles.explorer} aria-labelledby={id+"-title"}>
    <header><p className={styles.eyebrow}>{copy("VEŽBAONICA","PRACTICE ROOM")}</p><h2 id={id+"-title"}>{rootName(root,scale).replaceAll("b","♭").replaceAll("#","♯")} · {scale.name[locale]}</h2><p>{copy("Izaberi ton i skalu. Dodirni ton na vratu da ga čuješ.","Choose a root and scale. Tap a note on the fretboard to hear it.")}</p></header>
    <fieldset className={styles.roots}><legend>{copy("Osnovni ton","Root note")}</legend>{rootLabels.map((label,index)=><button type="button" key={index} aria-label={label} title={label} aria-pressed={root===index} onClick={()=>{stop();setRoot(index)}}>{rootName(index,scale).replaceAll("b","♭").replaceAll("#","♯")}</button>)}</fieldset>
    <label className={styles.select}>{copy("Vrsta skale","Scale type")}<select aria-label={copy("Vrsta skale","Scale type")} className="ui-input" value={scaleId} onChange={event=>chooseScale(event.target.value)}>{(["basic","blues","jazz","extra"] as const).map(group=><optgroup key={group} label={groupNames[group]}>{scales.filter(scale=>scale.group===group).map(scale=><option key={scale.id} value={scale.id}>{scale.name[locale]}</option>)}</optgroup>)}</select></label>
    <div className={styles.viewControls}>
      <div role="group" aria-label={copy("Prikaz vrata","Fretboard view")}><button type="button" className="ui-button" aria-pressed={view==="neck"} onClick={()=>{stop();setView("neck");if(labels==="fingers")setLabels("notes")}}>{copy("Ceo vrat","Full neck")}</button><button type="button" className="ui-button" aria-pressed={view==="position"} onClick={()=>{stop();setView("position")}}>{copy("Jedna pozicija","One position")}</button>{pentatonic&&<button type="button" className="ui-button" aria-pressed={view==="connect"} onClick={()=>{stop();setView("connect")}}>{copy("Poveži pozicije","Connect positions")}</button>}</div>
      {pentatonic&&view!=="neck"&&<label>{copy("Pozicija","Position")}<select className="ui-input" aria-label={copy("Pozicija","Position")} value={boxIndex} onChange={event=>{stop();setBoxIndex(Number(event.target.value))}}>{[0,1,2,3,4].map(index=><option key={index} value={index}>{view==="connect"?`${index+1} → ${(index+1)%5+1}${index===4?copy(" (sledeća oktava)"," (next octave)"):""}`:copy("Pozicija ","Position ")+(index+1)}</option>)}</select></label>}
      <label>{copy("Oznake","Labels")}<select aria-label={copy("Oznake","Labels")} className="ui-input" value={labels} onChange={event=>setLabels(event.target.value as typeof labels)}><option value="notes">{copy("Tonovi","Notes")}</option><option value="degrees">{copy("Stepeni","Degrees")}</option><option value="fingers" disabled={!canFinger}>{copy("Prsti 1–4","Fingers 1–4")}</option></select></label>
      {view==="neck"&&<label>{copy("Opseg","Range")}<select aria-label={copy("Opseg","Range")} className="ui-input" value={extent} onChange={event=>{stop();setExtent(Number(event.target.value) as 12|24)}}><option value={12}>0–12</option><option value={24}>0–24</option></select></label>}
    </div>
    <ScaleFretboard first={first} last={last} notes={displayed} root={root} labels={labels}
      canFinger={canFinger} connection={connection} activeSpot={activeSpot} activeMidi={activeMidi} copy={copy}
      playNote={note => void start(note)} />
    <p className={styles.boardHint}>{copy("Tanka E žica je gore. B je oznaka za ton H.", "Thin E is at the top. B is called H in German notation.")}</p>
    <div className={styles.legend}><span><i data-root />{copy("Osnovni ton (1)","Root (1)")}</span><span><i />{copy("Ostali tonovi skale","Other scale notes")}</span></div>
    {connection&&<div className={styles.connectionHelp}>
      <h3>{copy("Povezivanje pozicija ","Connecting positions ")}{connection.boxes[0].box} → {connection.boxes[1].box}</h3>
      <p>{copy("Svetli okvir označava zajedničko mesto obe pozicije. Ljubičasti tonovi pripadaju drugoj poziciji. Zeleni osnovni tonovi zadržavaju svoju boju.","A light border marks a location shared by both positions. Purple notes belong to the second position. Green roots keep their colour.")}</p>
      <ol><li>{copy("Odsviraj prvu izabranu poziciju od debele ka tankoj žici.","Play the first selected position from the thickest to the thinnest string.")}</li><li>{copy("Na tankoj E žici pređi u susednu poziciju, pa se njome vrati do debele žice. Dugme Sviraj vezu prati upravo taj put.","On the thin E string, move to the adjacent position, then return through it to the thick string. Play connection follows this exact route.")}</li><li>{copy("Zatim sastavi kratku frazu preko obe pozicije. Zajednički ton koristi kao oslonac, a frazu završi na zelenom osnovnom tonu.","Then build a short phrase across both positions. Use a shared note as an anchor and finish the phrase on a green root.")}</li></ol>
      {boxIndex===4&&<p>{copy("Veza 5 → 1 vodi u sledeću oktavu. Po potrebi je ceo par pomeren za oktavu da ostane u prvih 24 praga.","The 5 → 1 connection continues in the next octave. When needed, the entire pair is shifted by an octave to stay within 24 frets.")}</p>}
      <p>{copy("Prstored zavisi od pozicije. U mirovanju zajednički ton prikazuje prst druge pozicije; tokom vežbe prst koji trenutno koristiš piše ispod dugmeta za sviranje.","Fingering depends on the position. At rest, a shared note shows the second position's finger; during playback the current finger appears below the play button.")}</p>
    </div>}
    <p className={styles.tones}><strong>{copy("Tonovi:","Notes:")}</strong> {notes.map(note=>note.name).join(" – ")}</p>
    <p className={styles.formula}><strong>{copy("Formula:","Formula:")}</strong> {scale.degrees.join(" · ")}</p>
    <p>{scale.tip[locale]}</p>
    {view!=="neck"&&<p className={styles.positionHelp}>{position.fingering?(pentatonic?copy("Pet prenosivih obrazaca iste molske pentatonike. 1 kažiprst, 2 srednji, 3 domali, 4 mali. U trećoj poziciji pomeri ruku pri prelasku na G i B žicu; brojevi su predlog, ne jedini prstored.","Five movable shapes of the same minor pentatonic. 1 index, 2 middle, 3 ring, 4 little finger. In pattern three, shift the hand when moving to the G and B strings; these are suggested fingerings."):copy("Predlog prstoreda: 1 kažiprst, 2 srednji, 3 domali, 4 mali. Kod prirodnog mola ruka se pomera na trećoj žici. Ovo je jedan prenosivi obrazac, ne jedini način sviranja.","Suggested fingering: 1 index, 2 middle, 3 ring, 4 little finger. Natural minor shifts the hand on string three. This is one movable pattern, not the only way to play.")):copy("Ovo je prozor sa tonovima skale. Predlog prstoreda za ovu skalu još nije dodat; oznake 1–4 zato nisu ponuđene.","This window shows the scale tones. Suggested fingering for this scale is not yet included, so labels 1–4 are unavailable.")}</p>}
    <section className={styles.practice} aria-labelledby={id+"-practice"}>
      <h3 id={id+"-practice"}><Volume2 aria-hidden="true" />{copy("Slušaj i vežbaj","Listen and practise")}</h3>
      <p>{connection?copy("Prva pozicija uzlazno, druga silazno. Jedan ton po udarcu; pratimo tačnu žicu, prag i prst.","First position ascending, second descending. One note per beat, following the exact string, fret and finger."):view==="position"?copy("Sviraju se prikazani tonovi izabrane pozicije preko svih šest žica, po jedan na udarac.","Play the displayed notes of the selected position across all six strings, one per beat."):copy("Jedna oktava, jedan ton po udarcu. Zvuk je sintetizovan; pokreće se samo na tvoj klik.","One octave, one note per beat. The sound is synthesised and starts only when you press play.")}</p>
      <div className={styles.audioSettings}>
        <label>{copy("Tempo (BPM)","Tempo (BPM)")}<input className="ui-input" type="number" inputMode="numeric" min={40} max={240} value={bpmInput} disabled={playing||pending} onChange={event=>{setBpmInput(event.currentTarget.value);const value=event.currentTarget.valueAsNumber;if(Number.isInteger(value)&&value>=40&&value<=240)setBpm(value)}} onBlur={event=>{const value=event.currentTarget.valueAsNumber,next=Number.isFinite(value)?Math.max(40,Math.min(240,Math.round(value))):bpm;setBpm(next);setBpmInput(String(next))}} onKeyDown={event=>{if(event.key==="Enter")event.currentTarget.blur()}} /></label>
        {!connection&&<label>{copy("Smer","Direction")}<select aria-label={copy("Smer","Direction")} className="ui-input" value={direction} disabled={playing||pending} onChange={event=>setDirection(event.target.value as typeof direction)}><option value="both">{copy("Gore i dole","Up and down")}</option><option value="up">{copy("Uzlazno","Ascending")}</option><option value="down">{copy("Silazno","Descending")}</option></select></label>}
        <label>{copy("Glasnoća","Volume")} {volume}%<input type="range" min={0} max={100} value={volume} disabled={playing||pending} onChange={event=>setVolume(Number(event.target.value))} /></label>
      </div>
      <div className={styles.checks}><label><input type="checkbox" checked={click} disabled={playing||pending} onChange={event=>setClick(event.target.checked)} />{copy("Metronom uz skalu (4/4)","Metronome with scale (4/4)")}</label><label><input type="checkbox" checked={loop} disabled={playing||pending} onChange={event=>setLoop(event.target.checked)} />{copy("Ponavljaj","Repeat")}</label></div>
      <div className={styles.commands}><button type="button" className="ui-button ui-button-primary" disabled={pending} onClick={()=>playing?stop():void start()}>{playing||pending?<Square aria-hidden="true" />:<Play aria-hidden="true" />}{pending?copy("Pokrećem…","Starting…"):playing?copy("Zaustavi","Stop"):connection?copy("Sviraj vezu","Play connection"):view==="position"?copy("Sviraj poziciju","Play position"):copy("Sviraj skalu","Play scale")}</button>{pending&&<button type="button" className="ui-button" onClick={stop}>{copy("Otkaži","Cancel")}</button>}<output aria-label={copy("Trenutni ton","Current note")}>{activeMidi===null?"—":notes.find(note=>note.pitch===pitchClass(activeMidi))?.name}</output></div>
      {activeSpot&&<p>{activeSpot.box?copy("Pozicija ","Position ")+activeSpot.box+" · ":""}{copy("Žica ","String ")}{activeSpot.string} · {copy("prag ","fret ")}{activeSpot.fret}{activeSpot.finger!==null?" · "+copy("prst ","finger ")+activeSpot.finger:""}</p>}
      <p role="status">{playing?copy("Zvuk je pokrenut.","Audio is playing."):copy("Zvuk je zaustavljen.","Audio is stopped.")}</p>
      {error&&<p role="alert">{error}</p>}
    </section>
    {pentatonic && <ScaleVideoLessons locale={locale} onOpen={() => {
      stop()
      window.dispatchEvent(new CustomEvent(AUDIO_TOOL_CLAIM, { detail: id }))
    }} />}
  </section>
}
