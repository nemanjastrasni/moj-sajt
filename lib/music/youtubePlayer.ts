type VideoSelection=string|{videoId:string;startSeconds:number}
type PlaylistSelection={list:string;listType:"playlist";index?:number;startSeconds?:number}
export type MusicPlayback={selection:string;seconds:number;index:number;playing:boolean}
export type YouTubePlayer = {
  loadVideoById:(id:VideoSelection)=>void;cueVideoById:(id:VideoSelection)=>void;
  loadPlaylist:(options:PlaylistSelection)=>void;
  cuePlaylist:(options:PlaylistSelection)=>void;
  playVideo:()=>void;pauseVideo:()=>void;destroy:()=>void;
  getVideoData?:()=>{title?:string;video_id?:string};getPlaylist?:()=>string[];getPlaylistIndex?:()=>number;
  getCurrentTime?:()=>number;getPlayerState?:()=>number;
}
type PlayerEvent={target:YouTubePlayer;data?:number}
type YouTubeAPI={Player:new(element:HTMLElement,options:{width:string;height:string;host:string;playerVars:Record<string,string|number>;events:{onReady:(event:PlayerEvent)=>void;onStateChange:(event:PlayerEvent)=>void;onError:(event:PlayerEvent)=>void;onAutoplayBlocked:()=>void}})=>YouTubePlayer}
declare global {interface Window {YT?:YouTubeAPI;onYouTubeIframeAPIReady?:()=>void}}
const pending=new WeakMap<Window,Promise<YouTubeAPI>>()
export function loadYouTubeAPI(host:Window=window):Promise<YouTubeAPI> {
  if(host.YT?.Player)return Promise.resolve(host.YT)
  const existing=pending.get(host);if(existing)return existing
  const loading=new Promise<YouTubeAPI>((resolve,reject)=>{
    const previous=host.onYouTubeIframeAPIReady
    const script=host.document.createElement("script")
    let settled=false
    const finish=(error?:Error)=>{
      if(settled)return
      settled=true
      host.clearTimeout(timer)
      script.removeEventListener("error",failed)
      if(host.onYouTubeIframeAPIReady===ready)host.onYouTubeIframeAPIReady=previous
      if(error){script.remove();pending.delete(host);reject(error)}else if(host.YT?.Player)resolve(host.YT)
    }
    const failed=()=>finish(Error("YouTube plejer nije dostupan. Pokusaj ponovo."))
    const timer=host.setTimeout(failed,15000)
    const ready=()=>{try{previous?.()}finally{if(host.YT?.Player)finish();else failed()}}
    host.onYouTubeIframeAPIReady=ready
    script.src="https://www.youtube.com/iframe_api";script.async=true;script.dataset.musicApi="true"
    script.addEventListener("error",failed,{once:true});host.document.head.appendChild(script)
  })
  pending.set(host,loading)
  return loading
}
