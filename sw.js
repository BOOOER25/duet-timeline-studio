// Cache only this editor’s static files. HTML always follows the network.
const prefix='duet-timeline-static-', version=prefix+'1';
const scope=self.registration.scope;
const asset=url=>url.startsWith(scope+'fast/')||url.startsWith(scope+'assets/');
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 const keys=await caches.keys();
 await Promise.all(keys.filter(name=>name.startsWith(prefix)&&name!==version).map(name=>caches.delete(name)));
})()));
async function getAsset(request){
 const cache=await caches.open(version).catch(()=>null);
 if(cache&&request.cache!=='reload'){
  const hit=await cache.match(request).catch(()=>null);
  if(hit)return hit;
 }
 const response=await fetch(request);
 if(cache&&response.status===200&&!response.redirected&&!response.headers.get('content-type')?.includes('text/html')){
  await cache.put(request,response.clone()).catch(()=>{});
 }
 return response;
}
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method==='GET'&&asset(req.url)&&!req.headers.has('range'))event.respondWith(getAsset(req));
});
// On the first visit some assets can finish before activation. Only reuse local responses.
self.addEventListener('message',event=>{
 if(!Array.isArray(event.data))return;
 event.waitUntil((async()=>{
  const cache=await caches.open(version);
  for(const url of event.data){
   if(typeof url!=='string'||!asset(url)||await cache.match(url))continue;
   try{
    const res=await fetch(url,{cache:'only-if-cached',mode:'same-origin'});
    if(res.status===200&&!res.redirected&&!res.headers.get('content-type')?.includes('text/html'))await cache.put(url,res);
   }catch{}
  }
 })().catch(()=>{}));
});
