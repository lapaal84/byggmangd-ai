// Test host only. No project data or PDF traffic is intercepted.
const release='0.5.16.1'
self.addEventListener('install', e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url)
 if(!['localhost','byggmangd-ai-test.github.io'].includes(url.hostname)||
    url.origin!==self.location.origin||req.mode!=='navigate'||!['/','/index.html'].includes(url.pathname))return
 e.respondWith((async()=>{
  for(let i=0;i<2;i++){
   if(i)url.searchParams.set('checkVersion',Date.now())
   const result=await fetch(url.href,{cache:'no-store'})
   if(!result.ok)continue
   const html=await result.clone().text()
   const found=html.match(/<small[^>]*>([0-9.]+)/)?.[1]
   if(!found||!html.includes('TESTMILJÖ'))continue
   const parts=found.split('.').map(Number)
   const change=release.split('.').map((x,j)=>(parts[j]||0)-Number(x)).find(n=>n)
   if(change===undefined||change>0)return result
  }
  return new Response('Testversionen kunde inte verifieras. Öppna testappen igen när anslutningen är stabil.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}})
 })())
})
