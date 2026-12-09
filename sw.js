// P³ Service Worker: immer zuerst die neueste Version aus dem Netz, offline aus dem Cache.
const C='p3-cache'; // v2 Erinnerungen
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method==='POST'&&new URL(r.url).searchParams.has('share')){e.respondWith((async()=>{
    try{const f=await r.formData(),c=await caches.open('p3-share');
      await c.put('share-data',new Response(JSON.stringify({title:f.get('title')||'',text:f.get('text')||'',url:f.get('url')||''})));
      const img=f.get('image');if(img&&img.size)await c.put('share-image',new Response(img));else await c.delete('share-image');
    }catch(err){}
    return Response.redirect('./?share=1',303)})());return}
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;/* GitHub-Abgleich u. a. nie zwischenspeichern */
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{
    if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{})}
    return res;
  }).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):undefined))));
});
/* Erinnerungen: Klick auf die Benachrichtigung öffnet P³ bei der Aufgabe */
self.addEventListener('notificationclick',e=>{e.notification.close();const id=e.notification.data?.id||'';
  e.waitUntil((async()=>{const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const c of cs){if(new URL(c.url).origin===location.origin){await c.focus();c.postMessage({open:id});return}}
    await self.clients.openWindow('./?open='+encodeURIComponent(id))})())});
