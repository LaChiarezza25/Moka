const CACHE="moka-v1-2d233c7fe3f5",files=["./","Manrope-LICENSE.txt","app.css","app.js","cloud.txt","costa.svg","icon180.png","icon192.png","icon512.png","index.html","logo.svg","manifest.webmanifest","manrope.woff2"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('moka-v1-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method==='GET' && u.href.startsWith(self.registration.scope))
 e.respondWith(caches.open(CACHE).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
