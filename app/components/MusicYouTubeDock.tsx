"use client"

import { useEngagement } from "./Engagement"
import Link from "next/link"
import { useEffect,useRef,useState,type RefObject } from "react"
import { Pause,Play,RefreshCw,Shuffle,SkipBack,SkipForward } from "lucide-react"
import type { MusicPlayback,YouTubePlayer } from "@/lib/music/youtubePlayer"
import { canonicalYoutube } from "@/lib/music/model"
import { useMusic } from "./MusicContext"
import { useI18n } from "./UiText"
import styles from "./Music.module.css"

export default function YouTubeDock({playback}:{playback:RefObject<MusicPlayback|null>}){
  const music=useMusic(),queue=music.queue!,{t}=useI18n(),mount=useRef<HTMLDivElement>(null),player=useRef<YouTubePlayer|null>(null)
  const current=queue.list.items.find(item=>item.id===queue.currentId)!,index=queue.list.items.indexOf(current)
  const source=current.source!,selection=queue.list.id+current.id+source.kind+source.id+queue.nonce
  const [ready,setReady]=useState(0),[retry,setRetry]=useState(0),[phase,setPhase]=useState("loading"),[notice,setNotice]=useState(""),[title,setTitle]=useState("")
  const recordUsage=useEngagement()?.record
  useEffect(()=>{if(phase==="playing")recordUsage?.({kind:"music_play",playlistId:queue.list.id})},[phase,queue.list.id,recordUsage])
  const state=useRef({music,current,index,selection})
  useEffect(()=>{state.current={music,current,index,selection}},[music,current,index,selection])
  useEffect(()=>{
    const element=mount.current;if(!element)return
    const host=element.ownerDocument.defaultView||window
    let disposed=false,initialized=false
    const deadline=window.setTimeout(()=>{if(!disposed){setPhase("error");setNotice("YouTube plejer nije dostupan. Pokusaj ponovo.")}},20000)
    const target=element.ownerDocument.createElement("div");element.appendChild(target)
    import("@/lib/music/youtubePlayer").then(module=>module.loadYouTubeAPI(host)).then(api=>{
      if(disposed)return
      const created=new api.Player(target,{width:"100%",height:"200",host:"https://www.youtube-nocookie.com",playerVars:{origin:location.origin,playsinline:1,controls:1,autoplay:0},events:{
        onReady:event=>{
          if(disposed)return
          window.clearTimeout(deadline)
          player.current=event.target
          initialized=true
          const iframe=element.querySelector("iframe")
          iframe?.setAttribute("title","YouTube");iframe?.setAttribute("allow","autoplay; encrypted-media; picture-in-picture; fullscreen");iframe?.setAttribute("referrerpolicy","strict-origin-when-cross-origin")
          setReady(value=>value+1)
        },
        onStateChange:event=>{
          if(disposed)return
          if(event.data===1){setPhase("playing");setNotice("");setTitle(event.target.getVideoData?.().title?.slice(0,200)||"")}
          if(event.data===2||event.data===5)setPhase("paused")
          if(event.data===3)setPhase("loading")
          if(event.data===0){
            setPhase("ended")
            const {current,music,index}=state.current
            if(current.source?.kind==="video"&&event.target.getVideoData?.().video_id===current.source.id&&(music.shuffle||index<music.queue!.list.items.length-1))music.next()
          }
        },
        onError:()=>{if(!disposed){setPhase("error");setNotice("Snimak nije dostupan u plejeru. Izaberi drugi ili ga otvori na YouTube-u.")}},
        onAutoplayBlocked:()=>{if(!disposed){setPhase("paused");setNotice("Pregledac je blokirao reprodukciju. Pokreni video u YouTube plejeru.")}},
      }})
      // Keep the handle even before onReady, so a late SDK callback cannot leak an iframe.
      player.current=created
    }).catch(()=>{if(!disposed){setPhase("error");setNotice("YouTube plejer nije dostupan. Pokusaj ponovo.")}})
    return()=>{
      disposed=true;window.clearTimeout(deadline)
      const instance=player.current,status=instance?.getPlayerState?.()
      if(initialized&&instance&&status!==undefined&&status!==-1)playback.current={selection:state.current.selection,seconds:instance.getCurrentTime?.()||0,index:instance.getPlaylistIndex?.()||0,playing:status===1||status===3}
      instance?.destroy?.();player.current=null;element.replaceChildren()
    }
  },[retry,playback])
  useEffect(()=>{
    const instance=player.current;if(!ready||!instance)return
    setTitle("");setNotice("");setPhase("loading")
    const owner=mount.current!.ownerDocument
    const saved=playback.current?.selection===selection?playback.current:null
    playback.current=null
    const hidden=owner.hidden||Boolean(owner.querySelector("dialog[open]"))||Boolean(saved&&!saved.playing)
    if(source.kind==="video"){
      const video=saved?{videoId:source.id,startSeconds:saved.seconds}:source.id
      if(hidden)instance.cueVideoById(video);else instance.loadVideoById(video)
    }else{
      const list={list:source.id,listType:"playlist" as const,...(saved?{index:saved.index,startSeconds:saved.seconds}:{})}
      if(hidden)instance.cuePlaylist(list);else instance.loadPlaylist(list)
    }
  },[selection,ready,source.id,source.kind,playback])
  useEffect(()=>{
    const owner=mount.current!.ownerDocument
    const pause=()=>{if(owner.hidden||owner.querySelector("dialog[open]")){player.current?.pauseVideo?.();setPhase(value=>value==="playing"?"paused":value)}}
    owner.addEventListener("visibilitychange",pause)
    const observer=new MutationObserver(pause);observer.observe(owner.body,{subtree:true,attributes:true,attributeFilter:["open"],childList:true})
    const visibility=new IntersectionObserver(entries=>{if(entries[0]&&!entries[0].isIntersecting)player.current?.pauseVideo?.()})
    if(mount.current)visibility.observe(mount.current)
    return()=>{owner.removeEventListener("visibilitychange",pause);observer.disconnect();visibility.disconnect()}
  },[])
  return <>
    <div ref={mount} className={styles.video} data-music-video />
    <p className={styles.nowPlaying} title={title||current.title} translate="no">{title||current.title}</p>
    <div className={styles.transport}>
      <button type="button" className={styles.icon} disabled={index===0} title={t("Prethodna stavka")} aria-label={t("Prethodna stavka")} onClick={music.previous}><SkipBack /></button>
      <button type="button" className={styles.icon} disabled={!ready} title={t(phase==="playing"?"Pauziraj muziku":"Pokreni muziku")} aria-label={t(phase==="playing"?"Pauziraj muziku":"Pokreni muziku")} onClick={()=>phase==="playing"?player.current?.pauseVideo():player.current?.playVideo()}>{phase==="playing"?<Pause />:<Play />}</button>
      <button type="button" className={styles.icon} disabled={queue.list.items.length<2||!music.shuffle&&index===queue.list.items.length-1} title={t("Sledeca stavka")} aria-label={t("Sledeca stavka")} onClick={music.next}><SkipForward /></button>
      <button type="button" className={styles.icon} aria-pressed={music.shuffle} title={t("Nasumicni redosled")} aria-label={t("Nasumicni redosled")} onClick={music.toggleShuffle}><Shuffle /></button>
      <span className={styles.muted}>{index+1}/{queue.list.items.length}</span>
    </div>
    {notice&&<p role="status" className={styles.notice}>{t(notice)}</p>}
    {phase==="error"&&<button type="button" className="ui-button" onClick={()=>{setReady(0);setRetry(value=>value+1)}}><RefreshCw aria-hidden="true" />{t("Pokusaj ponovo")}</button>}
    <div className={styles.dockLinks}><a href={canonicalYoutube(source)} target="_blank" rel="noopener">YouTube</a><Link href={"/listening-playlist/"+encodeURIComponent(queue.list.id)}>{t("Otvori listu")}</Link><button type="button" onClick={music.openChooser}>{t("Promeni listu")}</button></div>
  </>
}
