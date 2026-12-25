const V='walk-13',T='walk-tiles',FILES=['./','index.html','style.css','stops.js','route.js','app.js','data/streets.json','data/city.json','data/landmarks.json','vendor/maplibre-gl.js','vendor/maplibre-gl.css','fonts/p400.woff2','fonts/p600.woff2','fonts/p700.woff2','img/icon.png','manifest.webmanifest',...Array.from({length:15},(_,i)=>`img/${String(i+1).padStart(2,'0')}.jpg`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('walk-')&&x!=V&&x!=T).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET')return;
  if(u.host=='tiles.openfreemap.org'){const versioned=/\.pbf$/.test(u.pathname);
    e.respondWith(caches.open(T).then(async c=>{const hit=await c.match(e.request);if(hit&&versioned)return hit;try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}catch(x){if(hit)return hit;throw x}}));return}
  // open instantly from the phone, refresh in the background
  if(u.origin==location.origin)e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:true}),net=fetch(e.request).then(r=>{if(r.ok&&r.status==200)c.put(e.request,r.clone());return r});if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}))});
