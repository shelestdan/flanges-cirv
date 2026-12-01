// Shell and calculators are cached on install (~0.3 MB); album pages are cached as they are opened
// or all at once from «Скачать альбом».
// Every cached file is refreshed in the background, so a new deploy reaches the phone on the next visit.
const CACHE = 'flanges-cirv-20'
const SCANS = 'flanges-cirv-scans-v1'
const scanPath = new URL('pages/', self.registration.scope).href
const demoScans = [16,17,18,19,20,21].map(n=>'pages/'+String(n).padStart(3,'0')+'.webp')
const CORE = ['./','index.html','app.mjs?v=15','style.css?v=15','measures.css?v=15','cirv.css?v=15','cirv-drawing.css?v=15','app.webmanifest','icon.png','icon-192.png',
  'catalog.mjs','dimensions.json','measures.mjs','cirv.mjs','cirv-catalog.mjs','cirv-text.mjs','cirv-node.mjs','cirv-draw.mjs','hand-library.mjs','hand-render.mjs','hand-view.mjs','hand-early.mjs','hand-mid.mjs','hand-runs.mjs','hand-combo.mjs','hand-250.mjs','hand-300.mjs','meter-lengths.mjs','sheet16.mjs','sheet18.mjs','sheet20-composition.mjs','sheet20-dimensions.mjs']

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE)
  await cache.addAll(CORE.map(url=>new Request(url,{cache:'reload'})))
  const scans=await caches.open(SCANS)
  await scans.addAll(demoScans.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys()
  // Older versions kept downloaded album pages and UI assets in the same cache.
  const scans=await caches.open(SCANS)
  for(const key of keys.filter(k=>k.startsWith('flanges-cirv-')&&k!==CACHE&&k!==SCANS)){
    const old=await caches.open(key)
    for(const request of await old.keys()){
      if(!request.url.startsWith(scanPath)||await scans.match(request))continue
      const response=await old.match(request)
      if(response)await scans.put(request,response)
    }
    await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const {request}=event
  if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return
  event.respondWith((async()=>{
    const isScan=request.url.startsWith(scanPath)
    const cache=await caches.open(isScan?SCANS:CACHE)
    const key=request.mode==='navigate'?'./':request
    const cached=await cache.match(key)
    // Album pages never change in place; skip background refreshes on mobile data.
    if(cached&&isScan)return cached
    const network=fetch(request).then(async response=>{
      if(response.ok&&response.status===200)await cache.put(key,response.clone()).catch(()=>{})
      return response
    })
    if(cached){event.waitUntil(network.catch(()=>{}));return cached}
    return network
  })())
})
