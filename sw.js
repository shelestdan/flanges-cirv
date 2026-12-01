// Shell and calculators are cached on install (~0.3 MB); album pages are cached as they are opened
// or all at once from «Скачать альбом».
// Every cached file is refreshed in the background, so a new deploy reaches the phone on the next visit.
const CACHE = 'flanges-cirv-15'
const CORE = ['./','index.html','app.mjs?v=10','style.css?v=10','measures.css?v=10','cirv.css?v=10','app.webmanifest','icon.png','icon-192.png',
  'catalog.mjs','dimensions.json','measures.mjs','cirv.mjs','cirv-catalog.mjs','cirv-text.mjs','cirv-node.mjs','cirv-draw.mjs']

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
    // Album pages never change in place; skip background refreshes on mobile data.
    if(cached&&request.url.includes('/pages/'))return cached
    const network=fetch(request).then(response=>{
      if(response.ok&&response.status===200)cache.put(key,response.clone())
      return response
    })
    if(cached){event.waitUntil(network.catch(()=>{}));return cached}
    return network
  })())
})
