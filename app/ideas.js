"use strict";
/* Seed — Comunidad y constancia, unidas a Tu dinero:
   1) "Lo que opina la comunidad" dentro de cada noticia.
   2) Al anotar una compra: "Contarlo como historia" (solo el nombre, nunca montos).
   3) Racha de constancia con un amigo: meses en que los dos anotaron al menos una compra.
   4) Resumen semanal en el feed: cuántos amigos invirtieron este mes (constancia, nunca ganancia).
   Lo único que se comparte de la constancia son los meses (AAAA-MM) con alguna compra: ver supabase/ideas.sql. */
const PyIdeas=(()=>{
  const E=(tg,a={},...k)=>{const e=document.createElement(tg);for(const x in a)e.setAttribute(x,a[x]);k.forEach(c=>c!=null&&e.append(c));return e};
  const S=()=>typeof PySocial!=="undefined"?PySocial:null;
  const ym=(k=0)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-k);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
  const daysLeft=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth()+1,0).getDate()-d.getDate()};
  const midMonth=()=>new Date().getDate()>=15;
  const first=p=>String(p?.nombre||p?.usuario||"").trim().split(/\s+/)[0]||"@"+(p?.usuario||"");
  const myMonths=()=>new Set(S()?.meses()||[]);
  /* Meses seguidos en que los dos anotaron (cuenta desde este mes o, si aún falta alguien, desde el pasado) */
  function joint(a,b){let k=a.has(ym(0))&&b.has(ym(0))?0:1,n=0;while(n<600&&a.has(ym(k))&&b.has(ym(k))){n++;k++}return n}
  const clip=(x,n)=>{x=String(x||"").replace(/\s+/g," ").trim();return x.length>n?x.slice(0,n-1).trimEnd()+"…":x};

  /* ---------- 1) Lo que opina la comunidad (dentro de la noticia) ---------- */
  function opina(sym,n,close){const c=E("section",{class:"ss-box id-op","aria-busy":"true"});
    const go=()=>{close();setTimeout(()=>goSoc("#tema?"+encodeURIComponent(sym)+"|"+encodeURIComponent(n?.u||"")),180)};
    c.append(E("span",{class:"ss-lbl"},t("id.opT")));const body=E("div",{class:"id-op-b"});body.append(E("p",{class:"note"},t("id.opLoad")));c.append(body);
    const tm=setTimeout(()=>{if(c.getAttribute("aria-busy"))c.remove()},9000);
    S()?.opina(sym).then(r=>{clearTimeout(tm);c.removeAttribute("aria-busy");body.innerHTML="";
      if(!r.posts){body.append(E("p",{class:"id-op-n"},t("id.opNone",{s:lab(sym)})));const b=E("button",{class:"btn sm id-op-all",type:"button"},t("id.opFirst"));b.onclick=go;body.append(b);return}
      body.append(E("p",{class:"id-op-n"},E("b",{},t(r.n===1?"id.opN1":"id.opN",{n:r.n})),document.createTextNode(" "+t("id.opAbout",{s:lab(sym)}))));
      const list=E("div",{class:"id-op-list"});r.top.forEach(({p,prof,nl,nc})=>{const b=E("button",{type:"button",class:"id-op-c"});
        const who=E("span",{class:"id-op-who"});who.append(S().ava({...prof,user_id:null},"sm"),E("b",{},prof.nombre||"@"+prof.usuario),E("span",{class:"note"},S().ago(p.creado)));
        b.append(who,E("span",{class:"id-op-tx"},clip(p.texto,150)));if(nl||nc)b.append(E("span",{class:"note id-op-meta"},[nl?t(nl===1?"id.opR1":"id.opR",{n:nl}):"",nc?t(nc===1?"id.opC1":"id.opC",{n:nc}):""].filter(Boolean).join("  ·  ")));
        b.onclick=go;list.append(b)});body.append(list);
      body.append(E("p",{class:"note"},(r.demo?t("id.opDemo")+" ":"")+t("id.opNot")));
      const all=E("button",{class:"btn sm id-op-all",type:"button"},t("id.opAll")+" ›");all.onclick=go;body.append(all)}).catch(e=>{console.warn(e);clearTimeout(tm);c.remove()});
    return c}

  /* ---------- 2) Contarlo como historia (después de anotar una compra) ---------- */
  function compra(syms){syms=[...new Set(syms||[])].filter(s=>s&&s!=="CASH"&&D.precios[s]);if(!syms.length||store.get("idStNo",false)||!S())return;const P=S();
    /* Solo a quien ya usa Comunidad (tiene perfil): nunca se le crea uno sin querer. En capturas/ejemplo, siempre. */
    P.start().then(()=>{if(!P.getMe()&&!IS_SHOT&&!/[?&]social=demo/.test(location.search))return;setTimeout(()=>{if(!document.querySelector(".sheet-wrap.open"))offer(syms)},750)}).catch(()=>{})}
  function offer(syms){const s0=syms[0],txt=syms.length>1?t("id.stTxt2",{s:lab(s0),n:syms.length-1}):t("id.stTxt",{s:lab(s0)});
    sheet((sh,close)=>{sh.classList.add("id-st");sh.append(E("h2",{},t("id.stQ")),E("p",{class:"muted small"},t("id.stSub")));
      const pv=E("div",{class:"st-prev mood-compre id-st-pv","aria-label":t("id.stPrev")});
      pv.append(E("div",{class:"st-mood"},"🛒"),E("div",{class:"st-kind"},t("s2.m.compre")),E("div",{class:"st-tk"},E("b",{},lab(s0)),E("span",{},nm(s0))),E("p",{class:"st-tx"},txt));const tx=E("input",{class:"so-in id-st-in",maxlength:"120",value:txt,"aria-label":t("id.stEdit")});tx.oninput=()=>{pv.querySelector(".st-tx").textContent=tx.value.trim()||txt};
      const pl=E("p",{class:"note id-st-pl"},t("id.stPrev"));
      const ck=E("input",{type:"checkbox"}),lc=E("label",{class:"check id-st-no"});lc.append(ck,E("span",{},t("id.stNever")));
      const go=E("button",{class:"btn pri big",type:"button"},t("id.stGo")),no=E("button",{class:"btn",type:"button"},t("id.stNo"));
      const keep=()=>{if(ck.checked){store.set("idStNo",true);toast(t("id.stNeverOk"))}};
      no.onclick=()=>{keep();close()};
      go.onclick=async()=>{keep();go.disabled=true;try{const v=tx.value.trim()||txt;if(v!==txt&&!S().okText(v)){toast(t("so.noPromise"));go.disabled=false;return}const ok=await S().quickStory(s0,v);if(ok){close();toast(t("s2.uploaded"))}else go.disabled=false}catch(e){console.warn(e);go.disabled=false;toast(t("so.err"))}};
      const row=E("div",{class:"id-st-acts"});row.append(no,go);
      sh.append(pl,pv,E("label",{class:"lbl id-st-l"},t("id.stEdit")),tx,E("p",{class:"note id-st-aud"},"👁 "+t("id.stWho")),lc,row)})}

  /* ---------- 3) Racha de constancia con un amigo ---------- */
  /* Copia local del amigo elegido (para mostrarla en Tu dinero sin abrir Comunidad) */
  const getPar=()=>store.get("idPar",null),setPar=p=>{store.set("idPar",p);if(VIEW==="home"&&typeof rHome==="function")rHome()};
  async function syncPar(){const a=S()?._api();if(!a||a.ideas===false)return null;const uid=a.uid,rows=await a.parejas();
    const act=rows.find(r=>r.aceptada&&(r.de===uid||r.a===uid)),pend=!act&&rows.find(r=>!r.aceptada&&r.de===uid),inv=rows.filter(r=>!r.aceptada&&r.a===uid);
    const row=act||pend;let cur=getPar();
    if(!row){if(cur)store.set("idPar",null);return{inv,par:null,rows}}
    const fid=row.de===uid?row.a:row.de;const [prof]=await a.profiles([fid]);const [cs]=await a.constancia([fid]);
    const nw={id:fid,usuario:prof?.usuario||"",nombre:prof?.nombre||"",mostrar:prof?.mostrar||{},meses:cs?.meses||[],pend:!act,de:row.de,a:row.a};
    if(JSON.stringify(nw)!==JSON.stringify(cur))store.set("idPar",nw);return{inv,par:nw,rows}}
  function rachaCard(p,where){const mine=myMonths(),fr=new Set(p.meses||[]),n=joint(mine,fr),meI=mine.has(ym(0)),frI=fr.has(ym(0)),nmF=first(p);
    const c=E("section",{class:"card id-racha"+(where==="feed"?" id-in-feed":"")});if(where==="home")c.id="idRacha";
    const avs=E("span",{class:"id-pair","aria-hidden":"true"});avs.append(S().ava({...(S().getMe()||{nombre:t("id.you")}),user_id:null},"sm"),S().ava({...p,user_id:null},"sm"));
    const hd=E("div",{class:"id-r-hd"}),tx=E("div",{class:"stack0"});
    tx.append(E("b",{class:"id-r-t"},p.pend?t("id.rPend",{n:nmF}):n>0?t(n===1?"id.rN1":"id.rN",{n}):t("id.r0")),E("span",{class:"note"},p.pend?t("id.rPendS"):t("id.rWith",{n:p.nombre||"@"+p.usuario})));
    hd.append(E("span",{class:"id-fire","aria-hidden":"true"},p.pend?"⏳":n>0?"🔥":"🌱"),tx,avs);c.append(hd);
    if(!p.pend){const st=E("div",{class:"id-r-st"});const chip=(ok,who)=>E("span",{class:"id-chip"+(ok?" ok":"")},(ok?"✓ ":"○ ")+who);
      st.append(E("span",{class:"note"},t("id.rMonth")),chip(meI,t("id.you")),chip(frI,nmF));c.append(st);
      let msg=null,act=null;
      if(meI&&frI)msg=t("id.rBoth");
      else if(midMonth()&&!meI){msg=t("id.remMe",{d:daysLeft(),n:nmF});act=E("a",{class:"btn sm pri",href:"#portfolio"},t("id.addBuy"))}
      else if(midMonth()&&!frI){msg=t("id.remFr",{n:nmF});if(p.usuario){act=E("button",{class:"btn sm",type:"button"},"👋 "+t("id.hello"));act.onclick=e=>{e.stopPropagation();goSoc("#chat?"+encodeURIComponent(p.usuario))}}}
      else msg=t("id.rRule");
      const m=E("p",{class:"id-r-msg"+(midMonth()&&!(meI&&frI)?" rem":"")},msg);c.append(m);if(act){const r=E("div",{class:"id-r-acts"});r.append(act);c.append(r)}}
    const more=E("button",{class:"id-r-more",type:"button"},t("id.rOpts"));more.onclick=e=>{e.stopPropagation();rachaSheet()};c.append(more);
    return c}
  /* En Tu dinero (Inicio): solo si ya eligió a alguien */
  function home(){const p=getPar();if(!p||!S())return null;const c=rachaCard(p,"home");c.classList.add("a-side");
    if(!p.pend&&midMonth()&&!myMonths().has(ym(0))&&store.get("idRem","")!==ym(0)){store.set("idRem",ym(0));setTimeout(()=>toast(t("id.remToast",{n:first(p)})),1200)}
    if(!home.busy&&S()._api()){home.busy=true;syncPar().catch(()=>{}).finally(()=>setTimeout(()=>home.busy=false,6e4))}
    return c}
  async function pick(){const P=S();await P.start();if(P.needMe())return;const a=P._api(),ids=P.friendIds();const ps=ids.length?await a.profiles(ids):[];const cur=getPar();
    sheet((sh,close)=>{sh.classList.add("id-pick");sh.append(E("h2",{},t("id.pickT")),E("p",{class:"muted small"},t("id.pickS")));
      if(!ps.length){sh.append(E("p",{class:"so-empty muted"},t("id.pickNone")),E("a",{class:"btn pri",href:"#friends"},t("so.findT")));return}
      const list=E("div",{class:"id-pick-l"});ps.sort((x,y)=>String(x.nombre||x.usuario).localeCompare(String(y.nombre||y.usuario))).forEach(p=>{const b=E("button",{type:"button",class:"id-pick-r","aria-pressed":String(cur?.id===p.user_id)});
        b.append(P.ava(p,"sm"),E("span",{class:"stack0"},E("b",{},p.nombre||"@"+p.usuario),E("span",{class:"note"},"@"+p.usuario)),E("span",{class:"id-pick-go","aria-hidden":"true"},cur?.id===p.user_id?"✓":"›"));
        b.onclick=async()=>{if(cur?.id===p.user_id){close();return}list.querySelectorAll("button").forEach(x=>x.disabled=true);
          try{if(cur)await a.parDrop(cur.de,cur.a);await a.parInvite(p.user_id);const r=await syncPar();close();toast(r?.par&&!r.par.pend?t("id.pickOk",{n:first(p)}):t("id.pickWait",{n:first(p)}));if(VIEW==="social")P.rFeed(true);else if(VIEW==="home")rHome()}
          catch(e){console.warn(e);toast(t("so.err"));list.querySelectorAll("button").forEach(x=>x.disabled=false)}};list.append(b)});
      sh.append(list,E("p",{class:"note"},"🔒 "+t("id.priv")))})}
  function rachaSheet(){const p=getPar();if(!p){pick();return}
    sheet((sh,close)=>{sh.classList.add("id-rs");sh.append(E("h2",{},t("id.rT")),E("p",{class:"muted small"},t("id.rHow",{n:first(p)})),E("p",{class:"note"},"🔒 "+t("id.priv")));
      const ch=E("button",{class:"btn",type:"button"},t("id.rChange"));ch.onclick=()=>{close();setTimeout(pick,260)};
      const end=E("button",{class:"btn ghost",type:"button"},t("id.rEnd"));end.onclick=()=>confirmBtn(end,async()=>{try{const a=(await S().start(),S()._api());await a.parDrop(p.de,p.a);store.set("idPar",null);close();toast(t("id.rEnded"));if(VIEW==="social")S().rFeed(true);else route()}catch(e){toast(t("so.err"))}});
      const r=E("div",{class:"id-r-acts"});r.append(ch,end);sh.append(r)})}

  /* ---------- 4) En el feed: invitaciones, la racha y el resumen semanal ---------- */
  const weekKey=()=>{const d=new Date(),j=new Date(d.getFullYear(),0,1),w=Math.ceil(((d-j)/864e5+j.getDay()+1)/7);return d.getFullYear()+"-"+w};
  async function feed(v,box){const P=S(),a=P?._api();if(!a||(!a.demo&&!P.getMe()))return;const ids=P.friendIds();
    const [sp,cons]=await Promise.all([syncPar().catch(()=>null),ids.length?a.constancia(ids).catch(()=>[]):[]]);if(!v.isConnected||VIEW!=="social")return;
    v.querySelectorAll(".id-feedc").forEach(x=>x.remove());const top=E("div",{class:"id-feedc"});
    /* Invitaciones a racha (si no tengo una activa) */
    if(sp&&!(sp.par&&!sp.par.pend)&&sp.inv.length){const r=sp.inv[0],[pf]=await a.profiles([r.de]);if(pf&&v.isConnected){const c=E("section",{class:"card id-inv"});
      c.append(E("div",{class:"id-r-hd"},E("span",{class:"id-fire","aria-hidden":"true"},"🤝"),E("div",{class:"stack0"},E("b",{},t("id.invT",{n:pf.nombre||"@"+pf.usuario})),E("span",{class:"note"},t("id.invS"))),P.ava(pf,"sm")));
      const ok=E("button",{class:"btn sm pri",type:"button"},t("id.invOk")),no=E("button",{class:"btn sm",type:"button"},t("id.invNo"));
      ok.onclick=async()=>{ok.disabled=no.disabled=true;try{const cur=getPar();if(cur)await a.parDrop(cur.de,cur.a);await a.parAccept(r.de);await syncPar();toast(t("id.pickOk",{n:first(pf)}));P.rFeed(true)}catch(e){toast(t("so.err"));ok.disabled=no.disabled=false}};
      no.onclick=async()=>{ok.disabled=no.disabled=true;try{await a.parDrop(r.de,r.a);c.remove()}catch(e){toast(t("so.err"));ok.disabled=no.disabled=false}};
      const rw=E("div",{class:"id-r-acts"});rw.append(no,ok);c.append(rw);top.append(c)}}
    if(sp?.par)top.append(rachaCard(sp.par,"feed"));
    if(top.children.length)box.before(top);
    /* Resumen semanal: amigos que anotaron una compra este mes (una vez por semana, hasta cerrarlo) */
    const wk=weekKey(),seen=store.get("idWkSeen",null);if(store.get("idWk","")===wk)return;if(!seen||seen.k!==wk)store.set("idWkSeen",{k:wk,at:Date.now()});else if(Date.now()-seen.at>864e5)return;
    const did=cons.filter(c=>(c.meses||[]).includes(ym(0))).map(c=>c.user_id);if(!did.length)return;
    const profs=await a.profiles(did.slice(0,4)).catch(()=>[]),me0=myMonths().has(ym(0)),c=E("section",{class:"card id-wk"});if(!v.isConnected)return;
    const st=E("span",{class:"id-stack","aria-hidden":"true"});profs.forEach(p=>st.append(P.ava(p,"sm")));
    const x=E("button",{class:"ob x id-wk-x",type:"button","aria-label":t("ad.close")},"✕");x.onclick=()=>{store.set("idWk",wk);c.remove();toast(t("id.wkBye"))};
    const wt=t(me0?(did.length===1?"id.wkYes1":"id.wkYes"):(did.length===1?"id.wkQ1":"id.wkQ"),{n:did.length});
    c.append(E("div",{class:"id-r-hd"},st,E("div",{class:"stack0"},E("span",{class:"lbl"},"📅 "+t("id.wkL")),E("b",{class:"id-wk-t"},wt)),x),E("p",{class:"note"},t("id.wkS")));
    const rw=E("div",{class:"id-r-acts"});
    if(!me0){const b=E("a",{class:"btn sm pri",href:"#portfolio"},t("id.addBuy"));b.onclick=()=>store.set("idWk",wk);rw.append(b)}
    if(!getPar()){const b=E("button",{class:"btn sm",type:"button"},"🔥 "+t("id.wkPair"));b.onclick=()=>pick();rw.append(b)}
    if(rw.children.length)c.append(rw);
    const fp=box.querySelector(".so-post");if(fp)fp.after(c);else box.prepend(c)}

  return{opina,compra,home,feed,pick,rachaSheet,_joint:joint}})();
window.PyIdeas=PyIdeas;

Object.assign(TXT,{
"id.opT":["💬 Lo que opina la comunidad","💬 What the community thinks","💬 O que a comunidade acha","💬 Ce qu’en pense la communauté","💬 Was die Community denkt"],
"id.opLoad":["Buscando lo que dicen…","Looking at what people say…","Procurando o que dizem…","On regarde ce qui se dit…","Wir schauen, was gesagt wird…"],
"id.opN":["{n} personas","{n} people","{n} pessoas","{n} personnes","{n} Personen"],
"id.opN1":["1 persona","1 person","1 pessoa","1 personne","1 Person"],
"id.opAbout":["hablaron de {s} en Comunidad. Lo más útil:","talked about {s} in Community. Most helpful:","falaram de {s} na Comunidade. O mais útil:","ont parlé de {s} dans la Communauté. Le plus utile :","haben in der Community über {s} gesprochen. Am hilfreichsten:"],
"id.opNone":["Nadie ha comentado sobre {s} todavía.","Nobody has talked about {s} yet.","Ninguém comentou sobre {s} ainda.","Personne n’a encore parlé de {s}.","Noch niemand hat über {s} gesprochen."],
"id.opFirst":["Ser la primera persona en comentar","Be the first to comment","Seja a primeira pessoa a comentar","Soyez la première personne à commenter","Als Erste·r kommentieren"],
"id.opAll":["Ver todo en Comunidad","See all in Community","Ver tudo na Comunidade","Tout voir dans la Communauté","Alles in der Community ansehen"],
"id.opDemo":["Son personas de ejemplo: así se verá cuando tus amigos comenten.","These are sample people: this is how it looks when your friends comment.","São pessoas de exemplo: é assim que fica quando seus amigos comentarem.","Ce sont des personnes d’exemple : voilà ce que ça donne quand vos amis commentent.","Das sind Beispielpersonen: So sieht es aus, wenn deine Freunde kommentieren."],
"id.stQ":["¿Lo cuentas como historia?","Share it as a story?","Contar como história?","La partager en story ?","Als Story teilen?"],
"id.stSub":["Tus amigos de Comunidad lo ven durante 24 horas. Solo se ve qué sumaste: nunca cuánto pusiste ni cuánto ganas.","Your Community friends see it for 24 hours. Only what you added shows: never how much you put in or how much you earn.","Seus amigos da Comunidade veem por 24 horas. Só aparece o que você somou: nunca quanto colocou nem quanto ganha.","Vos amis de la Communauté la voient 24 heures. On voit seulement ce que vous avez ajouté : jamais combien vous avez mis ni combien vous gagnez.","Deine Community-Freunde sehen sie 24 Stunden lang. Man sieht nur, was du hinzugefügt hast – nie wie viel du eingezahlt hast oder verdienst."],
"id.stTxt":["Sumé {s} a mi plan 🌱","Added {s} to my plan 🌱","Somei {s} ao meu plano 🌱","J’ai ajouté {s} à mon plan 🌱","{s} zu meinem Plan hinzugefügt 🌱"],
"id.stTxt2":["Sumé {s} y {n} más a mi plan 🌱","Added {s} and {n} more to my plan 🌱","Somei {s} e mais {n} ao meu plano 🌱","J’ai ajouté {s} et {n} autres à mon plan 🌱","{s} und {n} weitere zu meinem Plan hinzugefügt 🌱"],
"id.stPrev":["Así se verá:","This is how it will look:","Vai ficar assim:","Voici ce que ça donnera :","So wird es aussehen:"],
"id.stWho":["Lo ven solo tus amigos. Sin montos.","Only your friends see it. No amounts.","Só seus amigos veem. Sem valores.","Seuls vos amis la voient. Sans montants.","Nur deine Freunde sehen sie. Ohne Beträge."],
"id.stNever":["No volver a preguntar","Don’t ask again","Não perguntar de novo","Ne plus demander","Nicht mehr fragen"],
"id.stNeverOk":["Listo, no te lo volvemos a preguntar.","Done, we won’t ask again.","Pronto, não perguntamos mais.","C’est noté, on ne vous le demandera plus.","Alles klar, wir fragen nicht mehr."],
"id.stGo":["Contarlo como historia","Share as a story","Contar como história","La partager en story","Als Story teilen"],
"id.stNo":["Ahora no","Not now","Agora não","Pas maintenant","Jetzt nicht"],
"id.you":["Tú","You","Você","Vous","Du"],
"id.rN":["Racha de {n} meses juntos","{n}-month streak together","Sequência de {n} meses juntos","Série de {n} mois ensemble","{n} Monate Serie zusammen"],
"id.rN1":["Racha de 1 mes juntos","1-month streak together","Sequência de 1 mês juntos","Série d’1 mois ensemble","1 Monat Serie zusammen"],
"id.r0":["Su racha empieza este mes","Your streak starts this month","A sequência de vocês começa este mês","Votre série commence ce mois-ci","Eure Serie beginnt diesen Monat"],
"id.rWith":["con {n}","with {n}","com {n}","avec {n}","mit {n}"],
"id.rPend":["Esperando a {n}","Waiting for {n}","Esperando {n}","En attente de {n}","Warten auf {n}"],
"id.rPendS":["La racha empieza cuando acepte tu invitación.","The streak starts when they accept your invite.","A sequência começa quando aceitar o convite.","La série commence quand l’invitation est acceptée.","Die Serie beginnt, sobald die Einladung angenommen ist."],
"id.rMonth":["Este mes:","This month:","Este mês:","Ce mois-ci :","Diesen Monat:"],
"id.rBoth":["Los dos ya anotaron una compra este mes. ¡Racha a salvo! 🙌","You both logged a buy this month. Streak safe! 🙌","Os dois já anotaram uma compra este mês. Sequência garantida! 🙌","Vous avez tous les deux noté un achat ce mois-ci. Série sauvée ! 🙌","Ihr habt beide diesen Monat einen Kauf eingetragen. Serie sicher! 🙌"],
"id.rRule":["Cuenta cada mes en que los dos anotan al menos una compra, del monto que sea.","Each month counts when you both log at least one buy, of any size.","Conta cada mês em que os dois anotam pelo menos uma compra, de qualquer valor.","Chaque mois compte si vous notez tous les deux au moins un achat, de n’importe quel montant.","Jeder Monat zählt, in dem ihr beide mindestens einen Kauf eintragt, egal wie groß."],
"id.remMe":["Quedan {d} días del mes. Anota tu compra, aunque sea pequeña, y siguen juntos con {n} 💪","{d} days left this month. Log your buy, even a small one, and keep going with {n} 💪","Faltam {d} dias no mês. Anote sua compra, mesmo pequena, e sigam juntos com {n} 💪","Il reste {d} jours ce mois-ci. Notez votre achat, même petit, et continuez avec {n} 💪","Noch {d} Tage diesen Monat. Trag deinen Kauf ein, auch einen kleinen, und macht weiter mit {n} 💪"],
"id.remFr":["A {n} le falta anotar la de este mes. ¿Le mandas un saludo?","{n} hasn’t logged this month’s yet. Send a hello?","{n} ainda não anotou a deste mês. Manda um oi?","{n} n’a pas encore noté celui de ce mois. Un petit coucou ?","{n} hat diesen Monat noch nichts eingetragen. Hallo sagen?"],
"id.remToast":["A mitad de mes: tu racha con {n} espera tu compra de este mes 🌱","Mid-month: your streak with {n} is waiting for this month’s buy 🌱","Metade do mês: sua sequência com {n} espera a compra deste mês 🌱","Mi-mois : votre série avec {n} attend l’achat de ce mois 🌱","Monatsmitte: Deine Serie mit {n} wartet auf den Kauf dieses Monats 🌱"],
"id.addBuy":["Anotar mi compra","Log my purchase","Anotar minha compra","Noter mon achat","Meinen Kauf eintragen"],
"id.hello":["Mandar saludo","Say hello","Mandar um oi","Dire bonjour","Hallo sagen"],
"id.rOpts":["Cambiar o terminar la racha","Change or end the streak","Trocar ou encerrar a sequência","Changer ou arrêter la série","Serie ändern oder beenden"],
"id.opR":["{n} reacciones","{n} reactions","{n} reações","{n} réactions","{n} Reaktionen"],
"id.opR1":["1 reacción","1 reaction","1 reação","1 réaction","1 Reaktion"],
"id.opC":["{n} comentarios","{n} comments","{n} comentários","{n} commentaires","{n} Kommentare"],
"id.opC1":["1 comentario","1 comment","1 comentário","1 commentaire","1 Kommentar"],
"id.opNot":["Son opiniones de personas como tú, no consejos de inversión.","These are opinions from people like you, not investment advice.","São opiniões de pessoas como você, não conselhos de investimento.","Ce sont des avis de personnes comme vous, pas des conseils d’investissement.","Das sind Meinungen von Menschen wie dir, keine Anlageberatung."],
"id.stEdit":["Tu texto (puedes cambiarlo)","Your text (you can change it)","Seu texto (pode mudar)","Votre texte (modifiable)","Dein Text (änderbar)"],
"id.wkBye":["Listo. La próxima semana te mostramos el nuevo resumen.","Done. We’ll show next week’s recap.","Pronto. Na próxima semana mostramos o novo resumo.","C’est noté. On vous montrera le résumé de la semaine prochaine.","Erledigt. Nächste Woche zeigen wir den neuen Rückblick."],
"id.rT":["Racha de constancia","Consistency streak","Sequência de constância","Série de régularité","Beständigkeits-Serie"],
"id.rHow":["Tú y {n} ven lo mismo: cuántos meses seguidos los dos anotaron al menos una compra. A mitad de mes les recordamos, con calma, si falta alguien.","You and {n} see the same thing: how many months in a row you both logged at least one buy. Mid-month we gently remind you if someone is missing.","Você e {n} veem o mesmo: quantos meses seguidos os dois anotaram pelo menos uma compra. Na metade do mês lembramos, com calma, se faltar alguém.","Vous et {n} voyez la même chose : combien de mois d’affilée vous avez tous deux noté au moins un achat. À la mi-mois, un petit rappel si quelqu’un manque.","Du und {n} seht dasselbe: wie viele Monate in Folge ihr beide mindestens einen Kauf eingetragen habt. Zur Monatsmitte erinnern wir sanft, falls jemand fehlt."],
"id.priv":["Nunca se ven montos ni ganancias: solo si anotaron una compra ese mes.","No amounts or gains are ever shown: only whether you logged a buy that month.","Nunca aparecem valores nem ganhos: só se anotaram uma compra no mês.","Jamais de montants ni de gains : seulement si un achat a été noté ce mois-là.","Nie Beträge oder Gewinne: nur, ob in dem Monat ein Kauf eingetragen wurde."],
"id.rChange":["Cambiar de amigo","Change friend","Trocar de amigo","Changer d’ami","Freund wechseln"],
"id.rEnd":["Terminar la racha","End the streak","Encerrar a sequência","Arrêter la série","Serie beenden"],
"id.rEnded":["Racha terminada.","Streak ended.","Sequência encerrada.","Série arrêtée.","Serie beendet."],
"id.pickT":["Racha con un amigo","Streak with a friend","Sequência com um amigo","Série avec un ami","Serie mit einem Freund"],
"id.pickS":["Elige a una persona. Los dos verán «Racha de N meses juntos» si cada mes ambos anotan al menos una compra.","Pick one person. You’ll both see “N-month streak together” if you both log at least one buy each month.","Escolha uma pessoa. Os dois verão «Sequência de N meses juntos» se cada mês ambos anotarem pelo menos uma compra.","Choisissez une personne. Vous verrez tous les deux « Série de N mois ensemble » si chaque mois vous notez au moins un achat.","Wähle eine Person. Ihr seht beide „N Monate Serie zusammen“, wenn ihr jeden Monat mindestens einen Kauf eintragt."],
"id.pickNone":["Primero agrega a un amigo en Comunidad.","First add a friend in Community.","Primeiro adicione um amigo na Comunidade.","Ajoutez d’abord un ami dans la Communauté.","Füge zuerst einen Freund in der Community hinzu."],
"id.pickOk":["¡Listo! Ahora tú y {n} tienen una racha juntos 🔥","Done! You and {n} now share a streak 🔥","Pronto! Agora você e {n} têm uma sequência juntos 🔥","C’est fait ! Vous et {n} avez une série ensemble 🔥","Fertig! Du und {n} habt jetzt eine gemeinsame Serie 🔥"],
"id.pickWait":["Le avisamos a {n}. La racha empieza cuando acepte.","We let {n} know. The streak starts when they accept.","Avisamos {n}. A sequência começa quando aceitar.","On a prévenu {n}. La série commence quand l’invitation est acceptée.","Wir haben {n} Bescheid gegeben. Die Serie beginnt nach der Zusage."],
"id.invT":["{n} te invita a una racha juntos","{n} invites you to a streak together","{n} te convida para uma sequência juntos","{n} vous invite à une série ensemble","{n} lädt dich zu einer gemeinsamen Serie ein"],
"id.invS":["Cuenta los meses en que los dos anotan una compra. Sin montos.","Counts the months you both log a buy. No amounts.","Conta os meses em que os dois anotam uma compra. Sem valores.","Compte les mois où vous notez tous deux un achat. Sans montants.","Zählt die Monate, in denen ihr beide einen Kauf eintragt. Ohne Beträge."],
"id.invOk":["Aceptar","Accept","Aceitar","Accepter","Annehmen"],
"id.invNo":["Ahora no","Not now","Agora não","Pas maintenant","Jetzt nicht"],
"id.wkL":["Resumen de la semana","This week’s recap","Resumo da semana","Résumé de la semaine","Wochenrückblick"],
"id.wkQ":["{n} amigos invirtieron este mes, ¿y tú?","{n} friends invested this month. What about you?","{n} amigos investiram este mês. E você?","{n} amis ont investi ce mois-ci. Et vous ?","{n} Freunde haben diesen Monat investiert. Und du?"],
"id.wkQ1":["1 amigo invirtió este mes, ¿y tú?","1 friend invested this month. What about you?","1 amigo investiu este mês. E você?","1 ami a investi ce mois-ci. Et vous ?","1 Freund hat diesen Monat investiert. Und du?"],
"id.wkYes":["{n} amigos y tú invirtieron este mes 🌱","You and {n} friends invested this month 🌱","{n} amigos e você investiram este mês 🌱","{n} amis et vous avez investi ce mois-ci 🌱","{n} Freunde und du habt diesen Monat investiert 🌱"],
"id.wkYes1":["1 amigo y tú invirtieron este mes 🌱","You and 1 friend invested this month 🌱","1 amigo e você investiram este mês 🌱","1 ami et vous avez investi ce mois-ci 🌱","1 Freund und du habt diesen Monat investiert 🌱"],
"id.wkS":["Cuenta quién anotó al menos una compra. Nunca cuánto ni cuánto ganó.","Counts who logged at least one buy. Never how much or how much they earned.","Conta quem anotou pelo menos uma compra. Nunca quanto nem quanto ganhou.","Compte qui a noté au moins un achat. Jamais combien ni combien c’a rapporté.","Zählt, wer mindestens einen Kauf eingetragen hat. Nie wie viel oder wie viel Gewinn."],
"id.wkPair":["Racha con un amigo","Streak with a friend","Sequência com um amigo","Série avec un ami","Serie mit einem Freund"]
});
