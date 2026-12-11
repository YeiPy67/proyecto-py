/* Seed: guarda la app para abrir sin internet; los datos se piden frescos y, si no hay red, se usan los guardados. */
const V="seed-v79",SHELL=["informe.js","adelanto.js","fechas.js","premium.js","nav.js","invitado.js","colores.js","icon-maskable-512.png","fondo-claro.svg","avisos.js","cartera.js","noticias.js","medicion.js","anuncios.js","analisis.js","legal.html","empresa.js","tour.js","simular.js","estres.js","escenarios.js","ia.js","fondo-oscuro.svg","lecciones.js","bienvenida.js","./","index.html","app.js","i18n.js","i18n2.js","i18n3.js","i18n4.js","icon-512.png","social.js","mensajes.js","textos-cortos.js","importar.js","cuenta.js","vivo.js","glosario.js","video.js","config.js","manifest.webmanifest","icon.svg","icon-192.png","gente.js","emojis.js","i18n5.js","mercado.js","dev.js","i18n-qa.js","ventanas.js","grupos.js","noticias-vivo.js","ideas.js","semanal.js","fuentes/BricolageGrotesque-latin.woff2","fuentes/InstrumentSerif-Italic-latin.woff2","seed-semilla.svg","apple-touch-icon.png","favicon.ico","anotar.js","seed.css","comunidades.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});

/* Notificaciones push: las manda el bot (pipeline/avisos.py) */
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){d={title:"Seed",body:e.data?e.data.text():""}}
  e.waitUntil(self.registration.showNotification(d.title||"Seed",{body:d.body||"",icon:"icon-192.png",badge:"icon-192.png",tag:d.tag||"py",renotify:!!d.tag,data:{url:d.url||"./"}}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=new URL(e.notification.data&&e.notification.data.url||"./",self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{for(const c of cs){if("focus" in c){c.navigate(u);return c.focus()}}return clients.openWindow(u)}))});
