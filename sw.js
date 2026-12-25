const C='roster-v2',A=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 const isFont=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
 if(e.request.method!=='GET'||(u.origin!==location.origin&&!isFont))return;
 e.respondWith(fetch(e.request).then(r=>{
  if(r&&(r.ok||(isFont&&r.type==='opaque'))){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp)).catch(()=>{})}
  return r
 }).catch(()=>caches.match(e.request).then(m=>m||(u.origin===location.origin?caches.match('index.html'):Response.error()))));
});
