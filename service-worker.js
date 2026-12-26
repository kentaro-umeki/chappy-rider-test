const CACHE="chappy-rider-v2.6.7";
const FILES=["./","./index.html","./style.css","./manifest.json","./js/main.js","./js/collision.js","./assets/icons/icon-192.png","./assets/icons/icon-512.png"];

self.addEventListener("install",event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(
      keys.filter(key=>key.startsWith("chappy-rider-")&&key!==CACHE).map(key=>caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch",event=>{
  const request=event.request;
  const url=new URL(request.url);
  // Leave cross-origin requests (for example Google Fonts) to the browser.
  if(request.method!=="GET"||url.origin!==self.location.origin)return;

  event.respondWith((async()=>{
    const cached=await caches.match(request);
    if(cached)return cached;

    try{
      const response=await fetch(request);
      if(response.ok){
        try{
          const cache=await caches.open(CACHE);
          await cache.put(request,response.clone());
        }catch(cacheError){
          // A cache write failure must not turn a successful network response into an error.
        }
      }
      return response;
    }catch(error){
      if(request.mode==="navigate"){
        const fallbackUrl=new URL("./index.html",self.location.href||self.location.origin+"/").href;
        const fallback=await caches.match(fallbackUrl);
        if(fallback)return fallback;
      }
      return Response.error();
    }
  })());
});
