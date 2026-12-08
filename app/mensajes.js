"use strict";
/* Proyecto Py — Mensajes: chats 1 a 1 entre amigos, y "Enviar a un amigo" para publicaciones, noticias y empresas.
   Adjuntos (sin montos): {t:"post",id,u,x,s} · {t:"news",h,f,u,k} · {t:"asset",s}.
   En la base: tabla social_mensajes (supabase/social.sql §15). Sin cuenta o sin la tabla: chats de ejemplo guardados en el teléfono. */
window.PyMsg=(()=>{
  const E=(tag,attrs,...kids)=>{const x=el(tag,attrs||{});kids.forEach(k=>{if(k!=null&&k!=="")x.append(k)});return x};
  const S=()=>PySocial,MLIM=1000;let A=null,starting=null,unread=0,sub=null,openPeer=null;
  /* ---------- API real ---------- */
  function real(sb,uid){const T=()=>sb.from("social_mensajes"),ok=r=>{if(r.error)throw r.error;return r.data};
    return{demo:false,uid,
      check:async()=>{const r=await T().select("id").limit(1);if(r.error)throw r.error},
      list:async()=>ok(await T().select("*").or(`de.eq.${uid},a.eq.${uid}`).order("creado",{ascending:false}).limit(400)),
      thread:async p=>ok(await T().select("*").or(`and(de.eq.${uid},a.eq.${p}),and(de.eq.${p},a.eq.${uid})`).order("creado",{ascending:true}).limit(300)),
      send:async(p,texto,adjunto)=>ok(await T().insert({de:uid,a:p,texto:texto||"",adjunto:adjunto||null}).select().single()),
      read:async p=>{await T().update({leido:new Date().toISOString()}).eq("de",p).eq("a",uid).is("leido",null)},
      unread:async()=>{const r=await T().select("id",{count:"exact",head:true}).eq("a",uid).is("leido",null);return r.count||0},
      del:async id=>{ok(await T().delete().eq("id",id).eq("de",uid))},
      listen:cb=>{try{sub=sb.channel("py-dm-"+uid).on("postgres_changes",{event:"INSERT",schema:"public",table:"social_mensajes",filter:`a=eq.${uid}`},x=>cb(x.new)).subscribe()}catch(e){console.warn(e)}}}}
  /* ---------- Ejemplo (en el teléfono) ---------- */
  function demo(uid){const H=h=>new Date(Date.now()-h*36e5).toISOString();let st=store.get("socMsgs",null);
    if(!st){st={n:10,m:[{id:"d1",de:"u1",a:uid,texto:"¡Hola! Vi que empezaste con VOO 🙌 ¿Cada cuánto vas a meterle?",creado:H(26),leido:H(25)},
      {id:"d2",de:uid,a:"u1",texto:"Cada mes, poquito. ¿Tú también?",creado:H(25),leido:H(24)},
      {id:"d3",de:"u1",a:uid,texto:"Sí, el mismo día siempre. Mira esto:",creado:H(3),leido:null},
      {id:"d4",de:"u1",a:uid,texto:"",adjunto:{t:"asset",s:"VOO"},creado:H(3),leido:null},
      {id:"d5",de:"u2",a:uid,texto:"Lo aburrido funciona 😄",creado:H(30),leido:H(29)}]};store.set("socMsgs",st)}
    const save=()=>{st.m=st.m.slice(-400);store.set("socMsgs",st)},w=x=>new Promise(r=>setTimeout(()=>r(x),90));let cb=null;
    const REPLY=["¡Gracias! Lo miro 👀","Uy, interesante 🤔","Jajaja sí","Qué buen dato, gracias 🙌","Lo voy a leer con calma","👏👏"];
    return{demo:true,uid,check:async()=>{},
      list:async()=>w([...st.m].sort((x,y)=>y.creado.localeCompare(x.creado))),
      thread:async p=>w(st.m.filter(m=>(m.de===uid&&m.a===p)||(m.de===p&&m.a===uid))),
      send:async(p,texto,adjunto)=>{const m={id:"m"+(++st.n),de:uid,a:p,texto:texto||"",adjunto:adjunto||null,creado:new Date().toISOString(),leido:null};st.m.push(m);save();
        if(/^u\d$/.test(p))setTimeout(()=>{const r={id:"m"+(++st.n),de:p,a:uid,texto:REPLY[st.n%REPLY.length],creado:new Date().toISOString(),leido:null};m.leido=r.creado;st.m.push(r);save();cb?.(r)},1800+Math.random()*1500);return w(m)},
      read:async p=>{st.m.forEach(m=>{if(m.de===p&&m.a===uid&&!m.leido)m.leido=new Date().toISOString()});save()},
      unread:async()=>st.m.filter(m=>m.a===uid&&!m.leido).length,
      del:async id=>{st.m=st.m.filter(m=>m.id!==id);save()},
      listen:f=>{cb=f}}}
  async function start(){if(A)return A;if(starting)return starting;
    starting=(async()=>{const sa=await S().start();if(!sa.demo){const c=window.PyCuenta?.cliente?.();const r=real(c.sb,sa.uid);try{await r.check();A=r}catch(e){console.warn("mensajes: falta la tabla, uso ejemplo",e?.message)}}
      if(!A)A=demo(sa.uid);A.listen(onNew);refreshUnread();return A})();return starting}
  async function refreshUnread(){try{unread=await A.unread()}catch(e){unread=0}paintBadges()}
  function paintBadges(){document.querySelectorAll(".so-dm").forEach(b=>{b.querySelector(".so-badge")?.remove();if(unread)b.append(E("span",{class:"so-badge"},String(Math.min(unread,99))))})}
  async function onNew(m){if(VIEW==="chat"&&openPeer===m.de){appendMsg(m);A.read(m.de).catch(()=>{});return}
    unread++;paintBadges();const p=(await S()._api().profiles([m.de]).catch(()=>[]))[0];navigator.vibrate?.(10);
    toast("💬 "+(p?.nombre||"@"+(p?.usuario||"?"))+": "+(m.texto||t("m.att")).slice(0,60));if(VIEW==="msgs")rList()}
  /* ---------- Piezas ---------- */
  const time=d=>new Date(d).toLocaleTimeString(loc(),{hour:"numeric",minute:"2-digit"});
  const dayLbl=d=>{const x=new Date(d),n=new Date(),y=new Date(n-864e5);return x.toDateString()===n.toDateString()?t("m.today"):x.toDateString()===y.toDateString()?t("m.yday"):x.toLocaleDateString(loc(),{day:"numeric",month:"short"})};
  function attCard(a){if(!a)return null;const c=E("button",{type:"button",class:"m-att"});
    if(a.t==="asset"&&D.precios[a.s]){const p=D.precios[a.s];c.classList.add(p.cambio>=0?"up":"dn");c.append(E("span",{class:"m-att-k"},t("m.k.asset")),E("b",{},lab(a.s)),E("span",{class:"note"},nm(a.s)),E("span",{class:"m-att-v num"},pctf(p.cambio)+" "+t("so.today")));
      c.onclick=()=>{location.hash="#market?"+encodeURIComponent(a.s)}}
    else if(a.t==="news"){c.classList.add("news");c.append(E("span",{class:"m-att-k"},"📰 "+t("m.k.news")+(a.f?" · "+a.f:"")),E("b",{class:"m-att-h"},a.h||""));
      c.onclick=()=>{const n=(typeof NEWS!=="undefined"&&NEWS?.temas?Object.entries(NEWS.temas).flatMap(([k,l])=>l.map(z=>({...z,k}))):[]).find(z=>z.u===a.u);if(n&&typeof newsSheet==="function")newsSheet(n);else if(/^https?:\/\//.test(a.u||""))open(a.u,"_blank","noopener")}}
    else if(a.t==="post"){c.classList.add("post");c.append(E("span",{class:"m-att-k"},"✍️ "+t("m.k.post",{u:"@"+(a.u||"?")})),E("span",{class:"m-att-h"},"«"+String(a.x||"").slice(0,140)+"»"));
      if(a.s&&D.precios[a.s])c.append(E("span",{class:"note"},lab(a.s)+" · "+pctf(D.precios[a.s].cambio)+" "+t("so.today")));c.onclick=()=>{location.hash="#u?"+encodeURIComponent(a.u||"")}}
    else if(window.PyAtt?.[a.t]){if(!window.PyAtt[a.t](a,c))return null} /* otros módulos agregan tipos (p. ej. "sim" en escenarios.js) */
    else return null;return c}
  /* ---------- Lista de chats ---------- */
  async function rList(){const v=$("v-msgs");v.innerHTML="";const hd=E("div",{class:"m-hd"});const bk=E("a",{class:"co-back",href:"#social"},E("span",{"aria-hidden":"true"},"‹")," "+t("so.nav.comm"));
    hd.append(bk,E("h1",{},t("m.title")));v.append(hd);await S().start();if(VIEW!=="msgs")return;if(S().needMe()){return}
    const nw=E("button",{class:"btn pri m-new",type:"button"},"✏️ "+t("m.new"));nw.onclick=()=>pickFriend(p=>{location.hash="#chat?"+encodeURIComponent(p.usuario)});v.append(nw);
    const box=E("div",{class:"m-list"});v.append(box);box.append(E("div",{class:"so-skel"},E("div",{class:"sk-post"},E("i",{class:"sk-a"}),E("i",{class:"sk-l"}))));
    try{const a=await start(),ms=await a.list(),by=new Map();ms.forEach(m=>{const p=m.de===a.uid?m.a:m.de;if(!by.has(p))by.set(p,{last:m,n:0});if(m.a===a.uid&&!m.leido)by.get(p).n++});
      const profs=Object.fromEntries((await S()._api().profiles([...by.keys()])).map(p=>[p.user_id,p]));box.innerHTML="";
      if(!by.size){box.append(E("div",{class:"so-empty"},E("div",{class:"so-onbart","aria-hidden":"true"},"💬"),E("b",{},t("m.emptyT")),E("p",{class:"muted small"},t("m.emptyS"))));return}
      by.forEach((c,uid)=>{const p=profs[uid];if(!p)return;const r=E("a",{class:"m-row"+(c.n?" new":""),href:"#chat?"+encodeURIComponent(p.usuario)}),tx=E("span",{class:"stack0"});
        const prev=(c.last.de===a.uid?t("m.you")+": ":"")+(c.last.texto||t("m.att"));tx.append(E("b",{},p.nombre||"@"+p.usuario),E("span",{class:"note m-prev"},prev));
        r.append(S().ava(p),tx,E("span",{class:"m-meta"},E("span",{class:"note"},S().ago(c.last.creado)),c.n?E("span",{class:"so-badge"},String(c.n)):""));box.append(r)})}
    catch(e){console.warn(e);box.innerHTML="";box.append(E("p",{class:"so-empty muted"},t("so.err")))}}
  /* ---------- Conversación ---------- */
  let thread=null,lastDay="";
  function appendMsg(m,quiet){if(!thread)return;const a=A,mine=m.de===a.uid,d=dayLbl(m.creado);if(d!==lastDay){lastDay=d;thread.append(E("div",{class:"m-day"},d))}
    const b=E("div",{class:"m-b"+(mine?" mine":"")});const att=attCard(m.adjunto);if(att)b.append(att);if(m.texto)b.append(E("p",{class:"m-tx"},m.texto));
    b.append(E("span",{class:"m-time"},time(m.creado)+(mine&&m.leido?" · "+t("m.seen"):"")));
    if(mine){b.oncontextmenu=e=>{e.preventDefault();sheet((s,close)=>{const x=E("button",{type:"button",class:"btn"},"🗑 "+t("m.del"));x.onclick=async()=>{await a.del(m.id).catch(()=>{});b.remove();close()};s.append(E("h2",{},t("m.msg")),x)})}}
    thread.append(b);if(!quiet){b.animate([{opacity:0,transform:"translateY(10px) scale(.96)"},{opacity:1,transform:"none"}],{duration:220,easing:"ease-out"})}
    requestAnimationFrame(()=>scrollTo({top:document.body.scrollHeight,behavior:quiet?"auto":"smooth"}))}
  async function rChat(){const v=$("v-chat");v.innerHTML="";thread=null;lastDay="";const usuario=safeDec(ROUTE_ARG||"");await S().start();if(VIEW!=="chat")return;if(S().needMe())return;
    const a=await start(),p=(await S()._api().byUser(usuario).catch(()=>null));if(!p){v.append(E("p",{class:"so-empty muted"},t("so.err")));return}openPeer=p.user_id;
    const hd=E("div",{class:"m-chathd"}),bk=E("a",{class:"m-bk",href:"#msgs","aria-label":t("m.title")},"‹"),who=E("a",{class:"m-who",href:"#u?"+encodeURIComponent(p.usuario)});
    who.append(S().ava(p,"sm"),E("span",{class:"stack0"},E("b",{},p.nombre||"@"+p.usuario),E("span",{class:"note"},"@"+p.usuario)));hd.append(bk,who);v.append(hd);
    thread=E("div",{class:"m-thread"});v.append(thread);
    const friend=S().friendIds().includes(p.user_id);
    const form=E("form",{class:"m-form"}),inp=E("textarea",{rows:"1",maxlength:String(MLIM),placeholder:t(friend?"m.ph":"m.onlyFriends"),"aria-label":t("m.ph")}),go=E("button",{class:"m-send",type:"submit","aria-label":t("m.send"),disabled:""},"➤");
    if(!friend)inp.disabled=true;
    inp.oninput=()=>{go.disabled=!inp.value.trim();inp.style.height="auto";inp.style.height=Math.min(inp.scrollHeight,120)+"px"};
    inp.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&matchMedia("(pointer:fine)").matches){e.preventDefault();form.requestSubmit()}};
    form.onsubmit=async e=>{e.preventDefault();const x=inp.value.trim().slice(0,MLIM);if(!x)return;inp.value="";inp.oninput();try{appendMsg(await a.send(p.user_id,x,null))}catch(er){console.warn(er);inp.value=x;inp.oninput();toast(t(/minuto/.test(er?.message||"")?"m.slow":"so.err"))}};
    form.append(inp,go);v.append(form);
    try{const ms=await a.thread(p.user_id);if(VIEW!=="chat"||openPeer!==p.user_id)return;if(!ms.length)thread.append(E("p",{class:"m-hello muted small"},t("m.hello",{n:p.nombre||"@"+p.usuario})));
      ms.forEach(m=>appendMsg(m,true));await a.read(p.user_id).catch(()=>{});refreshUnread()}catch(e){console.warn(e);thread.append(E("p",{class:"so-empty muted"},t("so.err")))}}
  /* ---------- Elegir amigo / Enviar a ---------- */
  async function friendsList(){const a=await S().start();return S()._api().profiles(S().friendIds())}
  function pickFriend(cb){sheet(async(s,close)=>{s.append(E("h2",{},t("m.new")));const list=E("div",{class:"m-pick"});s.append(list);
    const fs=await friendsList().catch(()=>[]);if(!fs.length){list.append(E("p",{class:"muted"},t("m.noFriends")),E("a",{class:"btn",href:"#friends"},t("so.nav.search")));return}
    fs.forEach(p=>{const r=E("button",{type:"button",class:"m-row"});r.append(S().ava(p),E("span",{class:"stack0"},E("b",{},p.nombre||"@"+p.usuario),E("span",{class:"note"},"@"+p.usuario)));r.onclick=()=>{close();setTimeout(()=>cb(p),250)};list.append(r)})})}
  async function share(adj,ext){if(S().needMe())return;await start().catch(()=>{});
    sheet(async(s,close)=>{s.append(E("h2",{},t("m.sendTo")));const prev=attCard(adj);if(prev){prev.disabled=true;prev.classList.add("prev");s.append(prev)}
      const note=E("input",{type:"text",class:"m-note",maxlength:"300",placeholder:t("m.addNote")});s.append(note);
      const q=E("input",{type:"search",class:"m-q",placeholder:t("m.search")});const list=E("div",{class:"m-pick"});s.append(q,list);
      const fs=await friendsList().catch(()=>[]);
      const draw=()=>{list.innerHTML="";const k=q.value.trim().toLowerCase();const xs=fs.filter(p=>!k||(p.usuario+" "+(p.nombre||"")).toLowerCase().includes(k));
        if(!fs.length)list.append(E("p",{class:"muted small"},t("m.noFriends")));
        xs.forEach(p=>{const r=E("div",{class:"m-row"}),b=E("button",{type:"button",class:"btn sm pri"},t("m.send"));r.append(S().ava(p),E("span",{class:"stack0"},E("b",{},p.nombre||"@"+p.usuario),E("span",{class:"note"},"@"+p.usuario)),b);
          b.onclick=async()=>{b.disabled=true;try{await A.send(p.user_id,note.value.trim().slice(0,300),adj);b.textContent="✓ "+t("m.sent");b.classList.remove("pri");navigator.vibrate?.(10)}catch(e){console.warn(e);b.disabled=false;toast(t("so.err"))}};list.append(r)})};
      q.oninput=draw;draw();
      if(ext?.url){const wa=E("a",{class:"btn m-ext m-wa",href:"https://wa.me/?text="+encodeURIComponent((ext.title?ext.title+" ":"")+ext.url),target:"_blank",rel:"noopener"},"🟢 "+t("m.wa"));s.append(wa)}
      if(ext&&navigator.share){const o=E("button",{type:"button",class:"btn m-ext"},"↗ "+t("m.outside"));o.onclick=()=>{navigator.share(ext).catch(()=>{})};s.append(o)}})}
  /* Botón de mensajes para la cabecera de Comunidad */
  function dmButton(){const b=E("a",{class:"so-bell so-dm",href:"#msgs","aria-label":t("m.title"),title:t("m.title")});b.innerHTML='<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M21 3 10 14"/><path d="M21 3 14.5 21l-4.5-7-7-4.5z"/></svg>';
    start().then(()=>paintBadges()).catch(()=>{});return b}
  return{rList,rChat,share,dmButton,start,refresh:refreshUnread}})();
