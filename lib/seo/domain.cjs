/* Shared build/runtime domain policy. */
const PRIMARY_SITE_URL='https://www.gitarakordi.com'
const aliasHosts=['gitarakordi.com','moj-sajt-rho.vercel.app','gitarakordi.onrender.com']
function preferredOrigin(origin){return aliasHosts.some(host=>origin==='https://'+host)?PRIMARY_SITE_URL:origin}
/** @returns {{source:string;has:{type:'host',value:string}[];destination:string;permanent:true}[]} */
function domainRedirects(env){
 if(env.VERCEL_ENV==='preview'||env.NODE_ENV!=='production')return[]
 let configured;try{const input=env.SITE_URL||env.VERCEL_PROJECT_PRODUCTION_URL||PRIMARY_SITE_URL,url=new URL(input.includes('://')?input:'https://'+input);if(url.protocol!=='https:'||url.username||url.password||url.port||url.pathname!=='/'||url.search||url.hash)return[];configured=url.origin}catch{return[]}
 if(preferredOrigin(configured)!==PRIMARY_SITE_URL)return[]
 return aliasHosts.map(host=>({source:'/:path*',has:[{type:'host',value:host.replaceAll('.','\\.')}],destination:PRIMARY_SITE_URL+'/:path*',permanent:true}))
}
module.exports={PRIMARY_SITE_URL,preferredOrigin,domainRedirects}
