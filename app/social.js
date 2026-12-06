"use strict";
/* Proyecto Py — Comunidad: perfil, amigos, cartera compartida y publicaciones cortas.
   Quién ve qué (lo hace cumplir la base, ver supabase/social.sql):
     público/amigo → reparto en % y ganancia en %; amigo cercano → además los montos; bloqueado → nada.
   Sin la base lista (o en ?shot=1 / ?social=demo) funciona con personas de EJEMPLO, marcadas como tales. */
const PySocial=(()=>{
  /* el() con varios hijos (texto o nodos) */
  const el=(tg,a={},...k)=>{const e=document.createElement(tg);for(const x in a)e.setAttribute(x,a[x]);k.forEach(c=>c!=null&&e.append(c));return e};
  const LIM=500,SOC_VIEWS=new Set(["social","friends","me","u"]);
  let api=null,me=null,rel={amigos:{},dan:{},entrantes:new Set(),salientes:new Set()},cache={},feedTab=store.get("socTab","friends");
  const ini=n=>(String(n||"?").trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("")||"?").toUpperCase();
  const ava=(p,cls="")=>el("span",{class:"so-ava "+cls,"aria-hidden":"true"},ini(p?.nombre||p?.usuario));
  const ago=d=>{const s=(Date.now()-new Date(d))/1e3,rt=new Intl.RelativeTimeFormat(loc(),{numeric:"auto",style:"short"});
    return s<60?t("so.now"):s<3600?rt.format(-Math.round(s/60),"minute"):s<86400?rt.format(-Math.round(s/3600),"hour"):s<604800?rt.format(-Math.round(s/86400),"day"):new Date(d).toLocaleDateString(loc(),{day:"numeric",month:"short"})};
  const plain=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const cleanQ=q=>plain(q).replace(/[^a-z0-9_ ]/g,"").trim().slice(0,30);
  const validUser=u=>/^[a-z0-9_]{3,20}$/.test(u);

  /* ---------- Lo que se comparte de mi cartera (calculado aquí, nunca el resto de datos) ---------- */
  function snapshot(){const P=D.precios,by={},cost={},val={};let tot=0;
    holdings.forEach(h=>{const p=P[h.s];if(!p)return;const v=h.q*p.precio;by[h.s]=(by[h.s]||0)+v;tot+=v;if(h.px>0){cost[h.s]=(cost[h.s]||0)+h.q*h.px;val[h.s]=(val[h.s]||0)+v}});
    const cashT=cash.reduce((a,c)=>a+cashUSD(c),0),all=tot+cashT;if(!(all>0))return{pesos:[],montos:[],total:0,ganancia:null};
    const pesos=Object.entries(by).map(([s,v])=>({s,p:+(v/all*100).toFixed(1),g:cost[s]?+((val[s]/cost[s]-1)*100).toFixed(1):null}));
    if(cashT>0)pesos.push({s:"CASH",p:+(cashT/all*100).toFixed(1),g:null});pesos.sort((a,b)=>b.p-a.p);
    const c=Object.values(cost).reduce((a,b)=>a+b,0),v=Object.values(val).reduce((a,b)=>a+b,0);
    return{pesos,montos:[...Object.entries(by).map(([s,v])=>({s,v:+v.toFixed(2)})),...(cashT>0?[{s:"CASH",v:+cashT.toFixed(2)}]:[])],total:+all.toFixed(2),ganancia:c>0?+((v/c-1)*100).toFixed(1):null}}

  /* ---------- Acceso a datos: Supabase real ---------- */
  function realApi(sb,uid){const T=n=>sb.from(n),ok=r=>{if(r.error)throw r.error;return r.data};
    return{demo:false,uid,
      me:async()=>ok(await T("social_perfiles").select("*").eq("user_id",uid).maybeSingle()),
      saveMe:async p=>ok(await T("social_perfiles").upsert({...p,user_id:uid,actualizado:new Date().toISOString()}).select().single()),
      profiles:async ids=>ids.length?ok(await T("social_perfiles").select("user_id,usuario,nombre,bio,publico,mostrar").in("user_id",ids)):[],
      byUser:async u=>ok(await T("social_perfiles").select("user_id,usuario,nombre,bio,publico,mostrar").eq("usuario",u).maybeSingle()),
      search:async q=>{q=cleanQ(q);if(q.length<2)return[];return ok(await T("social_perfiles").select("user_id,usuario,nombre,bio,publico").or(`usuario.ilike.%${q.replace(/ /g,"_")}%,nombre.ilike.%${q}%`).neq("user_id",uid).limit(20))},
      discover:async()=>ok(await T("social_perfiles").select("user_id,usuario,nombre,bio,publico").eq("publico",true).neq("user_id",uid).order("actualizado",{ascending:false}).limit(20)),
      rel:async()=>{const [a,s]=await Promise.all([T("social_amigos").select("de,a,nivel").or(`de.eq.${uid},a.eq.${uid}`),T("social_solicitudes").select("de,a").or(`de.eq.${uid},a.eq.${uid}`)]);return{amigos:ok(a),sol:ok(s)}},
      request:async id=>{ok(await T("social_solicitudes").insert({de:uid,a:id}))},
      accept:async id=>{ok(await sb.rpc("social_aceptar",{otro:id}))},
      dropReq:async(de,a)=>{ok(await T("social_solicitudes").delete().eq("de",de).eq("a",a))},
      setLevel:async(id,nivel)=>{ok(await T("social_amigos").update({nivel}).eq("de",uid).eq("a",id))},
      unfriend:async id=>{ok(await sb.rpc("social_quitar",{otro:id}))},
      block:async id=>{ok(await sb.rpc("social_bloquear",{otro:id}))},
      blocks:async()=>ok(await T("social_bloqueos").select("bloqueado").eq("quien",uid)).map(r=>r.bloqueado),
      unblock:async id=>{ok(await T("social_bloqueos").delete().eq("quien",uid).eq("bloqueado",id))},
      report:async o=>{ok(await T("social_reportes").insert({quien:uid,...o}))},
      cartera:async id=>ok(await T("social_cartera").select("pesos,ganancia,actualizado").eq("user_id",id).maybeSingle()),
      montos:async id=>ok(await T("social_montos").select("montos,total").eq("user_id",id).maybeSingle()),
      publish:async s=>{const now=new Date().toISOString();ok(await T("social_cartera").upsert({user_id:uid,pesos:s.pesos,ganancia:s.ganancia,actualizado:now}));ok(await T("social_montos").upsert({user_id:uid,montos:s.montos,total:s.total,actualizado:now}))},
      posts:async ids=>{let q=T("social_posts").select("id,user_id,texto,simbolo,creado").order("creado",{ascending:false}).limit(60);if(ids)q=q.in("user_id",ids);return ok(await q)},
      likes:async pids=>pids.length?ok(await T("social_likes").select("post_id,user_id").in("post_id",pids)):[],
      like:async(pid,on)=>{ok(on?await T("social_likes").upsert({post_id:pid,user_id:uid}):await T("social_likes").delete().eq("post_id",pid).eq("user_id",uid))},
      post:async(texto,simbolo)=>ok(await T("social_posts").insert({user_id:uid,texto,simbolo:simbolo||null}).select().single()),
      delPost:async id=>{ok(await T("social_posts").delete().eq("id",id).eq("user_id",uid))}}}

  /* ---------- Acceso a datos: personas de EJEMPLO (sin base o para probar) ---------- */
  function demoApi(){const uid="yo",H=d=>new Date(Date.now()-d*36e5).toISOString();
    const P=[["u1","valen_invierte","Valentina Ríos","Ingeniera. Invierto cada mes lo mismo y aprendo en el camino.",true],["u2","andres_dca","Andrés Mejía","Lo aburrido funciona: S&P 500 y paciencia.",false],
      ["u3","caro_cripto","Carolina Paz","Cripto con cabeza fría. Nunca más de lo que puedo perder.",true],["u4","juanes_ahorra","Juan Esteban","Empezando con poquito.",false],["u5","mafe_tech","María Fernanda","Tecnología a largo plazo.",true]]
      .map(([user_id,usuario,nombre,bio,publico])=>({user_id,usuario,nombre,bio,publico,mostrar:{reparto:true,ganancia:true}}));
    const C={u1:[["VOO",45,38.2],["NVDA",25,310.4],["BTC-USD",15,121.5],["CASH",15,null]],u2:[["VOO",70,22.1],["QQQ",20,30.8],["CASH",10,null]],u3:[["BTC-USD",40,85.3],["ETH-USD",30,-12.4],["SOL-USD",15,44.0],["CASH",15,null]],
      u4:[["VOO",100,4.2]],u5:[["NVDA",30,95.0],["MSFT",25,41.7],["AAPL",20,18.3],["GOOGL",15,27.9],["AMZN",10,-3.1]]},TOT={u1:6200,u2:2400,u3:3100,u4:180,u5:8900};
    const st=store.get("socDemo",null)||{amigos:[["u1","yo","cercano"],["yo","u1","amigo"],["u2","yo","amigo"],["yo","u2","amigo"]],sol:[["u4","yo"]],posts:[],likes:[],blocks:[]};
    const save=()=>store.set("socDemo",st);
    const base=[["u1","Compré Nvidia en 2023 sin saber mucho. Hoy va +310 %, pero aprendí que fue más suerte que análisis: ya es el 25 % de mi cartera y eso me preocupa.","NVDA",5],
      ["u2","Llevo 2 años metiendo lo mismo cada mes en el S&P 500. Lo que más me sirvió fue no mirar el precio todos los días.","VOO",20],
      ["u3","El día que Ethereum bajó 12 % no vendí. Me recordé por qué lo compré y que solo es el 30 % de lo que tengo.","ETH-USD",30],
      ["u5","Leí el último informe de Microsoft: la nube creció de nuevo. Lo anoté en mis notas antes de decidir nada.","MSFT",50],
      ["u1","Consejo que me dieron y me sirvió: primero un fondo de emergencia, después invertir.",null,80]].map(([user_id,texto,simbolo,h],i)=>({id:"d"+i,user_id,texto,simbolo,creado:H(h)}));
    const blocked=id=>st.blocks.includes(id);
    const nivel=id=>id===uid?"yo":blocked(id)?null:(st.amigos.find(r=>r[0]===id&&r[1]===uid)?.[2])||(P.find(p=>p.user_id===id)?.publico?"publico":null);
    const w=x=>new Promise(r=>setTimeout(()=>r(x),120));
    return{demo:true,uid,
      me:async()=>w(store.get("socMe",null)),saveMe:async p=>{if(P.some(x=>x.usuario===p.usuario))throw{code:"23505"};const m={...p,user_id:uid};store.set("socMe",m);return w(m)},
      profiles:async ids=>w(P.filter(p=>ids.includes(p.user_id)&&!blocked(p.user_id))),byUser:async u=>w(P.find(p=>p.usuario===u&&!blocked(p.user_id))||null),
      search:async q=>{q=cleanQ(q);return w(q.length<2?[]:P.filter(p=>!blocked(p.user_id)&&(p.usuario.includes(q.replace(/ /g,"_"))||plain(p.nombre).includes(q))))},
      discover:async()=>w(P.filter(p=>p.publico&&!blocked(p.user_id))),
      rel:async()=>w({amigos:st.amigos.map(([de,a,nivel])=>({de,a,nivel})),sol:st.sol.map(([de,a])=>({de,a}))}),
      request:async id=>{if(!st.sol.some(s=>s[0]===uid&&s[1]===id))st.sol.push([uid,id]);save();return w()},
      accept:async id=>{st.sol=st.sol.filter(s=>!(s[0]===id&&s[1]===uid));st.amigos.push([uid,id,"amigo"],[id,uid,"amigo"]);save();return w()},
      dropReq:async(de,a)=>{st.sol=st.sol.filter(s=>!(s[0]===de&&s[1]===a));save();return w()},
      setLevel:async(id,nv)=>{const r=st.amigos.find(r=>r[0]===uid&&r[1]===id);if(r)r[2]=nv;save();return w()},
      unfriend:async id=>{st.amigos=st.amigos.filter(r=>!((r[0]===uid&&r[1]===id)||(r[0]===id&&r[1]===uid)));save();return w()},
      block:async id=>{st.amigos=st.amigos.filter(r=>!(r.includes(id)));st.sol=st.sol.filter(s=>!s.includes(id));st.blocks.push(id);save();return w()},
      blocks:async()=>w(st.blocks),unblock:async id=>{st.blocks=st.blocks.filter(x=>x!==id);save();return w()},
      report:async()=>w(),
      cartera:async id=>{if(id===uid){const s=snapshot();return w({pesos:s.pesos,ganancia:s.ganancia})}if(!nivel(id))return w(null);
        const pesos=(C[id]||[]).filter(([s])=>s==="CASH"||D.precios[s]).map(([s,p,g])=>({s,p,g}));const gp=pesos.filter(x=>x.g!=null),sw=gp.reduce((a,x)=>a+x.p,0);return w({pesos,ganancia:sw?+(gp.reduce((a,x)=>a+x.p*x.g,0)/sw).toFixed(1):null,actualizado:new Date(Date.now()-3*36e5).toISOString()})},
      montos:async id=>{if(id===uid){const s=snapshot();return w({montos:s.montos,total:s.total})}if(!["yo","cercano"].includes(nivel(id)))return w(null);
        return w({montos:(C[id]||[]).map(([s,p])=>({s,v:+(TOT[id]*p/100).toFixed(2)})),total:TOT[id]})},
      publish:async()=>w(),
      posts:async ids=>w([...st.posts,...base].filter(p=>nivel(p.user_id)&&(!ids||ids.includes(p.user_id))).sort((a,b)=>b.creado.localeCompare(a.creado))),
      likes:async pids=>w([...st.likes.map(([post_id,user_id])=>({post_id,user_id})),{post_id:"d0",user_id:"u2"},{post_id:"d0",user_id:"u3"},{post_id:"d1",user_id:"u1"}].filter(l=>pids.includes(l.post_id))),
      like:async(pid,on)=>{st.likes=st.likes.filter(l=>!(l[0]===pid&&l[1]===uid));if(on)st.likes.push([pid,uid]);save();return w()},
      post:async(texto,simbolo)=>{const p={id:"m"+Date.now(),user_id:uid,texto,simbolo:simbolo||null,creado:new Date().toISOString()};st.posts.unshift(p);save();return w(p)},
      delPost:async id=>{st.posts=st.posts.filter(p=>p.id!==id);save();return w()},
      _nivel:nivel}}

  /* ---------- Arranque perezoso: solo cuando la persona entra a Comunidad ---------- */
  let starting=null;
  async function start(){
    /* si entró con ejemplo y luego inició sesión, se cambia a la base real */
    if(api?.demo&&!IS_SHOT&&!/[?&]social=demo/.test(location.search)&&window.PyCuenta?.cliente?.()?.user&&!start.tried){start.tried=true;api=null;starting=null}
    if(api)return api;if(starting)return starting;
    starting=(async()=>{const forceDemo=IS_SHOT||/[?&]social=demo/.test(location.search),c=window.PyCuenta?.cliente?.();
      if(!forceDemo&&c?.sb&&c.user){const r=realApi(c.sb,c.user.id);try{me=await r.me();api=r}catch(e){console.warn("comunidad: base sin tablas, uso ejemplo",e?.message)}}
      if(!api){api=demoApi();me=await api.me()}await loadRel();
      if(!api.demo&&me&&Date.now()-store.get("socPubAt",0)>36e5){store.set("socPubAt",Date.now());api.publish(snapshot()).catch(()=>{})}return api})();
    return starting}
  async function loadRel(){const r=await api.rel(),uid=api.uid;rel={amigos:{},dan:{},entrantes:new Set(),salientes:new Set()};
    r.amigos.forEach(x=>{if(x.de===uid)rel.amigos[x.a]=x.nivel;else rel.dan[x.de]=x.nivel});r.sol.forEach(x=>{if(x.a===uid)rel.entrantes.add(x.de);else rel.salientes.add(x.a)});badge()}
  const friendIds=()=>Object.keys(rel.amigos);
  function badge(){const n=rel.entrantes.size;document.querySelectorAll('a[data-v="friends"],a[data-v="x-comm"]').forEach(a=>{a.querySelector(".so-badge")?.remove();if(n)a.append(el("span",{class:"so-badge","aria-label":t("so.reqN",{n})},String(n)))})}
  /* Mi cartera compartida se actualiza sola (si tengo perfil), con calma para no escribir en cada clic */
  let pubT=null;function changed(){if(!api||api.demo||!me)return;clearTimeout(pubT);pubT=setTimeout(()=>api.publish(snapshot()).catch(()=>{}),4000)}

  /* ---------- Piezas ---------- */
  const shell=id=>{const v=$("v-"+id);v.innerHTML="";return v};
  const loading=v=>v.append(el("div",{class:"so-load muted small"},t("so.loading")));
  function demoNote(v){if(!api?.demo)return;v.append(el("p",{class:"so-demo small"},t("so.demo")))}
  function errBox(v,e){console.warn(e);v.append(el("p",{class:"card pad small muted"},t("so.err")))}
  const lvlTxt=n=>t({yo:"so.lv.yo",cercano:"so.lv.close",amigo:"so.lv.friend",publico:"so.lv.public"}[n]||"so.lv.none");
  function relBtn(p,after){const id=p.user_id,b=el("button",{class:"btn sm",type:"button"});
    const set=()=>{b.className="btn sm";b.disabled=false;
      if(rel.amigos[id]){b.textContent=t("so.friendsBtn")+" ▾";b.onclick=()=>friendMenu(p,after)}
      else if(rel.entrantes.has(id)){b.classList.add("pri");b.textContent=t("so.accept");b.onclick=async()=>{b.disabled=true;await api.accept(id);await loadRel();toast(t("so.nowFriends",{n:p.nombre||p.usuario}));set();after?.()}}
      else if(rel.salientes.has(id)){b.textContent=t("so.sent");b.onclick=async()=>{b.disabled=true;await api.dropReq(api.uid,id);rel.salientes.delete(id);toast(t("so.canceled"));set()}}
      else{b.classList.add("pri");b.textContent=t("so.add");b.onclick=async()=>{if(!me){toast(t("so.needProfile"));location.hash="#me";return}b.disabled=true;
        try{await api.request(id);rel.salientes.add(id);toast(t("so.reqSent"))}catch(e){toast(t("so.err"))}set()}}};
    set();return b}
  function friendMenu(p,after){const id=p.user_id;sheet((s,close)=>{s.append(el("h2",{},p.nombre||"@"+p.usuario),el("p",{class:"small muted"},t("so.lvAsk")));
    const seg=el("div",{class:"so-levels"});[["amigo","so.lv.friendS","so.lv.friendD"],["cercano","so.lv.closeS","so.lv.closeD"]].forEach(([k,l,d])=>{
      const o=el("button",{type:"button",class:"so-level","aria-pressed":String(rel.amigos[id]===k)});o.append(el("b",{},t(l)),el("span",{class:"note"},t(d)));
      o.onclick=async()=>{await api.setLevel(id,k);rel.amigos[id]=k;toast(t("t.saved"));close();after?.()};seg.append(o)});
    const rm=el("button",{class:"btn",type:"button"},t("so.unfriend"));rm.onclick=e=>confirmBtn(e.currentTarget,async()=>{await api.unfriend(id);await loadRel();close();toast(t("so.removed"));after?.()});
    const bl=el("button",{class:"btn ghost",type:"button"},t("so.block"));bl.onclick=e=>confirmBtn(e.currentTarget,async()=>{await doBlock(p);close()});
    s.append(seg,el("div",{class:"row wrap so-actions"},rm,bl))})}
  async function doBlock(p){await api.block(p.user_id);const bl=store.get("socBlk",{});bl[p.user_id]=p.usuario;store.set("socBlk",bl);await loadRel();toast(t("so.blocked"));if(VIEW==="friends")rFriends();else location.hash="#friends"}
  function moreSheet(p){sheet((s,close)=>{s.append(el("h2",{},p.nombre||"@"+p.usuario));const box=el("div",{class:"stack"});
    const r=el("button",{class:"btn",type:"button"},t("so.report"));r.onclick=()=>{close();setTimeout(()=>reportSheet({usuario:p.user_id}),350)};
    const b=el("button",{class:"btn",type:"button"},t("so.block"));b.onclick=e=>confirmBtn(e.currentTarget,async()=>{close();await doBlock(p)});box.append(r,b);s.append(box)})}
  function reportSheet(o){sheet((s,close)=>{s.append(el("h2",{},t("so.report")),el("p",{class:"small muted"},t("so.reportS")));
    const box=el("div",{class:"stack"});["so.r.scam","so.r.spam","so.r.abuse","so.r.other"].forEach(k=>{const b=el("button",{class:"btn",type:"button"},t(k));
      b.onclick=async()=>{try{await api.report({...o,motivo:t(k)})}catch(e){}close();toast(t("so.reported"))};box.append(b)});s.append(box)})}

  /* Tarjeta de una publicación */
  function postCard(p,prof,likes){const mine=p.user_id===api.uid,c=el("article",{class:"so-post card"}),hd=el("div",{class:"so-ph"});
    const who=el("a",{class:"so-who",href:mine?"#me":"#u?"+encodeURIComponent(prof?.usuario||"")});who.append(ava(prof),el("span",{class:"stack0"},el("b",{},prof?.nombre||"@"+(prof?.usuario||"?")),el("span",{class:"so-meta note"},el("span",{class:"so-handle"},"@"+(prof?.usuario||"?")),el("span",{class:"so-time"}," · "+ago(p.creado)))));
    const more=el("button",{class:"ob so-more",type:"button","aria-label":t("so.opts")},"···");
    more.onclick=()=>{if(mine)confirmBtn(more,async()=>{await api.delPost(p.id);c.remove();toast(t("t.deleted"))});else reportSheet({usuario:p.user_id,post_id:/^\d+$/.test(String(p.id))?p.id:null})};
    hd.append(who,more);const tx=el("p",{class:"so-text"});tx.textContent=p.texto;c.append(hd,tx);
    const ft=el("div",{class:"so-pf"});if(p.simbolo&&D.precios[p.simbolo]){const pc=D.precios[p.simbolo];
      const a=el("a",{class:"so-sym",href:"#market?"+encodeURIComponent(p.simbolo)});a.append(el("b",{},lab(p.simbolo)),el("span",{class:"num "+(pc.cambio>=0?"up":"dn")},t("so.today")+" "+pctf(pc.cambio)));ft.append(a)}
    const L=likes.filter(l=>l.post_id===p.id),on=L.some(l=>l.user_id===api.uid),lk=el("button",{class:"so-like",type:"button","aria-pressed":String(on)});
    const draw=(n,o)=>{lk.textContent=t("so.useful")+(n?" · "+n:"");lk.setAttribute("aria-pressed",String(o))};let n=L.length,o=on;draw(n,o);
    let busy=false;lk.onclick=async()=>{if(!me){toast(t("so.needProfile"));location.hash="#me";return}if(busy)return;busy=true;o=!o;n+=o?1:-1;draw(n,o);try{await api.like(p.id,o)}catch(e){o=!o;n+=o?1:-1;draw(n,o)}busy=false};ft.append(lk);c.append(ft);return c}
  async function postList(box,ids,emptyKey,ads){box.innerHTML="";loading(box);
    try{const ps=await api.posts(ids),uids=[...new Set(ps.map(p=>p.user_id))],[profs,likes]=await Promise.all([api.profiles(uids.filter(u=>u!==api.uid)),api.likes(ps.map(p=>p.id))]);
      const by=Object.fromEntries(profs.map(p=>[p.user_id,p]));if(me)by[api.uid]=me;box.innerHTML="";
      if(!ps.length){box.append(el("p",{class:"so-empty muted"},t(emptyKey)));return}ps.forEach((p,i)=>{box.append(postCard(p,by[p.user_id],likes));if(ads&&i===2&&window.PyAnuncios)box.append(PyAnuncios.espacio("normal"))})}
    catch(e){box.innerHTML="";errBox(box,e)}}

  /* Escribir una publicación */
  function compose(after){if(!me){toast(t("so.needProfile"));location.hash="#me";return}
    sheet((s,close)=>{s.append(el("h2",{},t("so.newPost")));const ta=el("textarea",{class:"so-ta",maxlength:String(LIM),rows:"5",placeholder:t("so.postPh")}),cnt=el("span",{class:"note num"},"0 / "+LIM);
      const sel=el("select",{class:"so-symsel"});sel.append(el("option",{value:""},t("so.noSym")));mySyms().forEach(x=>sel.append(el("option",{value:x},lab(x)+" · "+nm(x))));
      const go=el("button",{class:"btn pri",type:"button",disabled:""},t("so.publish"));
      ta.oninput=()=>{const n=ta.value.trim().length;cnt.textContent=ta.value.length+" / "+LIM;go.disabled=!n};
      go.onclick=async()=>{const tx=ta.value.trim();if(!tx||go.disabled)return;if(/(garant|asegurad|seguro que (sube|gan)|sin (riesgo|p[ée]rdida)|no risk|risk[- ]free|sem (risco|perda)|sans risque|ohne risiko|risikofrei|x10|gana(r|s)? seguro|duplica(r|mos)? tu|whats ?app|telegram|wa\.me|t\.me\/|\+?\d[\d .-]{8,}\d)/i.test(plain(tx))){toast(t("so.noPromise"));return}
        go.disabled=true;try{await api.post(tx.slice(0,LIM),sel.value);close();toast(t("so.posted"));after?.()}catch(e){go.disabled=false;toast(t("so.err"))}};
      const lb=el("label",{class:"lbl"},t("so.symQ"));s.append(ta,el("div",{class:"row between"},el("span",{class:"note"},t("so.rules")),cnt),lb,sel,go);setTimeout(()=>ta.focus(),300)})}

  /* Reparto de una persona (lo que yo puedo ver) */
  function holdingsBox(c,m,nivel){const box=el("div",{class:"card pad so-hold"});
    box.append(el("div",{class:"row between"},el("h3",{},t("so.portfolio")),el("span",{class:"note"},lvlTxt(nivel))));
    if(!c||!c.pesos?.length){box.append(el("p",{class:"muted small"},t(c?"so.noHold":"so.private")));return box}
    const mv=Object.fromEntries((m?.montos||[]).map(x=>[x.s,x.v])),best=c.pesos.filter(x=>x.g!=null).sort((a,b)=>b.g-a.g)[0];
    const yo=nivel==="yo",K=k=>t(yo&&TXT[k+"Me"]?k+"Me":k);
    if(m?.total!=null)box.append(el("div",{class:"so-total num"},money(m.total*fxNow())));
    if(c.ganancia!=null)box.append(el("div",{class:"note"},K("so.gainAll")+" ",el("b",{class:"num "+(c.ganancia>=0?"up":"dn")},pctf(c.ganancia))));
    const list=el("div",{class:"so-rows"});c.pesos.forEach(x=>{const cash=x.s==="CASH",r=el(cash?"div":"a",{class:"so-row",...(cash?{}:{href:"#market?"+encodeURIComponent(x.s)})});
      const bar=el("span",{class:"so-bar"});bar.style.setProperty("--w",Math.max(2,Math.min(100,x.p))+"%");
      const nmEl=el("span",{class:"stack0"},el("b",{},cash?t("so.cash"):lab(x.s)),el("span",{class:"note"},cash?"":nm(x.s)));
      const right=el("span",{class:"r stack0"},el("b",{class:"num"},fix(x.p,1)+" %"));if(mv[x.s]!=null)right.append(el("span",{class:"note num"},money(mv[x.s]*fxNow())));
      const g=x.g!=null?el("span",{class:"num so-g "+(x.g>=0?"up":"dn")},pctf(x.g)):el("span",{class:"so-g"});r.append(nmEl,bar,g,right);list.append(r)});box.append(list);
    if(best&&best.g>=20)box.append(el("a",{class:"so-best",href:"#market?"+encodeURIComponent(best.s)},t(yo?"so.bestMe":"so.best",{s:lab(best.s),g:pctf(best.g)})));
    if(c.actualizado&&!yo)box.append(el("p",{class:"note"},t("so.updated",{x:ago(c.actualizado)})));box.append(el("p",{class:"note so-disc"},K("so.disc")));return box}

  /* Cabecera de perfil */
  function profHead(p,isMe,after){const h=el("div",{class:"so-head"}),tx=el("div",{class:"stack0"});
    tx.append(el("h1",{},p.nombre||"@"+p.usuario),el("span",{class:"note"},"@"+p.usuario+" · "+t(p.publico?"so.public":"so.privateP")));if(p.bio)tx.append(el("p",{class:"so-bio"},p.bio));
    h.append(ava(p,"big"),tx);const act=el("div",{class:"row so-hact"});
    if(isMe){const ed=el("button",{class:"btn sm",type:"button"},t("so.edit"));ed.onclick=()=>editMe(after);act.append(ed)}
    else{act.append(relBtn(p,after));const mo=el("button",{class:"btn sm ghost",type:"button","aria-label":t("so.opts")},"···");mo.onclick=()=>moreSheet(p);act.append(mo)}
    if(!isMe&&rel.amigos[p.user_id])h.append(el("p",{class:"note so-rel"},t("so.youShowL",{l:t(rel.amigos[p.user_id]==="cercano"?"so.lvShowClose":"so.lvShowFriend")})));
    h.append(act);return h}

  /* ---------- Vistas ---------- */
  async function rFeed(){const v=shell("social");v.append(el("div",{class:"sh"},el("h1",{},t("so.title")),el("p",{class:"muted small"},t("so.sub"))));loading(v);
    try{await start()}catch(e){v.lastChild.remove();errBox(v,e);return}v.lastChild.remove();demoNote(v);
    if(!me)v.append(onbCard());
    else{const cp=el("button",{class:"so-compose",type:"button"});cp.append(ava(me),el("span",{class:"muted"},t("so.postPh")));cp.onclick=()=>compose(rFeed);v.append(cp)}
    const seg=el("div",{class:"seg so-seg",role:"tablist"});[["friends","so.tabFriends"],["discover","so.tabDiscover"]].forEach(([k,l])=>{const b=el("button",{type:"button","aria-pressed":String(feedTab===k)},t(l));
      b.onclick=()=>{feedTab=k;store.set("socTab",k);rFeed()};seg.append(b)});v.append(seg);
    if(feedTab==="discover"){const ppl=el("div",{class:"so-people"});v.append(el("h3",{class:"so-h"},t("so.people")),ppl);
      api.discover().then(ps=>{ps.filter(p=>!rel.amigos[p.user_id]).slice(0,8).forEach(p=>ppl.append(personChip(p)));if(!ppl.children.length)ppl.previousSibling.remove()}).catch(()=>{})}
    const box=el("div",{class:"so-feed"});v.append(box);
    await postList(box,feedTab==="friends"?[api.uid,...friendIds()]:null,feedTab==="friends"?"so.emptyFriends":"so.emptyAll",true)}
  function personChip(p){const a=el("a",{class:"so-chip card",href:"#u?"+encodeURIComponent(p.usuario)});a.append(ava(p),el("b",{},p.nombre||p.usuario),el("span",{class:"note"},"@"+p.usuario));return a}
  function personRow(p,extra){const r=el("div",{class:"so-prow"}),a=el("a",{class:"so-who",href:"#u?"+encodeURIComponent(p.usuario)});
    a.append(ava(p),el("span",{class:"stack0"},el("b",{},p.nombre||"@"+p.usuario),el("span",{class:"note"},"@"+p.usuario)));r.append(a);extra.forEach(x=>r.append(x));return r}

  async function rFriends(){const v=shell("friends");v.append(el("div",{class:"sh"},el("h1",{},t("so.friends"))));loading(v);
    try{await start();await loadRel()}catch(e){v.lastChild.remove();errBox(v,e);return}v.lastChild.remove();demoNote(v);
    const q=el("input",{type:"search",class:"so-search",placeholder:t("so.searchPh"),"aria-label":t("so.searchPh"),autocomplete:"off"}),res=el("div",{class:"so-list"});let qt=null;
    q.oninput=()=>{clearTimeout(qt);qt=setTimeout(async()=>{res.innerHTML="";if(cleanQ(q.value).length<2)return;const ps=await api.search(q.value).catch(()=>[]);
      if(!ps.length){res.append(el("p",{class:"muted small"},t("so.noFound")));return}ps.forEach(p=>res.append(personRow(p,[relBtn(p,rFriends)])))},300)};
    v.append(q,res);
    const ids=[...rel.entrantes,...rel.salientes,...friendIds()],profs=await api.profiles(ids).catch(()=>[]),by=Object.fromEntries(profs.map(p=>[p.user_id,p]));
    const sec=(k,list,mk)=>{if(!list.length)return;const c=el("div",{class:"card pad so-sec"});c.append(el("h3",{},t(k,{n:list.length})));list.forEach(id=>by[id]&&c.append(mk(by[id])));v.append(c)};
    sec("so.incoming",[...rel.entrantes],p=>{const no=el("button",{class:"btn sm ghost",type:"button"},t("so.reject"));no.onclick=async()=>{await api.dropReq(p.user_id,api.uid);await loadRel();toast(t("so.rejected"));rFriends()};return personRow(p,[relBtn(p,rFriends),no])});
    const fr=friendIds();
    if(fr.length)sec("so.yourFriends",fr,p=>{const lv=el("span",{class:"note so-lvl"},t("so.youShow",{l:t(rel.amigos[p.user_id]==="cercano"?"so.lv.closeS":"so.lv.friendS")}));return personRow(p,[lv,relBtn(p,rFriends)])});
    else v.append(el("div",{class:"card pad so-sec"},el("h3",{},t("so.noFriendsT")),el("p",{class:"small muted"},t("so.noFriends"))));
    sec("so.outgoing",[...rel.salientes],p=>personRow(p,[relBtn(p,rFriends)]));
    {const bl=await api.blocks().catch(()=>[]),names=store.get("socBlk",{});if(bl.length){const c=el("details",{class:"card pad so-sec so-blk"});c.append(el("summary",{},t("so.blockedN",{n:bl.length})));
      bl.forEach(id=>{const un=el("button",{class:"btn sm",type:"button"},t("so.unblock"));un.onclick=async()=>{await api.unblock(id);const nb=store.get("socBlk",{});delete nb[id];store.set("socBlk",nb);toast(t("so.unblocked"));rFriends()};
        const r=el("div",{class:"so-prow"});r.append(el("span",{class:"so-who"},"@"+(names[id]||"…")),un);c.append(r)});v.append(c)}}
    v.append(el("div",{class:"card pad so-explain"},el("h3",{},t("so.levelsT")),el("p",{class:"small"},el("b",{},t("so.lv.friendS")+": "),t("so.lv.friendD")),el("p",{class:"small"},el("b",{},t("so.lv.closeS")+": "),t("so.lv.closeD")),el("p",{class:"small muted"},t("so.levelsNote"))))}

  async function rProfile(user){const isMe=!user,v=shell(isMe?"me":"u");loading(v);
    try{await start()}catch(e){v.innerHTML="";errBox(v,e);return}v.innerHTML="";demoNote(v);
    if(isMe&&!me){v.append(el("div",{class:"sh"},el("h1",{},t("so.myProfile"))),onbCard());return}
    const p=isMe?me:await api.byUser(String(user).toLowerCase()).catch(()=>null);
    if(!p){v.append(el("div",{class:"sh"},el("h1",{},t("so.notFound"))),el("a",{class:"btn",href:"#friends"},t("so.friends")));return}
    if(!isMe&&p.user_id===api.uid){location.replace("#me");return}
    const again=()=>rProfile(user);v.append(profHead(p,isMe,again));
    const nivel=isMe?"yo":(api.demo?api._nivel(p.user_id):rel.dan[p.user_id]||(p.publico?"publico":null));
    if(isMe){const pv=el("p",{class:"small muted so-seeas"},t("so.seeAs"));v.append(pv)}
    const [c,m]=await Promise.all([api.cartera(p.user_id).catch(()=>null),["yo","cercano"].includes(nivel)?api.montos(p.user_id).catch(()=>null):null]);
    v.append(holdingsBox(c,m,nivel));
    const pb=el("div",{class:"so-feed"});v.append(el("h3",{class:"so-h"},t("so.posts")));
    if(isMe){const cp=el("button",{class:"so-compose",type:"button"});cp.append(ava(me),el("span",{class:"muted"},t("so.postPh")));cp.onclick=()=>compose(again);v.append(cp)}
    v.append(pb);if(!nivel){pb.append(el("p",{class:"so-empty muted"},t("so.privatePosts")));return}await postList(pb,[p.user_id],"so.noPosts");if(isMe)changed()}

  /* Crear / editar mi perfil (sin pasos extra al crear la cuenta: solo si entras a Comunidad) */
  function onbCard(){const c=el("div",{class:"card pad so-onb"});c.append(el("h2",{},t("so.onbT")),el("p",{class:"muted small"},t("so.onbS")));
    const b=el("button",{class:"btn pri",type:"button"},t("so.onbGo"));b.onclick=()=>editMe(()=>{route()});c.append(b);return c}
  function editMe(after){sheet((s,close)=>{const p=me||{usuario:"",nombre:"",bio:"",publico:false};s.append(el("h2",{},t(me?"so.edit":"so.onbT")));
    const f=(k,l,a)=>{const i=el(a.tag||"input",{id:"so_"+k,class:"so-in",...a});i.value=p[k]||"";s.append(el("label",{class:"lbl",for:"so_"+k},t(l)),i);return i};
    const u=f("usuario","so.user",{maxlength:"20",autocomplete:"off",autocapitalize:"none",spellcheck:"false",placeholder:"tu_nombre"}),hint=el("span",{class:"note"},t("so.userHint"));s.append(hint);
    u.oninput=()=>{u.value=plain(u.value).replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,"").slice(0,20)};
    const n=f("nombre","so.name",{maxlength:"40",autocomplete:"name"}),bio=f("bio","so.bio",{tag:"textarea",maxlength:"160",rows:"2"});
    const pub=el("label",{class:"so-switch"}),ck=el("input",{type:"checkbox"});ck.checked=!!p.publico;pub.append(ck,el("span",{class:"stack0"},el("b",{},t("so.publicQ")),el("span",{class:"note"},t("so.publicD"))));s.append(pub);
    const go=el("button",{class:"btn pri",type:"button"},t(me?"so.save":"so.create"));s.append(el("p",{class:"note"},t("so.terms")),go);
    go.onclick=async()=>{if(!validUser(u.value)){toast(t("so.badUser"));u.focus();return}go.disabled=true;
      try{me=await api.saveMe({usuario:u.value,nombre:n.value.trim().slice(0,40)||null,bio:bio.value.trim().slice(0,160)||null,publico:ck.checked,mostrar:{reparto:true,ganancia:true}});
        if(!api.demo)await api.publish(snapshot()).catch(()=>{});close();toast(t("t.saved"));after?.()}
      catch(e){go.disabled=false;toast(String(e?.code)==="23505"?t("so.taken"):t("so.err"))}}})}

  return{SOC_VIEWS,badge,rFeed,rFriends,rProfile,compose,changed,snapshot,start,_api:()=>api}
})();
