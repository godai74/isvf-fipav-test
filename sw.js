// ISVF PWA: cache shell e file palestre; API FIPAV resta network-only.
const CACHE='isvf-shell-v1';
const ASSETS=['/','/index.html','/manifest.webmanifest','/icon-192.png','/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('isvf-shell-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();})());});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const url=new URL(req.url);if(url.origin!==self.location.origin)return;
 if(url.pathname.startsWith('/.netlify/functions/'))return; // non cache API: l'app conserva dati in localStorage
 if(req.mode==='navigate'||url.pathname==='/index.html'||url.pathname==='/palestre.json'){
  e.respondWith((async()=>{try{const res=await fetch(req);if(res.ok){const cache=await caches.open(CACHE);cache.put(req,res.clone());}return res;}catch{const cached=await caches.match(req);return cached||await caches.match('/index.html')||Response.error();}})());
  return;
 }
 e.respondWith(caches.match(req).then(cached=>cached||fetch(req)));
});
