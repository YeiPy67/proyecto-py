"use strict";
/* Seed — Modo desarrollador (solo para el dueño) y adjuntos nuevos del chat.
   - Aparece en Ajustes › Desarrollador cuando la sesión es la del dueño: se compara la huella SHA-256 del correo
     (en minúsculas) con HUELLA. El correo no se guarda en ningún archivo.
   - También se abre tocando 7 veces la versión de la app al pie de Ajustes (como en Android), para probar sin sesión.
   - Dentro: Premium sí/no (en vivo), IA de noticias con ejemplos (data/ia-ejemplo.json), anuncios de muestra a tamaño
     real (+ anclado inferior), Comunidad en modo de ejemplo, borrar caché, versión y fecha de los datos.
   - Sin modo desarrollador nadie puede activarse Premium gratis: el valor guardado se ignora.
   Lo del modo desarrollador se guarda SOLO en este teléfono (localStorage "seeddev.*", no se sincroniza ni se exporta).
   Adjuntos del chat (window.PyAtt): "date" (una fecha), "ins" (análisis Premium) e "iap" (cómo afecta a tu cartera).
   Los de Premium no llevan montos en dinero, solo porcentajes, y quien recibe los ve completos solo si es Premium. */
const PyDev=(()=>{
  const HUELLA="ad3804dd6c960904856f30446a1b69213e4ff79e0816ba00b9d6563bcb3ebcfc";
  /* Premium regalado: huellas SHA-256 de correos (en minúsculas) de amigos a quienes el dueño les da Premium para probar.
     Entran con su cuenta (Google o correo) y se les enciende Premium; no ven el modo desarrollador. Ningún correo se guarda aquí. */
  const REGALO=["33a8d7e0121f3b0ad43b27eab8d462d596db0467e320834609e7bdbf79e15037","676084415777de6b8480aab4c5d7b76f549353a319c49f54e0c7077c1ab167dc"];
  const K="seeddev.";
  const g=k=>{try{return localStorage.getItem(K+k)==="1"}catch(e){return false}};
  const s1=(k,v)=>{try{v?localStorage.setItem(K+k,"1"):localStorage.removeItem(K+k)}catch(e){}};
  /* Para el dueño todo viene encendido: si lo apaga se guarda "0" (y así no se vuelve a encender solo) */
  const s01=(k,v)=>{try{localStorage.setItem(K+k,v?"1":"0")}catch(e){}};
  function porDefecto(){try{["iaej","sem"].forEach(k=>{if(localStorage.getItem(K+k)==null)localStorage.setItem(K+k,"1")})}catch(e){}
    if(store.get("premium",null)==null)store.set("premium",true)}
  let owner=g("owner"),regalo=g("regalo"),lastEmail,taps=0,tapT=0,ver=null;
  const on=()=>owner||g("tap");
  if(owner){porDefecto();if(!IS_SHOT)premium=!!store.get("premium",false)}
  const sync=()=>s1("on",on());
  sync();
  /* Premium solo con modo desarrollador (en ?shot=1 manda la URL) */
  if(!IS_SHOT&&!owner)premium=regalo;
  const listo=()=>typeof D!=="undefined"&&D&&D.precios;
  function aplicar(){if(!IS_SHOT)premium=owner?!!store.get("premium",false):regalo;if(!listo())return;header();
    if(VIEW==="settings")rSettings();else renderQuieto()}

  /* ---------- ¿Es la sesión del dueño? ---------- */
  async function sha(x){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(x));return[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,"0")).join("")}
  function ponerDueno(v){const was=on();owner=v;if(v){porDefecto();window.PyIA?.recargar?.()}s1("owner",v);sync();if(was!==on()||(v&&!IS_SHOT&&premium!==!!store.get("premium",false)))aplicar();else if(VIEW==="settings")draw()}
  async function revisar(){const c=window.PyCuenta?.cliente?.()||{},em=c.user?.email?String(c.user.email).trim().toLowerCase():"";
    if(em===lastEmail)return;
    if(!em){if((revisar.v=(revisar.v||0)+1)<2&&lastEmail)return;if(c.sb||!window.PyCuenta?.ready?.()){lastEmail=em;if(regalo){regalo=false;s1("regalo",false);aplicar()}if(owner)ponerDueno(false)}return}
    revisar.v=0;lastEmail=em;let ok=false,h="";try{h=crypto?.subtle?await sha(em):"";ok=h===HUELLA}catch(e){}
    const rg=!!h&&REGALO.includes(h);if(rg!==regalo){regalo=rg;s1("regalo",rg);if(!ok)aplicar()}ponerDueno(ok)}
  setTimeout(revisar,0);setInterval(revisar,2000);

  /* ---------- Versión (7 toques) ---------- */
  const verTxt=()=>ver?ver.replace(/^seed-/i,""):"…";
  fetch("sw.js",{cache:"no-cache"}).then(r=>r.ok?r.text():"").then(x=>{ver=(x.match(/const V="([^"]+)"/)||[])[1]||"?";if(VIEW==="settings")draw()}).catch(()=>{ver="?"});
  function toque(){const now=Date.now();if(now-tapT>2500)taps=0;tapT=now;taps++;
    if(on()){if(taps>=2)toast(t("dv.already"));return}
    if(taps>=7){taps=0;s1("tap",true);sync();aplicar();toast(t("dv.unlocked"));setTimeout(()=>$("devGroup")?.scrollIntoView({behavior:"smooth",block:"start"}),250)}
    else if(taps>=3)toast(t("dv.left",{n:7-taps}))}

  /* ---------- Fechas de los datos ---------- */
  const fh=v=>{if(!v)return"—";const d=new Date(/^\d{4}-\d\d-\d\d$/.test(v)?v+"T12:00:00Z":typeof v==="number"&&v<1e12?v*1000:v);
    return isNaN(d)?String(v):d.toLocaleString(loc(),{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})};
  let iaInfo=null;
  function leerIA(){const f=g("iaej")?"ia-ejemplo.json":"ia.json";return fetch("data/"+f,{cache:"no-cache"}).then(r=>r.ok?r.json():null).catch(()=>null)
    .then(d=>{iaInfo={f,n:d?.n?Object.keys(d.n).length:0,g:d?.generado||null,u:d?.n?Object.keys(d.n):[]};return iaInfo})}

  /* ---------- Ajustes › Desarrollador ---------- */
  const IC={dev:'<path d="M8 8 4 12l4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',star:'<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
    ia:'<path d="M12 3.5l2.2 5.3 5.3 2.2-5.3 2.2L12 18.5l-2.2-5.3L4.5 11l5.3-2.2z"/>',ad:'<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M7 15l2.5-6 2.5 6M7.8 13h3.4M14.5 9v6h1.2a2.6 2.6 0 0 0 0-5.2h-1.2"/>',
    anc:'<rect x="5.5" y="3.5" width="13" height="17" rx="2"/><path d="M5.5 16.5h13"/>',soc:'<circle cx="9" cy="9" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M15 6.5a3 3 0 0 1 0 5.5M17 14.5a5 5 0 0 1 3.5 4.5"/>',
    cache:'<path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',out:'<path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M10 16l-4-4 4-4M6 12h10"/>'};
  const ico=k=>{const s=el("span",{class:"set-ic","aria-hidden":"true"});s.innerHTML='<svg viewBox="0 0 24 24" class="ico">'+IC[k]+"</svg>";return s};
  const txt=(b,sm)=>{const s=el("span",{class:"set-tx"});s.append(el("b",{},b));if(sm){const x=el("small",{});if(sm instanceof Node)x.append(sm);else x.textContent=sm;s.append(x)}return s};
  function sw(id,ic,b,sm,val,fn){const l=el("label",{class:"set-row",for:id}),c=el("input",{type:"checkbox",class:"set-sw",id});c.checked=!!val;c.onchange=()=>fn(c.checked);l.append(ico(ic),txt(b,sm),c);return l}
  function btn(ic,b,sm,lab,fn,cls){const r=el("div",{class:"set-row"}),x=el("button",{class:"btn sm"+(cls?" "+cls:""),type:"button"},lab);x.onclick=e=>fn(e,x);r.append(ico(ic),txt(b,sm),x);return r}
  function draw(){const vb=$("setVer");if(vb){vb.textContent="Seed · "+t("dv.ver")+" "+verTxt()+(listo()&&D.generado?" · "+t("dv.data")+" "+fh(D.generado):"");vb.onclick=toque}
    const G=$("devGroup"),C=$("devCard");if(!G||!C)return;G.hidden=!on();const H=$("devH");if(H)H.textContent=t("dv.g");if(!on()){C.innerHTML="";return}C.innerHTML="";
    const st=el("div",{class:"set-row dev-who"});st.append(ico("dev"),txt(t(owner?"dv.whoOwner":"dv.whoTap"),t("dv.whoS")));C.append(st);
    if(owner)C.append(sw("devPrem","star",t("dv.prem"),t(premium?"dv.premOn":"dv.premOff"),premium,v=>{store.set("premium",v);aplicar();toast(v?"★ "+t("pr.active"):t("dv.premGone"))}));
    const iaS=el("span",{});iaS.textContent=t("dv.iaS");
    C.append(sw("devIA","ia",t("dv.ia"),iaS,g("iaej"),v=>{s01("iaej",v);window.PyIA?.recargar?.();leerIA().then(()=>draw());toast(t(v?"dv.iaOn":"dv.iaOff"))}));
    if(g("iaej")){const r=btn("ia",t("dv.iaOpen"),iaInfo?t("dv.iaN",{n:iaInfo.n,f:iaInfo.f}):"…",t("dv.iaOpenB"),()=>abrirEjemplo());r.classList.add("dev-sub");C.append(r);if(!iaInfo)leerIA().then(()=>VIEW==="settings"&&draw())}
    /* Tu semana: siempre visible + abrir ya, y avisos de prueba */
    C.append(sw("devSem","star",t("dv.sem"),t("dv.semS"),g("sem"),v=>{s01("sem",v);toast(t("t.saved"))}));
    {const r=btn("info",t("dv.semGo"),t("dv.semGoS"),t("dv.semGoB"),()=>{location.hash="#semana"});r.classList.add("dev-sub");C.append(r)}
    C.append(btn("ia",t("dv.push"),t("dv.pushS"),t("dv.pushB"),()=>window.PySemana?.probar()));
    C.append(sw("devAds","ad",t("dv.ads"),t("dv.adsS"),g("ads"),v=>{s1("ads",v);if(!v)s1("anchor",false);fillAds();draw();toast(t(v?"dv.adsOn":"t.saved"))}));
    if(g("ads")){const r=sw("devAnchor","anc",t("dv.anchor"),t("dv.anchorS"),g("anchor"),v=>{s1("anchor",v);fillAds()});r.classList.add("dev-sub");C.append(r)}
    const demo=/[?&]social=demo/.test(location.search);
    C.append(btn("soc",t("dv.soc"),t(demo?"dv.socOn":"dv.socS"),t(demo?"dv.socOff":"dv.socGo"),()=>{const q=new URLSearchParams(location.search);if(demo)q.delete("social");else q.set("social","demo");const qs=q.toString();location.href=location.pathname+(qs?"?"+qs:"")+(demo?"#settings":"#social")}));
    C.append(btn("cache",t("dv.cache"),t("dv.cacheS"),t("dv.cacheB"),(e,x)=>confirmBtn(x,borrarCache),"danger"));
    {const i=el("div",{class:"set-row col dev-info"}),ul=el("ul",{class:"dev-dl"});
      const fila=(k,v)=>{const li=el("li");li.append(el("span",{},k),el("b",{class:"num"},v));ul.append(li)};
      fila(t("dv.app"),verTxt());fila(t("dv.dMkt"),fh(listo()?D.generado:null));fila(t("dv.dNews"),fh(typeof NEWS!=="undefined"?NEWS?.generado:null));
      fila(t("dv.dAn"),fh(typeof AN!=="undefined"?AN?.fecha_iso:null));fila(t("dv.dIA"),iaInfo?(iaInfo.n+" · "+fh(iaInfo.g)+" ("+iaInfo.f+")"):"…");
      fila(t("dv.dTotal"),listo()?String(PyMkt.total()):"—");
      const sx=el("span",{class:"set-tx"});sx.append(el("b",{},t("dv.info")),ul);i.append(ico("info"),sx);C.append(i);if(!iaInfo)leerIA().then(()=>VIEW==="settings"&&draw())}
    if(!owner&&g("tap"))C.append(btn("out",t("dv.close"),t("dv.closeS"),t("dv.closeB"),()=>{s1("tap",false);s1("iaej",false);s1("sem",false);s1("ads",false);s1("anchor",false);sync();window.PyIA?.recargar?.();aplicar();toast(t("t.saved"))}))}
  async function borrarCache(){try{if(window.caches)for(const k of await caches.keys())await caches.delete(k)}catch(e){}
    try{for(const r of await navigator.serviceWorker?.getRegistrations?.()||[])await r.unregister()}catch(e){}
    toast(t("dv.cacheDone"));setTimeout(()=>location.reload(),700)}
  /* Abre la primera noticia que tiene análisis de ejemplo (todas son noticias reales de data/noticias.json) */
  async function abrirEjemplo(){const inf=await leerIA();await window.PyIA?.cargar?.();
    const all=typeof NEWS!=="undefined"&&NEWS?.temas?Object.entries(NEWS.temas).flatMap(([k,l])=>l.map(z=>({...z,k}))):[];
    const n=all.find(z=>inf.u.includes(z.u)&&window.PyIA?.de?.(z)?.e?.length)||all.find(z=>inf.u.includes(z.u));
    if(n&&typeof newsSheet==="function")newsSheet(n);else toast(t("dv.iaNone"))}

  /* ---------- Fechas: enviar a un amigo ---------- */
  const evMs=e=>{if(!e?.h)return null;const [h,m]=e.h.split(":").map(Number);return T(e.f)+(h+nyOff(e.f))*36e5+(m||0)*6e4};
  const zona=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||"";
  /* " · 13:00 tu hora" en la ventana de la fecha, si no vives en Nueva York */
  function horaLocal(e){const ms=evMs(e);if(ms==null||zona()==="America/New_York")return"";
    return" · "+new Date(ms).toLocaleTimeString(loc(),{hour:"numeric",minute:"2-digit"})+" "+t("dv.yourTime")}
  function cuando(a){const ms=a.h?evMs(a):null;
    if(ms!=null)return new Date(ms).toLocaleString(loc(),{weekday:"long",day:"numeric",month:"long",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
    return fD(a.f,{weekday:"long",day:"numeric",month:"long"})+" · "+t("dv.allDay")}
  function sendDate(e){const ms=evMs(e),nm0=e.t[LANG]||e.t.en;
    window.PyMsg?.share({t:"date",f:e.f,h:e.h||null,k:String(e.t.en||nm0).slice(0,120),n:String(nm0).slice(0,160),tp:e.tipo||"mk",sym:e.sym||null,ts:ms?new Date(ms).toISOString():null},
      {title:nm0,text:nm0+" · "+cuando({f:e.f,h:e.h})})}
  const evDe=a=>(typeof EV!=="undefined"&&Array.isArray(EV)?EV:[]).find(e=>e.f===a.f&&(e.t.en===a.k||e.t[LANG]===a.n))||null;
  function abrirFecha(a){const e=evDe(a)||{f:a.f,h:a.h||null,tipo:a.tp||"mk",sym:a.sym||undefined,t:{[LANG]:a.n||"",en:a.k||a.n||""},d:{[LANG]:"",en:""}};
    const n=Math.floor((new Date(e.f+"T12:00")-new Date(new Date().toDateString()))/864e5);eventSheet(e,n)}

  /* ---------- Análisis Premium: enviar a un amigo (solo %) ---------- */
  const r1=v=>v==null||!isFinite(v)?null:Math.round(v*10)/10;
  function limpio(v){const o={};Object.entries(v||{}).forEach(([k,x])=>{if(["s","x","e","d","n"].includes(k)&&(typeof x==="string"||typeof x==="number"))o[k]=String(x).slice(0,120)});return o}
  function sendInsight(i,a){if(!premium){location.hash="#premium";return}
    window.PyMsg?.share({t:"ins",s:i.s,k:i.k,v:limpio(i.v),ic:i.ic||"",cls:i.cls||"",mv:i.mv==null||!isFinite(i.mv)?null:Math.round(i.mv*1e4)/1e4,wk:i.wk?1:0,p:{d:r1(a?.day),w:r1(a?.w),m:r1(a?.m),y:r1(a?.y)}})}
  function sendPort(n,o){if(!premium){location.hash="#premium";return}
    const h=typeof nT==="function"?nT(n):n.t;
    window.PyMsg?.share({t:"iap",u:n.u||"",h:String(h||"").slice(0,200),f:n.f||"",k:n.k||"",tw:r1(o.tw)||0,c:o.c,l:o.l,e:(o.e||[]).slice(0,4)})}

  /* ---------- Cómo se ven en la burbuja del chat ---------- */
  const E=(tag,at,...k)=>{const x=el(tag,at||{});k.forEach(y=>{if(y!=null&&y!=="")x.append(y)});return x};
  const PH="███████ ██ ████ ███ ██████ ████";
  /* Vista borrosa con candado para quien no es Premium (no se pone el contenido real, solo relleno) */
  function candado(c,kick){c.classList.add("m-lockd");const bl=E("span",{class:"m-blur","aria-hidden":"true"},E("b",{},PH),E("span",{class:"note"},"▲ ██ % · ▼ ██ % · ██ %"));
    const ov=E("span",{class:"m-lock"},E("b",{class:"lk"},t("dv.lockT")),E("span",{class:"btn pri sm"},t("ia.lockB")));
    c.append(E("span",{class:"m-att-k"},kick),bl,ov);c.setAttribute("aria-label",t("dv.lockT")+" · "+t("ia.lockB"));c.onclick=()=>{location.hash="#premium"};return c}
  function attDate(a,c){c.classList.add("date");const e=evDe(a),nm0=e?(e.t[LANG]||e.t.en):(a.n||a.k||"");
    c.append(E("span",{class:"m-att-k"},"📅 "+t("dv.kDate")),E("b",{class:"m-att-h"},nm0),E("span",{class:"note"},cuando(a)),E("span",{class:"m-att-go"},t("dv.dateGo")+" ›"));
    c.onclick=()=>abrirFecha(a);return c}
  attDate.line=a=>{const e=evDe(a);return"📅 "+(e?(e.t[LANG]||e.t.en):(a.n||t("dv.kDate")))};
  function attIns(a,c){if(a.sem&&window.PySemana){if(!premium)return candado(c,"✦ "+t("sem.title"));return PySemana.att(a,c)}c.classList.add("ins");const kick="✦ "+t("dv.kIns")+(a.s?" · "+lab(a.s):"");
    if(!premium)return candado(c,kick);
    const ch=E("span",{class:"m-chips"});[["d","in.d"],["w","an.f.w"],["m","an.f.m"],["y","an.f.y"]].forEach(([k,key])=>{const v=a.p?.[k];if(v==null)return;ch.append(E("span",{class:"an-chip "+(v>=0?"up":"dn")},t(key,{x:pctf(v)})))});
    c.append(E("span",{class:"m-att-k"},kick),E("b",{class:"m-att-h"},t(a.k,a.v||{})),ch,E("span",{class:"m-att-go"},t("dv.insGo")+" ›"));
    c.onclick=()=>{if(a.s&&D.precios[a.s]&&typeof insightSheet==="function")insightSheet({s:a.s,k:a.k,v:a.v||{},mv:a.mv,wk:a.wk,ic:a.ic,cls:a.cls});else if(a.s)location.hash="#market?"+encodeURIComponent(a.s)};return c}
  attIns.line=a=>"✦ "+t(a?.sem?"sem.title":"dv.kIns");
  function attIap(a,c){c.classList.add("iap");const kick="✦ "+t("dv.kIap");
    if(!premium)return candado(c,kick);
    c.append(E("span",{class:"m-att-k"},kick),E("b",{class:"m-att-h"},a.h||""),E("span",{class:"m-att-v"},t("dv.iapTouch",{x:(a.tw<1&&a.tw>0?"<1":fix(a.tw||0,0))+" %"})));
    const filas=h=>Object.entries(a[h]||{}).filter(([,w])=>w>0).map(([k,w])=>({w,c:[k],l:[k]}));
    if(window.PyIA?.barra&&(a.tw||0)>0){const bx=E("span",{class:"m-bars"});["c","l"].forEach(h=>bx.append(PyIA.barra(filas(h),h)));c.append(bx)}
    const em=(a.e||[]).filter(x=>x&&x.s).map(x=>lab(x.s)+(x.w>0?" "+fix(x.w,0)+" %":"")).join(" · ");if(em)c.append(E("span",{class:"note"},em));
    c.onclick=()=>{const n=(typeof NEWS!=="undefined"&&NEWS?.temas?Object.entries(NEWS.temas).flatMap(([k,l])=>l.map(z=>({...z,k}))):[]).find(z=>z.u===a.u);
      if(n&&typeof newsSheet==="function")newsSheet(n);else if(/^https?:\/\//.test(a.u||""))open(a.u,"_blank","noopener")};return c}
  attIap.line=()=>"✦ "+t("dv.kIap");
  window.PyAtt=Object.assign(window.PyAtt||{},{date:attDate,ins:attIns,iap:attIap});

  return{on,owner:()=>owner,semSiempre:()=>g("sem"),draw,toque,horaLocal,sendDate,sendInsight,sendPort,revisar,aplicar};
})();
window.PyDev=PyDev;

Object.assign(TXT,{
"dv.g":["Desarrollador","Developer","Desenvolvedor","Développeur","Entwickler"],
"dv.ver":["versión","version","versão","version","Version"],
"dv.data":["datos del","data from","dados de","données du","Daten vom"],
"dv.left":["Te faltan {n} toques para el modo desarrollador","{n} more taps to developer mode","Faltam {n} toques para o modo desenvolvedor","Encore {n} touches pour le mode développeur","Noch {n} Mal tippen für den Entwicklermodus"],
"dv.unlocked":["Modo desarrollador abierto: está al final de Ajustes","Developer mode on: it’s at the end of Settings","Modo desenvolvedor aberto: está no fim dos Ajustes","Mode développeur activé : en bas des Réglages","Entwicklermodus an: ganz unten in den Einstellungen"],
"dv.already":["Ya tienes el modo desarrollador","Developer mode is already on","O modo desenvolvedor já está ativo","Le mode développeur est déjà actif","Der Entwicklermodus ist schon an"],
"dv.whoOwner":["Sesión del dueño","Owner session","Sessão do dono","Session du propriétaire","Sitzung des Inhabers"],
"dv.whoTap":["Abierto con 7 toques","Opened with 7 taps","Aberto com 7 toques","Ouvert avec 7 touches","Mit 7 Mal Tippen geöffnet"],
"dv.whoS":["Solo para probar la app. Nada de esto se ve para el resto de la gente.","Only for testing the app. Nobody else sees any of this.","Só para testar o app. Ninguém mais vê isto.","Uniquement pour tester l’app. Personne d’autre ne le voit.","Nur zum Testen der App. Sonst sieht das niemand."],
"dv.prem":["Premium","Premium","Premium","Premium","Premium"],
"dv.premOn":["Activo: así lo ve alguien con Premium","On: this is how Premium users see it","Ativo: assim vê quem tem Premium","Actif : comme un abonné Premium","An: so sehen es Premium-Nutzer"],
"dv.premOff":["Apagado: así lo ve alguien sin Premium","Off: this is how free users see it","Desligado: assim vê quem não tem Premium","Désactivé : comme un utilisateur gratuit","Aus: so sehen es kostenlose Nutzer"],
"dv.premGone":["Premium apagado","Premium off","Premium desligado","Premium désactivé","Premium aus"],
"dv.ia":["IA de noticias con ejemplos","News AI with examples","IA de notícias com exemplos","IA des actus avec exemples","News-KI mit Beispielen"],
"dv.iaS":["Usa 5 análisis de ejemplo sobre noticias reales de hoy (sin gastar)","Uses 5 sample analyses of today’s real news (no cost)","Usa 5 análises de exemplo de notícias reais de hoje (sem custo)","Utilise 5 analyses d’exemple sur de vraies actus du jour (gratuit)","Nutzt 5 Beispielanalysen zu echten News von heute (kostenlos)"],
"dv.iaOn":["Ejemplos de IA activos","AI examples on","Exemplos de IA ativos","Exemples d’IA activés","KI-Beispiele an"],
"dv.iaOff":["IA de noticias normal","Normal news AI","IA de notícias normal","IA des actus normale","Normale News-KI"],
"dv.iaOpen":["Ver una noticia con ejemplo","See a story with an example","Ver uma notícia com exemplo","Voir un article avec exemple","Eine Nachricht mit Beispiel"],
"dv.iaOpenB":["Abrir","Open","Abrir","Ouvrir","Öffnen"],
"dv.iaN":["{n} noticias con análisis ({f})","{n} stories with analysis ({f})","{n} notícias com análise ({f})","{n} articles analysés ({f})","{n} Nachrichten mit Analyse ({f})"],
"dv.iaNone":["Ninguna noticia de hoy tiene ejemplo: corre pipeline/ia.py --simular","No story today has an example: run pipeline/ia.py --simular","Nenhuma notícia de hoje tem exemplo: rode pipeline/ia.py --simular","Aucun article du jour n’a d’exemple : lancez pipeline/ia.py --simular","Keine Nachricht hat ein Beispiel: pipeline/ia.py --simular ausführen"],
"dv.ads":["Anuncios de muestra a tamaño real","Sample ads at real size","Anúncios de exemplo em tamanho real","Pubs d’exemple en taille réelle","Beispielanzeigen in echter Größe"],
"dv.adsS":["Maquetas con las medidas de Google en cada espacio (sin cargar nada de Google)","Mock-ups with Google’s sizes in each slot (nothing loaded from Google)","Maquetes com as medidas do Google em cada espaço (sem carregar nada do Google)","Maquettes aux formats Google dans chaque emplacement (rien de Google n’est chargé)","Attrappen in Google-Größen an jedem Platz (nichts von Google geladen)"],
"dv.adsOn":["Anuncios de muestra visibles (apaga Premium para verlos)","Sample ads visible (turn Premium off to see them)","Anúncios de exemplo visíveis (desligue o Premium para vê-los)","Pubs d’exemple visibles (désactivez Premium pour les voir)","Beispielanzeigen sichtbar (Premium ausschalten, um sie zu sehen)"],
"dv.anchor":["Anclado inferior","Bottom anchor","Fixo embaixo","Ancrage en bas","Unten verankert"],
"dv.anchorS":["Opcional: barra fija abajo (320 × 50 en celular, 728 × 90 en computador)","Optional: fixed bar at the bottom (320 × 50 on phone, 728 × 90 on computer)","Opcional: barra fixa embaixo (320 × 50 no celular, 728 × 90 no computador)","Optionnel : barre fixe en bas (320 × 50 sur mobile, 728 × 90 sur ordinateur)","Optional: feste Leiste unten (320 × 50 am Handy, 728 × 90 am Computer)"],
"dv.soc":["Comunidad en modo de ejemplo","Community in example mode","Comunidade em modo de exemplo","Communauté en mode exemple","Community im Beispielmodus"],
"dv.socS":["Personas, publicaciones y chats de ejemplo (no toca la base real)","Sample people, posts and chats (doesn’t touch the real database)","Pessoas, posts e chats de exemplo (não mexe na base real)","Personnes, posts et chats d’exemple (ne touche pas la vraie base)","Beispielpersonen, -beiträge und -chats (echte Datenbank bleibt unberührt)"],
"dv.socOn":["Activo ahora: todo lo de Comunidad es de ejemplo","On now: everything in Community is an example","Ativo agora: tudo na Comunidade é exemplo","Actif : tout dans Communauté est un exemple","Jetzt an: alles in der Community sind Beispiele"],
"dv.socGo":["Ver","View","Ver","Voir","Ansehen"],
"dv.socOff":["Salir","Exit","Sair","Quitter","Beenden"],
"dv.cache":["Borrar caché de la app","Clear app cache","Limpar cache do app","Vider le cache de l’app","App-Cache leeren"],
"dv.cacheS":["Baja de nuevo los archivos de la app. No borra tus datos.","Downloads the app files again. Your data stays.","Baixa de novo os arquivos do app. Não apaga seus dados.","Retélécharge les fichiers de l’app. Vos données restent.","Lädt die App-Dateien neu. Deine Daten bleiben."],
"dv.cacheB":["Borrar","Clear","Limpar","Vider","Leeren"],
"dv.cacheDone":["Caché borrada: recargando…","Cache cleared: reloading…","Cache limpo: recarregando…","Cache vidé : rechargement…","Cache geleert: lädt neu…"],
"dv.info":["Versión y fecha de los datos","Version and data dates","Versão e data dos dados","Version et date des données","Version und Datenstand"],
"dv.app":["App","App","App","App","App"],
"dv.dMkt":["Precios","Prices","Preços","Cours","Kurse"],
"dv.dNews":["Noticias","News","Notícias","Actus","News"],
"dv.dAn":["Análisis del mercado","Market analysis","Análise do mercado","Analyse du marché","Marktanalyse"],
"dv.dIA":["IA de noticias","News AI","IA de notícias","IA des actus","News-KI"],
"dv.dTotal":["Empresas que conoce","Companies known","Empresas conhecidas","Entreprises connues","Bekannte Unternehmen"],
"dv.close":["Cerrar modo desarrollador","Close developer mode","Fechar modo desenvolvedor","Fermer le mode développeur","Entwicklermodus schließen"],
"dv.closeS":["Vuelve a como lo ve todo el mundo","Back to how everyone sees it","Volta a como todos veem","Revenir à la vue de tout le monde","Zurück zur normalen Ansicht"],
"dv.closeB":["Cerrar","Close","Fechar","Fermer","Schließen"],
"dv.adLab":["Anuncio de muestra","Sample ad","Anúncio de exemplo","Pub d’exemple","Beispielanzeige"],
"dv.adT":["Nombre del anunciante","Advertiser name","Nome do anunciante","Nom de l’annonceur","Name des Werbenden"],
"dv.adS":["Así se vería un anuncio de Google en este espacio.","This is how a Google ad would look here.","Assim ficaria um anúncio do Google aqui.","Voici à quoi ressemblerait une pub Google ici.","So sähe eine Google-Anzeige hier aus."],
"dv.adB":["Abrir","Open","Abrir","Ouvrir","Öffnen"],
"dv.sFluid":["Ancho completo, alto según el anuncio","Full width, height set by the ad","Largura total, altura conforme o anúncio","Pleine largeur, hauteur selon la pub","Volle Breite, Höhe je nach Anzeige"],
"dv.sFull":["Ancho completo × ~250","Full width × ~250","Largura total × ~250","Pleine largeur × ~250","Volle Breite × ~250"],
"dv.fInfeed":["In-feed nativo","Native in-feed","In-feed nativo","In-feed natif","Natives In-Feed"],
"dv.fAdapt":["Display adaptable","Responsive display","Display responsivo","Display adaptatif","Responsives Display"],
"dv.fRect":["Rectángulo mediano","Medium rectangle","Retângulo médio","Rectangle moyen","Mittleres Rechteck"],
"dv.fSky":["Rascacielos","Skyscraper","Arranha-céu","Gratte-ciel","Skyscraper"],
"dv.fSq":["Cuadrado pequeño","Small square","Quadrado pequeno","Petit carré","Kleines Quadrat"],
"dv.fBanner":["Banner móvil, anclado","Mobile banner, anchored","Banner móvel, fixo","Bannière mobile, ancrée","Mobiles Banner, verankert"],
"dv.fLeader":["Leaderboard, anclado","Leaderboard, anchored","Leaderboard, fixo","Leaderboard, ancré","Leaderboard, verankert"],
"dv.yourTime":["tu hora","your time","seu horário","votre heure","deine Zeit"],
"dv.allDay":["todo el día","all day","o dia todo","toute la journée","ganztägig"],
"dv.kDate":["Fecha","Date","Data","Date","Termin"],
"dv.dateGo":["Ver y agregar al calendario","See and add to calendar","Ver e pôr no calendário","Voir et ajouter à l’agenda","Ansehen und in den Kalender"],
"dv.kIns":["Análisis","Analysis","Análise","Analyse","Analyse"],
"dv.insGo":["Ver el análisis","See the analysis","Ver a análise","Voir l’analyse","Analyse ansehen"],
"dv.kIap":["Cómo afecta a su cartera","How it affects their portfolio","Como afeta a carteira","Effet sur son portefeuille","Wirkung auf das Depot"],
"dv.iapTouch":["Esta noticia toca el {x} de su dinero","This story touches {x} of their money","Esta notícia mexe com {x} do dinheiro","Cette nouvelle concerne {x} de son argent","Diese Nachricht betrifft {x} des Geldes"],
"dv.sem":["“Tu semana” siempre visible","“Your week” always visible","“Sua semana” sempre visível","« Votre semaine » toujours visible","„Deine Woche“ immer sichtbar"],
"dv.semS":["La tarjeta sale en el Inicio todos los días, no solo los lunes","The card shows on Home every day, not only on Mondays","O cartão aparece no Início todos os dias, não só às segundas","La carte s’affiche chaque jour sur l’Accueil, pas seulement le lundi","Die Karte erscheint jeden Tag auf der Startseite, nicht nur montags"],
"dv.semGo":["Ver mi semana ahora","See my week now","Ver minha semana agora","Voir ma semaine maintenant","Meine Woche jetzt ansehen"],
"dv.semGoS":["Abre la página completa de “Tu semana”","Opens the full “Your week” page","Abre a página completa de “Sua semana”","Ouvre la page complète « Votre semaine »","Öffnet die ganze Seite „Deine Woche“"],
"dv.semGoB":["Ver","View","Ver","Voir","Ansehen"],
"dv.push":["Probar avisos","Test notifications","Testar avisos","Tester les notifications","Benachrichtigungen testen"],
"dv.pushS":["Muestra cada tipo: noticia de lo tuyo, movimiento fuerte, fecha mañana, resumen semanal y mensaje nuevo (también como notificación si diste permiso)","Shows each kind: news on yours, big move, date tomorrow, weekly summary and new message (also as a notification if allowed)","Mostra cada tipo: notícia do seu, movimento forte, data amanhã, resumo semanal e mensagem nova (também como notificação se permitiu)","Montre chaque type : actu, gros mouvement, date demain, résumé hebdo et nouveau message (aussi en notification si autorisé)","Zeigt jede Art: News, starke Bewegung, Termin morgen, Wochenrückblick und neue Nachricht (auch als Benachrichtigung, falls erlaubt)"],
"dv.pushB":["Probar","Test","Testar","Tester","Testen"],
"dv.lockT":["Análisis Premium","Premium analysis","Análise Premium","Analyse Premium","Premium-Analyse"]
});
