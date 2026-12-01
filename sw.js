// Shell and calculators are cached on install (~0.5 MB); the 20 MB album is cached on first open.
// Every cached file is refreshed in the background, so a new deploy reaches the phone on the next visit.
const CACHE = 'flanges-cirv-7'
const CORE = ['./','index.html','app.mjs?v=7','style.css?v=7','measures.css','seals.css','cirv.css','app.webmanifest','icon.png','icon-192.png',
  'catalog.mjs','dimensions.json','reader.mjs','measures.mjs','valves.mjs','valve-data.mjs','valves-extra.mjs','seals.mjs',
  'cirv-catalog.mjs','cirv-panel.mjs','cirv-extracts.mjs','index-02a.json','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs']

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE)
  await cache.addAll(CORE.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k.startsWith('flanges-cirv-')&&k!==CACHE).map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const {request}=event
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE)
    const key=request.mode==='navigate'?'./':request
    const cached=await cache.match(key)
    // ponytail: the album never changes in place; skip the 20 MB background refresh on mobile data.
    if(cached&&request.url.endsWith('.pdf'))return cached
    const network=fetch(request).then(response=>{
      if(response.ok&&response.status===200)cache.put(key,response.clone())
      return response
    })
    if(cached){event.waitUntil(network.catch(()=>{}));return cached}
    return network
  })())
})
