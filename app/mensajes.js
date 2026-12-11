"use strict";
/* Seed — Mensajes: chats 1 a 1 entre amigos (y grupos en el modo de ejemplo), "Enviar a un amigo" para publicaciones, noticias,
   empresas e imágenes (las capturas que genera la app o una foto de la galería).
   Adjuntos (sin montos): {t:"post",id,u,x,s} · {t:"news",h,f,u,k} · {t:"asset",s} · {t:"img",path|src,w,h}.
   En la base: tabla social_mensajes (supabase/mensajes.sql) e imágenes en Storage (supabase/imagenes.sql, bucket privado "chat-imagenes").
   Sin cuenta o sin la tabla: chats de ejemplo guardados en el teléfono (localStorage "py.socMsgs"), con respuestas y "escribiendo…". */
window.PyMsg=(()=>{
  const E=(tag,attrs,...kids)=>{const x=el(tag,attrs||{});kids.forEach(k=>{if(k!=null&&k!=="")x.append(k)});return x};
  const S=()=>PySocial,MLIM=1000,BUCKET="chat-imagenes",IMG_IN=15*1024*1024,IMG_MAX=900*1024,IMG_SIDE=1280;
  let A=null,starting=null,unread=0,openPeer=null,typing={},filt="all";
  /* Computador (mouse): Enter envía. Celular: Enter hace salto de línea y se envía con el botón */
  const fineP=()=>matchMedia("(hover:hover) and (pointer:fine)").matches;
  const isG=id=>/^g(\d+|-[0-9a-f-]{36})$/.test(String(id||"")); /* g1, g2 = ejemplo · g-<uuid> = grupo real (grupos.js) */
  /* ---------- API real ---------- */
  function real(sb,uid){const T=()=>sb.from("social_mensajes"),ok=r=>{if(r.error)throw r.error;return r.data};const urls={};
    /* Grupos de verdad (app/grupos.js + supabase/grupos.sql). Si falta la tabla, G queda en null y todo sigue como antes. */
    let G=window.PyGrupos?PyGrupos.api(sb,uid):null;const gg=p=>G&&isG(p);
    return{demo:false,uid,get groups(){return G?G.list():[]},get G(){return G},
      check:async()=>{const r=await T().select("id").limit(1);if(r.error)throw r.error;if(G)await G.load().catch(e=>{console.warn("grupos: falta grupos.sql",e?.message);G=null})},
      list:async()=>{const dm=ok(await T().select("*").or(`de.eq.${uid},a.eq.${uid}`).order("creado",{ascending:false}).limit(400));if(!G)return dm;
        await G.load().catch(()=>{});const gm=await G.msgs().catch(()=>[]);return[...dm,...gm].sort((x,y)=>String(y.creado).localeCompare(String(x.creado)))},
      thread:async p=>gg(p)?G.thread(p):ok(await T().select("*").or(`and(de.eq.${uid},a.eq.${p}),and(de.eq.${p},a.eq.${uid})`).order("creado",{ascending:true}).limit(300)),
      send:async(p,texto,adjunto)=>gg(p)?G.send(p,texto,adjunto):ok(await T().insert({de:uid,a:p,texto:texto||"",adjunto:adjunto||null}).select().single()),
      /* La imagen se sube a una carpeta propia: chat-imagenes/<mi id>/<id del amigo>/<hora>.webp (ver supabase/imagenes.sql) */
      sendImg:async(p,img,texto)=>{if(gg(p))return G.sendImg(p,img,texto);const ext=img.blob.type==="image/webp"?"webp":"jpg",path=`${uid}/${p}/${Date.now()}.${ext}`;
        const up=await sb.storage.from(BUCKET).upload(path,img.blob,{contentType:img.blob.type,upsert:false});if(up.error){const e=new Error("storage");e.storage=true;e.cause=up.error;throw e}
        return ok(await T().insert({de:uid,a:p,texto:texto||"",adjunto:{t:"img",path,w:img.w,h:img.h}}).select().single())},
      imgUrl:async a=>{if(!a.path)return null;if(urls[a.path])return urls[a.path];const r=await sb.storage.from(BUCKET).createSignedUrl(a.path,3600);if(r.error)throw r.error;return urls[a.path]=r.data.signedUrl},
      read:async p=>{if(gg(p))return G.read(p);await T().update({leido:new Date().toISOString()}).eq("de",p).eq("a",uid).is("leido",null)},
      unread:async()=>{const r=await T().select("id",{count:"exact",head:true}).eq("a",uid).is("leido",null);return(r.count||0)+(G?await G.unread().catch(()=>0):0)},
      del:async id=>{if(G&&/^gm:/.test(String(id)))return G.del(id);ok(await T().delete().eq("id",id).eq("de",uid))},
      listen:cb=>{try{sb.channel("py-dm-"+uid).on("postgres_changes",{event:"INSERT",schema:"public",table:"social_mensajes",filter:`a=eq.${uid}`},x=>cb(x.new)).subscribe()}catch(e){console.warn(e)}G?.listen(cb)},
      onTyping:f=>{G?.onTyping(f)},typing:(p,on)=>{if(gg(p))G.typing(p,on)},spont:()=>{}}}
  /* ---------- Ejemplo (en el teléfono) ---------- */
  function demo(uid){const G=window.PyGente,H=h=>new Date(Date.now()-h*36e5).toISOString();let st=store.get("socMsgs",null);
    if(!st||st.v!==2){st={v:2,n:100,m:(G?.msgs||[]).map(m=>({id:m.id,de:m.de==="yo"?uid:m.de,a:m.a==="yo"?uid:m.a,texto:m.texto,adjunto:m.adjunto,creado:H(m.h),leido:m.leido?H(Math.max(0,m.h-.2)):null}))};store.set("socMsgs",st)}
    const groups=(G?.groups||[]).map(g=>({...g,user_id:g.id,mostrar:{},grupo:true,miembros:g.miembros.map(x=>x==="yo"?uid:x)}));
    /* Si el teléfono se llena, se sueltan primero las fotos más viejas */
    const save=()=>{st.m=st.m.slice(-400);for(let k=0;k<12;k++){try{localStorage.setItem("py.socMsgs",JSON.stringify(st));return}catch(e){const old=st.m.find(m=>m.adjunto?.t==="img"&&m.adjunto.src);if(!old)return;old.adjunto={t:"img",gone:true,w:old.adjunto.w,h:old.adjunto.h}}}};
    const w=x=>new Promise(r=>setTimeout(()=>r(x),90));let cb=null,tcb=null;
    const REPLY=G?.REPLY||["¡Gracias! Lo miro 👀"],RIMG=G?.REPLY_IMG||REPLY;
    const mine=m=>m.a===uid||(isG(m.a)&&m.de!==uid);
    /* Respuesta automática: primero "escribiendo…", luego el mensaje */
    function answer(p,img){const g=groups.find(x=>x.id===p),from=g?g.miembros.filter(x=>x!==uid)[st.n%(g.miembros.length-1)]:p;if(!g&&!/^u\d+$/.test(p))return;
      setTimeout(()=>{tcb?.(p,true,from)},700+Math.random()*500);
      setTimeout(()=>{const r={id:"m"+(++st.n),de:from,a:g?p:uid,texto:(img?RIMG:REPLY)[st.n%(img?RIMG:REPLY).length],creado:new Date().toISOString(),leido:null};
        st.m.forEach(m=>{if(m.de===uid&&m.a===p&&!m.leido)m.leido=r.creado});st.m.push(r);save();tcb?.(p,false,from);cb?.(r)},2600+Math.random()*1400)}
    return{demo:true,uid,groups,check:async()=>{},
      list:async()=>w([...st.m].sort((x,y)=>y.creado.localeCompare(x.creado))),
      thread:async p=>w(st.m.filter(m=>isG(p)?m.a===p:(m.de===uid&&m.a===p)||(m.de===p&&m.a===uid))),
      send:async(p,texto,adjunto)=>{const m={id:"m"+(++st.n),de:uid,a:p,texto:texto||"",adjunto:adjunto||null,creado:new Date().toISOString(),leido:null};st.m.push(m);save();answer(p,false);return w(m)},
      sendImg:async(p,img,texto)=>{const m={id:"m"+(++st.n),de:uid,a:p,texto:texto||"",adjunto:{t:"img",src:img.url,w:img.w,h:img.h},creado:new Date().toISOString(),leido:null};st.m.push(m);save();answer(p,true);return w(m)},
      imgUrl:async a=>a.src||null,
      read:async p=>{st.m.forEach(m=>{if((isG(p)?m.a===p&&m.de!==uid:m.de===p&&m.a===uid)&&!m.leido)m.leido=new Date().toISOString()});save()},
      unread:async()=>st.m.filter(m=>mine(m)&&!m.leido).length,
      del:async id=>{st.m=st.m.filter(m=>m.id!==id);save()},
      listen:f=>{cb=f},onTyping:f=>{tcb=f},
      /* alguien escribe solo, una vez por visita, cuando miras tus chats */
      spont:()=>{const sp=G?.SPONT;if(!sp||sessionStorage.getItem("py.msgSpont"))return;sessionStorage.setItem("py.msgSpont","1");
        setTimeout(()=>tcb?.(sp.de,true,sp.de),1800);setTimeout(()=>{const r={id:"m"+(++st.n),de:sp.de,a:uid,texto:sp.texto,creado:new Date().toISOString(),leido:null};st.m.push(r);save();tcb?.(sp.de,false,sp.de);cb?.(r)},5200)}}}
  async function start(){if(A)return A;if(starting)return starting;
    starting=(async()=>{const sa=await S().start();if(!sa.demo){const c=window.PyCuenta?.cliente?.();const r=real(c.sb,sa.uid);try{await r.check();A=r}catch(e){console.warn("mensajes: falta la tabla, uso ejemplo",e?.message)}}
      if(!A)A=demo(sa.uid);A.listen(onNew);A.onTyping(onTyping);refreshUnread();return A})();return starting}
  async function refreshUnread(){try{unread=await A.unread()}catch(e){unread=0}paintBadges()}
  /* Contador en la pestaña Mensajes (abajo y en el menú lateral) */
  function paintBadges(){document.querySelectorAll('.so-dm,#subnav a[data-v="msgs"]').forEach(b=>{b.querySelector(".m-badge")?.remove();if(unread)b.append(E("span",{class:"so-badge m-badge","aria-label":t("m.unreadN",{n:unread})},String(Math.min(unread,99))))});
    window.navBadge?.()}
  /* Perfil de una persona o grupo */
  async function prof(ids){const a=A,gs=a.groups.filter(g=>ids.includes(g.id)),rest=ids.filter(x=>!isG(x));return[...gs,...(rest.length?await S()._api().profiles(rest).catch(()=>[]):[])]}
  async function onNew(m){const key=isG(m.a)?m.a:m.de;delete typing[key];
    if(VIEW==="chat"&&openPeer===key){appendMsg(m);A.read(key).catch(()=>{});setSub();if(A.demo)thread?.querySelectorAll(".m-b.mine .m-tick:not(.seen)").forEach(x=>{x.classList.add("seen");x.textContent="✓✓";x.setAttribute("aria-label",t("m.seen"))});return}
    unread++;paintBadges();const p=(await prof([m.de]))[0];navigator.vibrate?.(10);
    pend.push({key,txt:"💬 "+(p?.nombre||"@"+(p?.usuario||"?"))+": "+(m.texto||attLine(m.adjunto)).slice(0,60)});flush();if(VIEW==="msgs")rList(true)}
  /* Avisos de mensajes nuevos: no salen mientras escribes en una caja de texto ni para el chat que tienes abierto; se juntan y salen al terminar */
  let pend=[];
  const writing=()=>{const a=document.activeElement;return!!a&&a!==document.body&&!!a.matches?.('textarea,select,[contenteditable]:not([contenteditable="false"]),input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=file])')};
  function flush(){if(VIEW==="chat"&&openPeer)pend=pend.filter(x=>x.key!==openPeer);if(!pend.length||writing())return;const n=pend.length,last=pend[n-1].txt;pend=[];toast(n===1?last:"💬 "+t("m.newN",{n}))}
  document.addEventListener("focusout",()=>setTimeout(flush,350));addEventListener("hashchange",()=>setTimeout(flush,700));
  function onTyping(p,on,from){if(on)typing[p]=from;else delete typing[p];
    if(VIEW==="msgs"){const r=document.querySelector(`.m-row[data-peer="${CSS.escape(p)}"] .m-prev`);if(r){if(on){r.dataset.old??=r.textContent;r.textContent=t("m.typing");r.classList.add("typing")}else{r.classList.remove("typing");if(r.dataset.old!=null)r.textContent=r.dataset.old}}}
    if(VIEW==="chat"&&openPeer===p){setSub();const tb=document.querySelector(".m-typing");if(on&&!tb&&thread){thread.append(E("div",{class:"m-b m-typing","aria-label":t("m.typing")},E("i"),E("i"),E("i")));scrollEnd()}else if(!on)tb?.remove()}}
  /* ---------- Piezas ---------- */
  const time=d=>new Date(d).toLocaleTimeString(loc(),{hour:"numeric",minute:"2-digit"});
  const sameDay=(a,b)=>a.toDateString()===b.toDateString();
  const dayLbl=d=>{const x=new Date(d),n=new Date(),y=new Date(n-864e5);return sameDay(x,n)?t("m.today"):sameDay(x,y)?t("m.yday"):x.toLocaleDateString(loc(),{weekday:"long",day:"numeric",month:"short"})};
  /* Hora en la lista, como en WhatsApp: hoy → 14:05 · ayer → Ayer · esta semana → lun. · antes → 3 dic. */
  const when=d=>{const x=new Date(d),n=new Date(),y=new Date(n-864e5);return sameDay(x,n)?time(d):sameDay(x,y)?t("m.yday"):n-x<6*864e5?x.toLocaleDateString(loc(),{weekday:"short"}):x.toLocaleDateString(loc(),{day:"numeric",month:"short"})};
  const attLine=a=>!a?"":a.t==="img"?"📷 "+t("m.photo"):a.t==="news"?"📰 "+(a.h||t("m.k.news")):a.t==="asset"?"📈 "+lab(a.s):a.t==="post"?"✍️ "+t("m.k.post",{u:"@"+(a.u||"?")}):(window.PyAtt?.[a.t]?.line?.(a)||t("m.att"));
  const ticks=m=>E("span",{class:"m-tick"+(m.leido?" seen":""),"aria-label":t(m.leido?"m.seen":"m.sentL")},m.leido?"✓✓":"✓");
  function attCard(a){if(!a)return null;if(a.t==="img")return imgCard(a);const c=E("button",{type:"button",class:"m-att"});
    if(a.t==="asset"&&D.precios[a.s]){const p=D.precios[a.s];c.classList.add(p.cambio>=0?"up":"dn");c.append(E("span",{class:"m-att-k"},t("m.k.asset")),E("b",{},lab(a.s)),E("span",{class:"note"},nm(a.s)),E("span",{class:"m-att-v num"},pctf(p.cambio)+" "+t("so.today")));
      c.onclick=()=>{location.hash="#market?"+encodeURIComponent(a.s)}}
    else if(a.t==="news"){c.classList.add("news");c.append(E("span",{class:"m-att-k"},"📰 "+t("m.k.news")+(a.f?" · "+a.f:"")),E("b",{class:"m-att-h"},a.h||""));
      c.onclick=()=>{const n=(typeof NEWS!=="undefined"&&NEWS?.temas?Object.entries(NEWS.temas).flatMap(([k,l])=>l.map(z=>({...z,k}))):[]).find(z=>z.u===a.u);if(n&&typeof newsSheet==="function")newsSheet(n);else if(/^https?:\/\//.test(a.u||""))open(a.u,"_blank","noopener")}}
    else if(a.t==="post"){c.classList.add("post");c.append(E("span",{class:"m-att-k"},"✍️ "+t("m.k.post",{u:"@"+(a.u||"?")})),E("span",{class:"m-att-h"},"«"+String(a.x||"").slice(0,140)+"»"));
      if(a.s&&D.precios[a.s])c.append(E("span",{class:"note"},lab(a.s)+" · "+pctf(D.precios[a.s].cambio)+" "+t("so.today")));c.onclick=()=>{location.hash="#u?"+encodeURIComponent(a.u||"")}}
    else if(window.PyAtt?.[a.t]){if(!window.PyAtt[a.t](a,c))return null} /* otros módulos agregan tipos (p. ej. "sim" en escenarios.js) */
    else return null;return c}
  /* Imagen dentro de la burbuja: guarda su forma mientras carga; al tocarla se ve en grande */
  function imgCard(a){const b=E("button",{type:"button",class:"m-img","aria-label":t("m.photoOpen")}),r=a.w&&a.h?a.h/a.w:.75;b.style.aspectRatio=String(1/Math.min(1.6,Math.max(.45,r)));
    if(a.gone){b.classList.add("gone");b.append(E("span",{class:"note"},"📷 "+t("m.photoGone")));b.disabled=true;return b}
    const im=E("img",{alt:t("m.photo"),loading:"lazy",decoding:"async"});b.append(im);
    (a.src?Promise.resolve(a.src):A?.imgUrl(a)).then(u=>{if(u)im.src=u;else throw 0}).catch(()=>{b.classList.add("gone");b.textContent="📷 "+t("m.photoGone")});
    b.onclick=()=>{if(im.src)viewer(im.src)};return b}
  /* Visor a pantalla completa (se cierra con ✕, Esc, tocando fuera o con Atrás) */
  function viewer(src){const ov=E("div",{class:"m-view",role:"dialog","aria-modal":"true","aria-label":t("m.photo")}),x=E("button",{type:"button",class:"m-view-x","aria-label":t("s2.close")},"✕"),im=E("img",{src,alt:t("m.photo")});
    ov.append(im,x);document.body.append(ov);const sh=document.querySelector(".shell");if(sh)sh.inert=true;document.documentElement.classList.add("sheet-open");
    const back=document.activeElement;let done=false;const close=()=>{if(done)return;done=true;removeEventListener("keydown",k,true);removeEventListener("hashchange",close);ov.classList.remove("open");if(sh&&!document.querySelector(".sheet-wrap.open,.st-ov"))sh.inert=false;setTimeout(()=>{ov.remove();if(!document.querySelector(".sheet-wrap,.st-ov,.m-view"))document.documentElement.classList.remove("sheet-open")},200);back?.focus?.({preventScroll:true})};
    const k=e=>{if(e.key==="Escape"){e.stopPropagation();close()}};addEventListener("keydown",k,true);setTimeout(()=>addEventListener("hashchange",close),0);
    ov.onclick=e=>{if(e.target!==im)close()};x.onclick=close;requestAnimationFrame(()=>ov.classList.add("open"));x.focus()}
  /* ---------- Imágenes: se achican en el teléfono antes de enviarlas (máximo 1280 px y 900 KB) ---------- */
  async function prepImg(src){let blob=src;
    if(typeof src==="string"){if(!/^data:image\/(png|jpe?g|webp|gif);base64,/.test(src))throw new Error("tipo");blob=await (await fetch(src)).blob()}
    if(!(blob instanceof Blob)||!/^image\//.test(blob.type))throw new Error("tipo");if(blob.size>IMG_IN){const e=new Error("grande");e.big=true;throw e}
    const bm=await createImageBitmap(blob).catch(()=>null);if(!bm)throw new Error("tipo");
    let side=IMG_SIDE,q=.84,out=null,w=0,h=0;
    for(let k=0;k<6;k++){const s=Math.min(1,side/Math.max(bm.width,bm.height));w=Math.round(bm.width*s);h=Math.round(bm.height*s);
      const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(bm,0,0,w,h);
      out=await new Promise(r=>c.toBlob(r,"image/webp",q));if(!out||out.type!=="image/webp")out=await new Promise(r=>c.toBlob(r,"image/jpeg",q));
      if(out&&out.size<=IMG_MAX)break;q-=.12;side=Math.round(side*.8)}
    bm.close?.();if(!out||out.size>IMG_MAX){const e=new Error("grande");e.big=true;throw e}
    const url=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(out)});return{blob:out,url,w,h}}
  const imgErr=e=>toast(t(e?.big?"m.imgBig":e?.storage?"m.imgNoBase":/tipo/.test(e?.message||"")?"m.imgType":"so.err"));
  /* Tarjeta con mi reparto en % (sin montos), para mandar por chat */
  async function repartoCard(){const s=S().snapshot(),ps=(s.pesos||[]).slice(0,6),W=1080,H=1080,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),F=getComputedStyle(document.body).fontFamily;
    x.fillStyle="#0a0a0a";x.fillRect(0,0,W,H);x.fillStyle="#fff";x.textAlign="left";
    x.font=`800 64px ${F}`;x.fillText(t("m.cardT"),80,140);x.font=`500 36px ${F}`;x.globalAlpha=.85;x.fillText(t("m.cardS"),80,200);x.globalAlpha=1;
    const C=["#ffffff","#e4271b","#a3a3a3","#6b6b6b","#ff8a80","#d4d4d4"];let a0=-Math.PI/2;const cx=300,cy=600,R=200;
    if(!ps.length){x.font=`600 40px ${F}`;x.fillText(t("s2.noHold"),80,600)}
    ps.forEach((p,i)=>{const a1=a0+p.p/100*Math.PI*2;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,R,a0,a1);x.closePath();x.fillStyle=C[i];x.fill();a0=a1;
      x.fillStyle=C[i];x.fillRect(560,450+i*70,34,34);x.fillStyle="#fff";x.font=`700 36px ${F}`;let lb=(p.s==="CASH"?t("so.cash"):lab(p.s));while(lb.length>4&&x.measureText(lb+"  00 %").width>440)lb=lb.slice(0,-2)+"…";x.fillText(lb+"  "+fix(p.p,0)+" %",610,480+i*70)});
    x.beginPath();x.arc(cx,cy,R*.55,0,7);x.fillStyle="rgba(31,122,236,.95)";x.fill();x.font=`700 34px ${F}`;x.textAlign="center";x.fillStyle="#fff";x.fillText("Seed",cx,cy+12);
    x.textAlign="left";x.font=`400 30px ${F}`;x.globalAlpha=.85;x.fillText(t("m.cardFoot"),80,H-80);x.globalAlpha=1;
    return new Promise(r=>c.toBlob(r,"image/png"))}
  /* ---------- Lista de chats ---------- */
  async function rList(quiet){const v=$("v-msgs");if(window.PyInvitado?.es()){PyInvitado.vacioMensajes(v);return}if(!quiet)v.innerHTML="";const hd=E("div",{class:"m-lhd"});
    const nw=E("button",{class:"m-icon",type:"button","aria-label":t("m.new"),title:t("m.new")});nw.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
    nw.onclick=()=>pickFriend(p=>{location.hash="#chat?"+encodeURIComponent(p.usuario)});hd.append(E("h1",{class:"so-logo"},t("m.title")),nw);
    if(!quiet){v.append(hd);await S().start();if(VIEW!=="msgs")return;if(S().needMe())return}
    let q=v.querySelector(".m-q"),chips=v.querySelector(".m-chips"),box=v.querySelector(".m-list");
    if(!box){q=E("input",{type:"search",class:"m-q m-lq",placeholder:t("m.searchChats"),"aria-label":t("m.searchChats"),autocomplete:"off"});chips=E("div",{class:"m-chips",role:"tablist","data-noswipe":""});box=E("div",{class:"m-list",role:"list"});
      v.append(q,chips,box);box.append(E("div",{class:"so-skel"},E("div",{class:"sk-post"},E("i",{class:"sk-a"}),E("i",{class:"sk-l"}))))}
    try{const a=await start(),ms=await a.list(),by=new Map();if(VIEW!=="msgs")return;
      ms.forEach(m=>{const p=isG(m.a)?m.a:m.de===a.uid?m.a:m.de;if(!by.has(p))by.set(p,{last:m,n:0});if((m.a===a.uid||(isG(m.a)&&m.de!==a.uid))&&!m.leido)by.get(p).n++});
      a.groups.forEach(g=>{if(!by.has(g.id))by.set(g.id,{last:null,n:0})});
      const need=[...new Set([...by.keys(),...ms.filter(m=>isG(m.a)).map(m=>m.de)])].filter(x=>x!==a.uid),profs=Object.fromEntries((await prof(need)).map(p=>[p.user_id,p]));
      const nU=[...by.values()].filter(c=>c.n).length;chips.innerHTML="";
      [["all","m.fAll"],["unread","m.fUnread"],["groups","m.fGroups"]].forEach(([k,l])=>{if(k==="groups"&&!a.groups.length)return;const b=E("button",{type:"button",class:"chip",role:"tab","aria-pressed":String(filt===k)},t(l)+(k==="unread"&&nU?" · "+nU:""));b.onclick=()=>{filt=k;rList(true)};chips.append(b)});
      const draw=()=>{box.innerHTML="";const k=(q.value||"").trim().toLowerCase();let n=0;
        if(!by.size){box.append(E("div",{class:"so-empty"},E("div",{class:"so-onbart","aria-hidden":"true"},"💬"),E("b",{},t("m.emptyT")),E("p",{class:"muted small"},t("m.emptyS"))));return}
        [...by.entries()].sort((x,y)=>String(y[1].last?.creado||"").localeCompare(String(x[1].last?.creado||""))).forEach(([uid,c])=>{const p=profs[uid];if(!p)return;
          if(filt==="unread"&&!c.n)return;if(filt==="groups"&&!p.grupo)return;if(k&&!((p.nombre||"")+" "+(p.usuario||"")).toLowerCase().includes(k))return;n++;
          const r=E("a",{class:"m-row"+(c.n?" new":""),href:"#chat?"+encodeURIComponent(p.usuario),role:"listitem","data-peer":uid}),tx=E("span",{class:"m-mid"}),L=c.last;
          const prev=E("span",{class:"m-prev"});if(typing[uid]){prev.classList.add("typing");prev.textContent=p.grupo?t("m.typingG",{n:(profs[typing[uid]]?.nombre||"").split(" ")[0]}):t("m.typing")}
          else if(L){if(L.de===a.uid)prev.append(ticks(L)," ");else if(p.grupo)prev.append((profs[L.de]?.nombre||"").split(" ")[0]+": ");prev.append(L.texto||attLine(L.adjunto))}
          else prev.textContent=t("m.groupNew");
          tx.append(E("span",{class:"m-top"},E("b",{class:"m-name"},p.nombre||"@"+p.usuario),E("span",{class:"m-when"+(c.n?" new":"")},L?when(L.creado):"")),E("span",{class:"m-bot"},prev,c.n?E("span",{class:"so-badge m-n","aria-label":t("m.unreadN",{n:c.n})},String(c.n)):""));
          r.append(S().ava(p),tx);box.append(r)});
        if(!n)box.append(E("p",{class:"so-empty muted"},t(k?"m.noMatch":filt==="unread"?"m.noUnread":"m.emptyT")))};
      q.oninput=draw;draw();if(!quiet)a.spont()}
    catch(e){console.warn(e);box.innerHTML="";box.append(E("p",{class:"so-empty muted"},t("so.err")))}}
  /* ---------- Conversación ---------- */
  let thread=null,lastDay="",lastFrom="",peer=null,profsC={};
  const scrollEnd=quiet=>requestAnimationFrame(()=>scrollTo({top:document.body.scrollHeight,behavior:quiet?"auto":"smooth"}));
  function setSub(){const s=document.querySelector(".m-chathd .m-sub");if(!s||!peer)return;const ty=typing[peer.user_id];
    s.classList.toggle("typing",!!ty);s.textContent=ty?(peer.grupo?t("m.typingG",{n:(profsC[ty]?.nombre||"").split(" ")[0]}):t("m.typing")):peer.grupo?peer.miembros.filter(x=>x!==A.uid).map(x=>(profsC[x]?.nombre||"").split(" ")[0]).filter(Boolean).join(", ")+", "+t("m.you").toLowerCase():"@"+peer.usuario}
  function appendMsg(m,quiet){if(!thread)return;const a=A,mine=m.de===a.uid,d=dayLbl(m.creado);thread.querySelector(".m-typing")?.remove();thread.querySelector(".m-hello")?.remove();
    if(d!==lastDay){lastDay=d;lastFrom="";thread.append(E("div",{class:"m-day"},d))}
    const b=E("div",{class:"m-b"+(mine?" mine":"")+(m.adjunto?.t==="img"?" has-img":"")});
    if(peer?.grupo&&!mine){const pp=profsC[m.de],first=lastFrom!==m.de;b.classList.add("g-oth");if(first){b.classList.add("g-first");b.append(E("span",{class:"m-from"},pp?.nombre||"@"+(pp?.usuario||"?")),S().ava(pp?{...pp,user_id:null}:{usuario:"?"},"sm g-ava"))}b.style.setProperty("--fh",String((String(m.de).charCodeAt(1)*47)%360))}
    lastFrom=peer?.grupo?m.de:"";
    const att=attCard(m.adjunto);if(att)b.append(att);if(m.texto)b.append(E("p",{class:"m-tx"},m.texto));
    const tm=E("span",{class:"m-time"},time(m.creado));if(mine)tm.append(" ",ticks(m));b.append(tm);
    if(mine){const del=e=>{e.preventDefault();sheet((s,close)=>{const x=E("button",{type:"button",class:"btn"},"🗑 "+t("m.del"));x.onclick=async()=>{await a.del(m.id).catch(()=>{});b.remove();close()};s.append(E("h2",{},t("m.msg")),x)})};b.oncontextmenu=del}
    thread.append(b);if(!quiet&&!RM.matches)b.animate([{opacity:0,transform:"translateY(10px) scale(.96)"},{opacity:1,transform:"none"}],{duration:220,easing:"ease-out"});scrollEnd(quiet)}
  /* Esqueleto instantáneo: cabecera y burbujas grises mientras carga, para que nunca se vea la pantalla en blanco */
  function chatSkel(v){const hd=E("div",{class:"m-chathd m-skhd","aria-hidden":"true"}),th=E("div",{class:"m-skel","aria-hidden":"true"});
    hd.append(E("span",{class:"m-bk"},"‹"),E("i",{class:"sk-av"}),E("span",{class:"sk-tx"},E("i"),E("i")));bubSkel(th).append(E("i",{class:"m-skform"}));
    v.append(hd,th);return()=>{hd.remove();th.remove()}}
  function bubSkel(box){["","me","l","","me"].forEach(c=>box.append(E("i",c?{class:c}:{})));return box}
  async function rChat(){const v=$("v-chat");if(window.PyInvitado?.es()){PyInvitado.vacioMensajes(v);return}v.innerHTML="";thread=null;lastDay="";lastFrom="";peer=null;openPeer=null;const unSk=chatSkel(v);const usuario=safeDec(ROUTE_ARG||"");await S().start();if(VIEW!=="chat")return;if(S().needMe()){unSk();return}
    const a=await start();if(/^unirse-[0-9a-f]{12}$/.test(usuario)&&window.PyGrupos){unSk();PyGrupos.joinView(v,usuario.slice(7),a);return}
    let p=a.groups.find(g=>g.usuario===usuario)||await S()._api().byUser(usuario).catch(()=>null);if(VIEW!=="chat")return;
    if(!p){unSk();v.append(E("p",{class:"so-empty muted"},t("m.noChat")),E("a",{class:"btn",href:"#msgs"},t("m.title")));return}peer=p;openPeer=p.user_id;pend=pend.filter(x=>x.key!==openPeer);
    profsC=Object.fromEntries((await prof(p.grupo?p.miembros.filter(x=>x!==a.uid):[p.user_id])).map(x=>[x.user_id,x]));if(VIEW!=="chat"||openPeer!==p.user_id)return;
    unSk();const hd=E("div",{class:"m-chathd"}),bk=E("a",{class:"m-bk",href:"#msgs","aria-label":t("m.back")},"‹"),who=E(p.grupo?"div":"a",{class:"m-who",...(p.grupo?{}:{href:"#u?"+encodeURIComponent(p.usuario)})});
    who.append(S().ava(p,"sm"),E("span",{class:"stack0"},E("b",{},p.nombre||"@"+p.usuario),E("span",{class:"note m-sub"})));hd.append(bk,who);v.append(hd);setSub();
    if(p.grupo&&window.PyGrupos){who.classList.add("gr-tap");who.setAttribute("role","button");who.tabIndex=0;who.setAttribute("aria-label",t("g.info")+": "+p.nombre);
      who.onclick=()=>PyGrupos.info(p,a,profsC);who.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();who.click()}}}
    thread=E("div",{class:"m-thread",role:"log","aria-live":"polite"});v.append(thread);const thSk=bubSkel(E("div",{class:"m-skel in","aria-hidden":"true"}));thread.append(thSk);
    const can=p.grupo||(a.demo?true:S().friendIds().includes(p.user_id));
    const form=E("form",{class:"m-form"}),inp=E("textarea",{rows:"1",maxlength:String(MLIM),placeholder:t(can?"m.ph":"m.onlyFriends"),"aria-label":t("m.ph"),enterkeyhint:fineP()?"send":"enter"}),go=E("button",{class:"m-send",type:"submit","aria-label":t("m.send"),title:t("m.send"),disabled:""});
    go.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>';
    /* Tocar Enviar no cierra el teclado: la caja de texto conserva el foco */
    go.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"&&document.activeElement===inp)e.preventDefault()});
    const emo=window.PyEmoji?PyEmoji.button(inp,"m-icon"):null,clip=E("button",{type:"button",class:"m-icon m-clip","aria-label":t("m.attach"),title:t("m.attach")});
    clip.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8 8"/></svg>';
    const file=E("input",{type:"file",accept:"image/*",hidden:"",tabindex:"-1"});
    file.onchange=async()=>{const f=file.files?.[0];file.value="";if(!f)return;await sendTo(p,f,inp.value.trim().slice(0,MLIM)).then(ok=>{if(ok){inp.value="";inp.oninput()}})};
    clip.onclick=()=>sheet((s,close)=>{s.append(E("h2",{},t("m.attach")));const box=E("div",{class:"cr-opts"});
      const o=(ic,k,d,fn)=>{const b=E("button",{class:"cr-opt",type:"button"},E("span",{class:"cr-ic","aria-hidden":"true"},ic),E("span",{class:"stack0"},E("b",{},t(k)),E("span",{class:"note"},t(d))));b.onclick=()=>{close();setTimeout(fn,250)};box.append(b)};
      o("🖼️","m.aGal","m.aGalD",()=>file.click());o("🍩","m.aCard","m.aCardD",async()=>{const bl=await repartoCard();if(bl)preview(p,bl,inp)});s.append(box,E("p",{class:"note"},t("m.imgRules")))});
    if(!can){inp.disabled=true;clip.disabled=true;if(emo)emo.disabled=true}
    inp.oninput=()=>{go.disabled=!inp.value.trim();a.typing?.(p.user_id,!!inp.value.trim());inp.style.height="auto";inp.style.height=Math.min(inp.scrollHeight,120)+"px"};
    inp.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&fineP()){e.preventDefault();form.requestSubmit()}};
    form.onsubmit=async e=>{e.preventDefault();const x=inp.value.trim().slice(0,MLIM);if(!x)return;inp.value="";inp.oninput();PyEmoji?.close();try{appendMsg(await a.send(p.user_id,x,null))}catch(er){console.warn(er);inp.value=x;inp.oninput();toast(t(/minuto/.test(er?.message||"")?"m.slow":"so.err"))}};
    form.append(...[emo,clip,inp,go,file].filter(Boolean));v.append(form);
    try{const ms=await a.thread(p.user_id);thSk.remove();if(VIEW!=="chat"||openPeer!==p.user_id)return;
      if(p.grupo){const miss=[...new Set(ms.map(m=>m.de))].filter(x=>x!==a.uid&&!profsC[x]);if(miss.length)(await prof(miss)).forEach(x=>{profsC[x.user_id]=x});if(VIEW!=="chat"||openPeer!==p.user_id)return} /* quien ya salió del grupo */if(!ms.length)thread.append(E("p",{class:"m-hello muted small"},t(p.grupo?"m.helloG":"m.hello",{n:p.nombre||"@"+p.usuario})));
      ms.forEach(m=>appendMsg(m,true));if(typing[p.user_id])onTyping(p.user_id,true,typing[p.user_id]);await a.read(p.user_id).catch(()=>{});refreshUnread()}catch(e){console.warn(e);thSk.remove();thread.append(E("p",{class:"so-empty muted"},t("so.err")))}}
  /* Vista previa antes de enviar una imagen (con texto opcional) */
  function preview(p,src,inp){sheet(async(s,close)=>{s.append(E("h2",{},t("m.sendImgTo",{n:p.nombre||"@"+p.usuario})));const box=E("div",{class:"m-prevbox"});s.append(box);box.append(E("p",{class:"muted small"},t("so.loading")));
    let img;try{img=await prepImg(src)}catch(e){close();imgErr(e);return}box.innerHTML="";box.append(E("img",{src:img.url,alt:t("m.photo")}));
    const note=E("input",{type:"text",class:"m-note",maxlength:"300",placeholder:t("m.addNote"),value:inp?.value||""}),go=E("button",{class:"btn pri big",type:"button"},t("m.send"));s.append(note,go);
    go.onclick=async()=>{go.disabled=true;try{const m=await A.sendImg(p.user_id,img,note.value.trim().slice(0,300));if(VIEW==="chat"&&openPeer===p.user_id)appendMsg(m);if(inp){inp.value="";inp.oninput?.()}close();navigator.vibrate?.(10)}catch(e){go.disabled=false;console.warn(e);imgErr(e)}}})}
  async function sendTo(p,src,texto){try{const img=await prepImg(src),m=await A.sendImg(p.user_id,img,texto||"");if(VIEW==="chat"&&openPeer===p.user_id)appendMsg(m);return true}catch(e){console.warn(e);imgErr(e);return false}}
  /* API pública: PyMsg.sendImage(blob|dataURL, texto) → dentro de un chat lo manda ahí; si no, pregunta a quién */
  async function sendImage(src,texto,to){if(S().needMe())return false;await start();
    if(to){const p=typeof to==="object"?to:(await prof([to]))[0];return p?sendTo(p,src,texto):false}
    if(VIEW==="chat"&&peer)return sendTo(peer,src,texto);
    let img;try{img=await prepImg(src)}catch(e){imgErr(e);return false}
    share({t:"img",src:img.url,w:img.w,h:img.h},null,{img,texto});return true}
  /* ---------- Elegir amigo / Enviar a ---------- */
  async function friendsList(){await S().start();const fs=await S()._api().profiles(S().friendIds()).catch(()=>[]);await start().catch(()=>{});return[...(A?.groups||[]),...fs]}
  function pickFriend(cb){sheet(async(s,close)=>{s.append(E("h2",{},t("m.new")));const list=E("div",{class:"m-pick"});s.append(list);
    const fs=await friendsList().catch(()=>[]);const ng=window.PyGrupos?.newRow(A,close);if(ng)list.append(ng);if(!fs.length){list.append(E("p",{class:"muted"},t("m.noFriends")),E("a",{class:"btn",href:"#friends"},t("so.nav.search")));return}
    fs.forEach(p=>{const r=E("button",{type:"button",class:"m-row"});r.append(S().ava(p),E("span",{class:"stack0"},E("b",{},p.nombre||"@"+p.usuario),E("span",{class:"note"},p.grupo?t("m.group"):"@"+p.usuario)));r.onclick=()=>{close();setTimeout(()=>cb(p),250)};list.append(r)})})}
  async function share(adj,ext,opt){if(S().needMe())return;await start().catch(()=>{});
    sheet(async(s,close)=>{s.append(E("h2",{},t("m.sendTo")));const prev=adj.t==="img"?E("div",{class:"m-prevbox sm"},E("img",{src:adj.src,alt:t("m.photo")})):attCard(adj);if(prev){if(prev.tagName==="BUTTON")prev.disabled=true;prev.classList.add("prev");s.append(prev)}
      const note=E("input",{type:"text",class:"m-note",maxlength:"300",placeholder:t("m.addNote"),value:opt?.texto||""}),noteRow=E("div",{class:"m-noterow"},note);if(window.PyEmoji)noteRow.append(PyEmoji.button(note,"m-icon"));s.append(noteRow);
      const q=E("input",{type:"search",class:"m-q",placeholder:t("m.search"),"aria-label":t("m.search")});const list=E("div",{class:"m-pick"});s.append(q,list);
      const fs=await friendsList().catch(()=>[]);
      const draw=()=>{list.innerHTML="";const k=q.value.trim().toLowerCase();const xs=fs.filter(p=>!k||(p.usuario+" "+(p.nombre||"")).toLowerCase().includes(k));
        if(!fs.length)list.append(E("p",{class:"muted small"},t("m.noFriends")));
        xs.forEach(p=>{const r=E("div",{class:"m-row"}),b=E("button",{type:"button",class:"btn sm pri"},t("m.send"));r.append(S().ava(p),E("span",{class:"stack0"},E("b",{},p.nombre||"@"+p.usuario),E("span",{class:"note"},p.grupo?t("m.group"):"@"+p.usuario)),b);
          b.onclick=async()=>{b.disabled=true;try{if(adj.t==="img")await A.sendImg(p.user_id,opt.img,note.value.trim().slice(0,300));else await A.send(p.user_id,note.value.trim().slice(0,300),adj);opt?.onDone?.();b.textContent="✓ "+t("m.sent");b.classList.remove("pri");navigator.vibrate?.(10)}catch(e){console.warn(e);b.disabled=false;imgErr(e)}};list.append(r)})};
      q.oninput=draw;draw();
      if(ext?.url){const wa=E("a",{class:"btn m-ext m-wa",href:"https://wa.me/?text="+encodeURIComponent((ext.title?ext.title+" ":"")+ext.url),target:"_blank",rel:"noopener"},"🟢 "+t("m.wa"));s.append(wa)}
      if(ext&&navigator.share){const o=E("button",{type:"button",class:"btn m-ext"},"↗ "+t("m.outside"));o.onclick=()=>{navigator.share(ext).catch(()=>{})};s.append(o)}})}
  /* Botón de mensajes (se puede poner en cualquier cabecera) */
  function dmButton(){const b=E("a",{class:"so-bell so-dm",href:"#msgs","aria-label":t("m.title"),title:t("m.title")});b.innerHTML='<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M21 3 10 14"/><path d="M21 3 14.5 21l-4.5-7-7-4.5z"/></svg>';
    start().then(()=>paintBadges()).catch(()=>{});return b}
  /* «Crear › Nuevo grupo» desde Comunidad: con las tablas de grupos abre el formulario; si no, lleva a Mensajes */
  async function nuevoGrupo(){if(S().needMe())return;await start().catch(()=>{});if(A&&!A.demo&&A.G&&window.PyGrupos)PyGrupos.create(A);else location.hash="#msgs"}
  return{rList,rChat,share,dmButton,start,nuevoGrupo,refresh:refreshUnread,paint:paintBadges,unread:()=>unread,sendImage,repartoCard,_prep:prepImg,LIM:{IMG_IN,IMG_MAX,IMG_SIDE}}})();
