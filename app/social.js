"use strict";
/* Proyecto Py — Comunidad (modo social, azul): historias de movimientos, feed, reacciones, comentarios, top y perfiles.
   Quién ve qué (lo hace cumplir la base, ver supabase/social.sql):
     público/amigo → reparto en % y ganancia en %; amigo cercano → además los montos; bloqueado → nada.
   Sin la base lista (o en ?shot=1 / ?social=demo) funciona con personas de EJEMPLO, marcadas como tales. */
const PySocial=(()=>{
  /* el() con varios hijos (texto o nodos) */
  const el=(tg,a={},...k)=>{const e=document.createElement(tg);for(const x in a)e.setAttribute(x,a[x]);k.forEach(c=>c!=null&&e.append(c));return e};
  const PAL=[210,262,190,300,232,170,280,200],col=k=>`hsl(${PAL[k%PAL.length]} 78% ${56+(k%2)*8}%)`;
  const LIM=500,CLIM=300,SLIM=120,DAY=864e5,SOC_VIEWS=new Set(["social","friends","me","u","top","msgs","chat","tema"]);
  const MOODS={bien:"🚀",mal:"🤦",compre:"🛒",vendi:"👋",aguanto:"🧘"},REACT={util:"💡",fuego:"🔥",aplauso:"👏",cerebro:"🧠",ups:"😬",abrazo:"🫂"};
  /* Reacción: una de las 6 de siempre (clave) o cualquier emoji del selector completo */
  const RE=k=>REACT[k]||k,RNAME=k=>REACT[k]?t("s2.r."+k):(window.PyEmoji?.name(k)||k),QUICK=["fuego","aplauso","cerebro","abrazo","❤️","😂"];
  let api=null,me=null,rel={amigos:{},dan:{},entrantes:new Set(),salientes:new Set(),sigo:{},meSiguen:new Set(),folReq:new Set()},feedTab=store.get("socTab","friends"),profTab=store.get("socProfTab","port");
  let storyBy={},seen=store.get("socSeen",{});
  const ini=n=>(String(n||"?").trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("")||"?").toUpperCase();
  const hue=s=>{let h=0;for(const c of String(s||""))h=(h*31+c.charCodeAt(0))%360;return h};
  /* Avatar con iniciales y color propio; con aro azul si tiene historia (gris si ya la viste) */
  const ava=(p,cls="")=>{const id=p?.user_id,st=id&&storyBy[id],a=el("span",{class:"so-ava "+cls+(st?" ring"+(st.every(x=>seen[x.id])?" seen":""):""),"aria-hidden":"true",...(st?{"data-u":id}:{})});
    a.style.setProperty("--h",hue(p?.usuario||p?.nombre));const ft=p?.mostrar?.foto;a.append(el("i",{},p?.grupo?(p.emoji||[...String(p.nombre||"💬")].pop()):ini(p?.nombre||p?.usuario)));if(p?.grupo)a.classList.add("emo","grp");
    /* "bot:<n>" = perfil de prueba de supabase/bots.sql: usa el mismo dibujo de la persona n de gente.js */
    const bn=typeof ft==="string"&&/^bot:(\d{1,2})$/.exec(ft),bi=bn&&window.PyGente?.people.find(x=>x.user_id==="u"+bn[1])?.mostrar?.ilus;
    if(!p?.grupo&&(bi||(Array.isArray(p?.mostrar?.ilus)&&window.PyGente&&!(typeof ft==="string"&&ft)))){a.append(el("img",{src:PyGente.url(bi||p.mostrar.ilus),alt:"",decoding:"async"}));a.classList.add("photo","ilus")}
    if(typeof ft==="string"&&/^https:\/\//.test(ft)){const im=el("img",{src:ft,alt:"",loading:"lazy",referrerpolicy:"no-referrer",decoding:"async"});im.onerror=()=>im.remove();a.append(im);a.classList.add("photo")}return a};
  const ago=d=>{const s=(Date.now()-new Date(d))/1e3,rt=new Intl.RelativeTimeFormat(loc(),{numeric:"auto",style:"short"});
    return s<60?t("so.now"):s<3600?rt.format(-Math.round(s/60),"minute"):s<86400?rt.format(-Math.round(s/3600),"hour"):s<604800?rt.format(-Math.round(s/86400),"day"):new Date(d).toLocaleDateString(loc(),{day:"numeric",month:"short"})};
  const plain=x=>String(x||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
  const cleanQ=q=>plain(q).replace(/[^a-z0-9_ ]/g,"").trim().slice(0,30);
  const validUser=u=>/^[a-z0-9_]{3,20}$/.test(u);
  /* Nada de promesas de ganancia ni de contactos para sacar a la gente de la app */
  /* Filtro probado contra trampas (espacios, leet, letras cirílicas, invisibles) y sin falsos positivos comunes. La base repite lo esencial. */
  const HOMO={"а":"a","е":"e","о":"o","р":"p","с":"c","х":"x","у":"y","і":"i","ѕ":"s","0":"o","1":"i","3":"e","4":"a","5":"s","7":"t","@":"a","$":"s"};
  const normF=x=>String(x||"").normalize("NFKD").replace(/[̀-ͯ​-‏⁠﻿­]/g,"").toLowerCase();
  const RET="(ganancia|rentabilidad|retorno|rendimiento|ganancias|profit|profits|return|returns|gains?|lucro|rendement|gewinn|rendite)";
  const PROM=new RegExp("("+RET+"s? ([^ ]+ ){0,2}(garantizad|asegurad|segur|guarantee|garantid|garanti|sicher)|(garantiz|guarantee|te aseguro|je garantis|eu garanto|garantiere)\\w* ([^ ]+ ){0,3}(gan|sub|dupli|profit|return|gain|lucro|ganh|gewinn|x ?\\d)|seguro que (sube|gana)|gana(r|s)? seguro|\\bx ?(10|20|50|100)\\b|duplica(r|mos)? tu|double your|compren ya|vendan ya)");
  const SQ=/(whatsapp|watsap|wasap|telegram|tlgrm|signalgroup|grupovip|vipgroup|canalvip|senal(es)?(de|para)?(compra|venta|comprar|vender)|(buy|sell|trading)signals?|signals?(group|channel|vip)|sinai?s(de)?(compra|venda)|signaux(d)?(achat|vente)|(kauf|verkauf)s?signal|codigo(de)?(referid|invitaci|ref)|(mi|tu|link|enlace)(de)?referid|referral|reflink|invitecode)/;
  const RISK=/(sin (riesgo|perdida)|risk[- ]?free|no risk|sem (risco|perda)|sans (risque|perte)|ohne risiko|risikofrei)/g,NEG=/\b(no|nada|ninguna|ningun|ni|nunca|never|no such|isn'?t|is no|there'?s no|nao|nenhum|aucun|rien|n'existe|kein\w*|nicht|gibt es)\b/;
  const badText=x=>{const n=normF(x);if(PROM.test(n))return true;
    for(const m of n.matchAll(RISK))if(!NEG.test(n.slice(Math.max(0,m.index-30),m.index)))return true;
    const sq=n.replace(/./g,c=>HOMO[c]||c).replace(/[^a-z]/g,"");if(SQ.test(sq))return true;
    if(/\b(wa|t)\s*\.\s*me\b|bit\s*\.\s*ly|chat\.whatsapp/.test(n))return true;
    const d=n.replace(/\b(19|20)\d\d\b/g," ");if(/\+\s*\d[\d\s().-]{7,}\d|\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/.test(d))return true;
    return /(?:\d[\s-]?){10,}/.test(d.replace(/\d{1,3}(?:[ .,]\d{3}){2,}(?:[.,]\d+)?/g," "))};
  /* Texto con @menciones convertidas en enlaces al perfil (sin innerHTML) */
  function richText(node,txt){String(txt).split(/(@[a-z0-9_]{3,20})/g).forEach((part,i)=>{if(i%2)node.append(el("a",{class:"so-at",href:"#u?"+part.slice(1)},part));else if(part)node.append(document.createTextNode(part))});return node}
  const aud=()=>t(me?.publico?"s2.audPub":"s2.audFr");
  const saved=()=>store.get("socSaved",{});
  const needMe=()=>{if(window.PyInvitado?.pedir("comunidad"))return true;if(me)return false;if(!needMe.busy){needMe.busy=true;const el0=document.activeElement,retry=el0&&el0!==document.body&&el0.matches?.("button,a");toast(t("s2.creating"));autoMe(!retry).then(()=>{if(retry&&el0.isConnected)setTimeout(()=>{el0.click();setTimeout(()=>{if(!document.querySelector(".sheet-wrap.open"))route()},600)},350);else route()}).catch(e=>{console.warn(e);toast(t("so.err"))}).finally(()=>{needMe.busy=false})}return true};
  /* Perfil automático con el nombre y la foto de la cuenta de Google (se puede cambiar después en Editar) */
  const gInfo=()=>{const u=window.PyCuenta?.user?.(),m=u?.user_metadata||{};const pf=store.get("profile",{});
    return{nombre:(m.full_name||m.name||pf.name||"").trim().slice(0,40),foto:/^https:\/\//.test(m.avatar_url||m.picture||"")?(m.avatar_url||m.picture):null,mail:(u?.email||"").split("@")[0]}};
  async function autoMe(wel=true){await start();if(me)return me;const g=gInfo();let base=plain(g.nombre||g.mail||"").replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,"").replace(/_+/g,"_").replace(/^_|_$/g,"").slice(0,14);if(base.length<3)base="inversor";
    for(let i=0;i<6;i++){const u=i?base+"_"+Math.floor(100+Math.random()*9900):base;
      try{me=await api.saveMe({usuario:u,nombre:g.nombre||null,bio:null,publico:false,mostrar:{reparto:true,ganancia:true,...(g.foto?{foto:g.foto}:{})}});break}catch(e){if(String(e?.code)!=="23505")throw e}}
    if(!me)throw new Error("sin usuario");if(!api.demo)api.publish(snapshot()).catch(()=>{});if(!store.get("socOnb",0)){store.set("socOnb",1);if(wel)setTimeout(welcome,700)}return me}
  /* Si cambió la foto o falta el nombre, se toma de Google sin preguntar */
  async function syncGoogle(){if(!me||api.demo)return;const g=gInfo();const need=(g.foto&&me.mostrar?.foto!==g.foto&&!me.mostrar?.fotoPropia)||(!me.nombre&&g.nombre);if(!need)return;
    try{me=await api.saveMe({usuario:me.usuario,nombre:me.nombre||g.nombre||null,bio:me.bio,publico:me.publico,mostrar:{...(me.mostrar||{}),...(g.foto&&!me.mostrar?.fotoPropia?{foto:g.foto}:{})}})}catch(e){console.warn(e)}}

  /* ---------- Lo que se comparte de mi cartera (calculado aquí, nunca el resto de datos) ---------- */
  function snapshot(){const P=D.precios,by={},cost={},val={};let tot=0;
    holdings.forEach(h=>{const p=P[h.s];if(!p)return;const v=h.q*p.precio;by[h.s]=(by[h.s]||0)+v;tot+=v;if(h.px>0){cost[h.s]=(cost[h.s]||0)+h.q*h.px;val[h.s]=(val[h.s]||0)+v}});
    const cashT=cash.reduce((a,c)=>a+cashUSD(c),0),all=tot+cashT;if(!(all>0))return{meses:meses(),pesos:[],montos:[],total:0,ganancia:null,racha:racha()};
    const pesos=Object.entries(by).map(([s,v])=>({s,p:+(v/all*100).toFixed(1),g:cost[s]?+((val[s]/cost[s]-1)*100).toFixed(1):null}));
    if(cashT>0)pesos.push({s:"CASH",p:+(cashT/all*100).toFixed(1),g:null});pesos.sort((a,b)=>b.p-a.p);
    const c=Object.values(cost).reduce((a,b)=>a+b,0),v=Object.values(val).reduce((a,b)=>a+b,0);
    return{meses:meses(),pesos,montos:[...Object.entries(by).map(([s,v])=>({s,v:+v.toFixed(2)})),...(cashT>0?[{s:"CASH",v:+cashT.toFixed(2)}]:[])],total:+all.toFixed(2),ganancia:c>0?+((v/c-1)*100).toFixed(1):null,racha:racha()}}
  /* Meses (AAAA-MM) en los que anoté al menos una compra: lo único que ven mis amigos de mi constancia (sin montos) */
  function meses(){const ms=new Set(holdings.map(h=>String(h.d||"").slice(0,7)));store.get("moves",[]).forEach(m=>{if(m.k==="buy")ms.add(String(m.d||"").slice(0,7))});return[...ms].filter(x=>/^\d{4}-\d{2}$/.test(x)).sort().slice(-36)}
  /* Racha: meses seguidos (hasta este mes o el pasado) en los que anoté al menos una compra */
  function racha(){const ms=new Set(holdings.map(h=>String(h.d||"").slice(0,7)).filter(Boolean)),d=new Date();d.setDate(1);const key=()=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
    if(!ms.has(key()))d.setMonth(d.getMonth()-1);let k=0;while(ms.has(key())&&k<600){k++;d.setMonth(d.getMonth()-1)}return k}
  /* Ganancia en % de una inversión mía (para la historia) */
  const myGain=s=>{const P=D.precios[s];if(!P)return null;let c=0,v=0;holdings.filter(h=>h.s===s&&h.px>0).forEach(h=>{c+=h.q*h.px;v+=h.q*P.precio});return c>0?+((v/c-1)*100).toFixed(1):null};

  /* ---------- Acceso a datos: Supabase real ---------- */
  function realApi(sb,uid){const T=n=>sb.from(n),ok=r=>{if(r.error)throw r.error;return r.data};let v2=true,v3=true,ideas=true,seg=true;
    const since=()=>new Date(Date.now()-DAY).toISOString();
    return{demo:false,uid,get v2(){return v2},
      check:async()=>{const r=await T("social_posts").select("tipo").limit(1);if(r.error?.code==="42703"){v2=false;return}const q=await T("social_vistas").select("post_id").limit(1),c=await T("social_cartera").select("racha").limit(1);if((q.error&&/42P01|PGRST205/.test(q.error.code||""))||c.error?.code==="42703")v3=false},
      me:async()=>ok(await T("social_perfiles").select("*").eq("user_id",uid).maybeSingle()),
      saveMe:async p=>ok(await T("social_perfiles").upsert({...p,user_id:uid,actualizado:new Date().toISOString()}).select().single()),
      profiles:async ids=>ids.length?ok(await T("social_perfiles").select("user_id,usuario,nombre,bio,publico,mostrar").in("user_id",ids)):[],
      byUser:async u=>ok(await T("social_perfiles").select("user_id,usuario,nombre,bio,publico,mostrar").eq("usuario",u).maybeSingle()),
      search:async q=>{q=cleanQ(q);if(q.length<2)return[];return ok(await T("social_perfiles").select("user_id,usuario,nombre,bio,publico,mostrar").or(`usuario.ilike.%${q.replace(/ /g,"_")}%,nombre.ilike.%${q}%`).neq("user_id",uid).limit(20))},
      discover:async()=>ok(await T("social_perfiles").select("user_id,usuario,nombre,bio,publico,mostrar").eq("publico",true).neq("user_id",uid).order("actualizado",{ascending:false}).limit(40)),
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
      cartera:async id=>ok(await T("social_cartera").select(v3?"pesos,ganancia,actualizado,racha":"pesos,ganancia,actualizado").eq("user_id",id).maybeSingle()),
      montos:async id=>ok(await T("social_montos").select("montos,total").eq("user_id",id).maybeSingle()),
      publish:async s=>{const now=new Date().toISOString();ok(await T("social_cartera").upsert({user_id:uid,pesos:s.pesos,ganancia:s.ganancia,actualizado:now,...(v3?{racha:s.racha}:{})}));ok(await T("social_montos").upsert({user_id:uid,montos:s.montos,total:s.total,actualizado:now}));if(ideas&&s.meses)T("social_constancia").upsert({user_id:uid,meses:s.meses}).then(r=>{if(r.error&&/42P01|PGRST205/.test(r.error.code||""))ideas=false},()=>{})},
      posts:async ids=>{let q=T("social_posts").select(v2?"id,user_id,texto,simbolo,mov,creado":"id,user_id,texto,simbolo,creado").order("creado",{ascending:false}).limit(60);if(v2)q=q.eq("tipo","post");if(ids)q=q.in("user_id",ids);return ok(await q)},
      stories:async ids=>{if(!v2)return[];let q=T("social_posts").select("id,user_id,texto,simbolo,mov,creado").eq("tipo","historia").gte("creado",since()).order("creado",{ascending:false}).limit(150);if(ids)q=q.in("user_id",ids);return ok(await q).reverse()},
      likes:async pids=>pids.length?ok(await T("social_likes").select(v2?"post_id,user_id,emoji":"post_id,user_id").in("post_id",pids)).map(l=>({emoji:"util",...l})):[],
      like:async(pid,emoji)=>{ok(emoji?await T("social_likes").upsert(v2?{post_id:pid,user_id:uid,emoji}:{post_id:pid,user_id:uid}):await T("social_likes").delete().eq("post_id",pid).eq("user_id",uid))},
      postsBy:async sym=>{let q=T("social_posts").select(v2?"id,user_id,texto,simbolo,mov,creado":"id,user_id,texto,simbolo,creado").eq("simbolo",sym).order("creado",{ascending:false}).limit(40);if(v2)q=q.eq("tipo","post");return ok(await q)},
      post:async(texto,simbolo)=>ok(await T("social_posts").insert({user_id:uid,texto,simbolo:simbolo||null}).select().single()),
      story:async(texto,mov)=>ok(await T("social_posts").insert({user_id:uid,texto,simbolo:mov.s,tipo:"historia",mov}).select().single()),
      delPost:async id=>{ok(await T("social_posts").delete().eq("id",id).eq("user_id",uid))},
      cCounts:async pids=>{if(!v2||!pids.length)return{};const r=ok(await T("social_comentarios").select("post_id").in("post_id",pids).limit(2000)),o={};r.forEach(x=>o[x.post_id]=(o[x.post_id]||0)+1);return o},
      comments:async pid=>ok(await T("social_comentarios").select("id,post_id,user_id,texto,creado").eq("post_id",pid).order("creado",{ascending:true}).limit(200)),
      comment:async(pid,texto)=>ok(await T("social_comentarios").insert({post_id:pid,user_id:uid,texto}).select().single()),
      delComment:async id=>{ok(await T("social_comentarios").delete().eq("id",id))},
      carteras:async ids=>ids.length?ok(await T("social_cartera").select("user_id,pesos").in("user_id",ids)):[],
      top:async()=>ok(await T("social_cartera").select(v3?"user_id,pesos,ganancia,racha":"user_id,pesos,ganancia").not("ganancia","is",null).order("ganancia",{ascending:false}).limit(30)),
      view:async pid=>{if(!v3)return;await T("social_vistas").upsert({post_id:pid,user_id:uid},{ignoreDuplicates:true})},
      views:async pid=>v3?ok(await T("social_vistas").select("user_id").eq("post_id",pid)).map(r=>r.user_id):[],
      activity:async()=>{if(!v2)return{mine:[],likes:[],comments:[],mentions:[]};const mine=ok(await T("social_posts").select("id,user_id,texto,simbolo,mov,tipo,creado").eq("user_id",uid).order("creado",{ascending:false}).limit(40)),ids=mine.map(p=>p.id);
        const E={data:[],error:null},[L,C,M]=await Promise.all([ids.length?T("social_likes").select("*").in("post_id",ids).neq("user_id",uid).limit(200):E,ids.length?T("social_comentarios").select("id,post_id,user_id,texto,creado").in("post_id",ids).neq("user_id",uid).order("creado",{ascending:false}).limit(100):E,
          me?.usuario?T("social_comentarios").select("id,post_id,user_id,texto,creado").ilike("texto",`%@${me.usuario}%`).neq("user_id",uid).order("creado",{ascending:false}).limit(40):E]);
        return{mine,likes:ok(L),comments:ok(C),mentions:ok(M)}},
      byIds:async ids=>ids.length?ok(await T("social_posts").select("id").in("id",ids)).map(r=>String(r.id)):[],
      commenters:async pids=>pids.length&&v2?ok(await T("social_comentarios").select("user_id,post_id").in("post_id",pids).limit(1000)):[],
      /* supabase/ideas.sql: constancia (meses con compra) y racha con un amigo. Sin esas tablas devuelve vacío. */
      get ideas(){return ideas},
      constancia:async ids=>{if(!ideas||!ids.length)return[];const r=await T("social_constancia").select("user_id,meses").in("user_id",ids);if(r.error){if(/42P01|PGRST205/.test(r.error.code||""))ideas=false;return[]}return r.data},
      setConstancia:async m=>{if(ideas)await T("social_constancia").upsert({user_id:uid,meses:m})},
      parejas:async()=>{if(!ideas)return[];const r=await T("social_racha").select("de,a,aceptada,creado").or(`de.eq.${uid},a.eq.${uid}`);if(r.error){if(/42P01|PGRST205/.test(r.error.code||""))ideas=false;return[]}return r.data},
      parInvite:async id=>{ok(await T("social_racha").insert({de:uid,a:id}))},
      parAccept:async id=>{ok(await T("social_racha").update({aceptada:true}).eq("de",id).eq("a",uid))},
      parDrop:async(de,a)=>{ok(await T("social_racha").delete().eq("de",de).eq("a",a))},
      /* supabase/comunidad2.sql: seguir (solo publicaciones, nunca cartera ni montos). Sin la tabla no aparece el botón. */
      get seg(){return seg},
      follows:async()=>{if(!seg)return[];const r=await T("social_seguidores").select("seguidor,seguido,aceptado").or(`seguidor.eq.${uid},seguido.eq.${uid}`).limit(2000);if(r.error){seg=false;return[]}return r.data},
      follow:async id=>ok(await T("social_seguidores").insert({seguidor:uid,seguido:id}).select("aceptado").single()).aceptado,
      unfollow:async id=>{ok(await T("social_seguidores").delete().eq("seguidor",uid).eq("seguido",id))},
      folAccept:async id=>{ok(await T("social_seguidores").update({aceptado:true}).eq("seguidor",id).eq("seguido",uid))},
      folDrop:async id=>{ok(await T("social_seguidores").delete().eq("seguidor",id).eq("seguido",uid))},
      folN:async id=>{if(!seg)return null;const r=await sb.rpc("social_seguidores_n",{p_user:id});return r.error?null:(r.data?.[0]||null)}}}

  /* ---------- Acceso a datos: personas de EJEMPLO (sin base o para probar) ---------- */
  function demoApi(){const uid="yo",H=d=>new Date(Date.now()-d*36e5).toISOString(),G=window.PyGente;
    /* La comunidad de ejemplo vive en gente.js (30 personas, publicaciones, comentarios, reacciones e historias) */
    const P=G.people,C=G.C,TOT=G.TOT,RA=G.RA;
    const st=store.get("socDemo",null)||{};
    st.amigos??=G.amigos.map(r=>[...r]);st.sol??=G.sol.map(r=>[...r]);st.posts??=[];st.likes??=[];st.blocks??=[];st.stories??=[];st.comments??=[];st.views??=[];st.par??=G.parSol.map(([de,a])=>({de,a,aceptada:false,creado:H(20)}));
    /* quien ya tenía el ejemplo viejo recibe a los amigos nuevos (sin revivir bloqueos) */
    if(!st.g2){st.g2=1;G.amigos.forEach(r=>{if(!st.blocks.includes(r[0])&&!st.blocks.includes(r[1])&&!st.amigos.some(x=>x[0]===r[0]&&x[1]===r[1]))st.amigos.push([...r])});G.sol.forEach(r=>{if(!st.blocks.includes(r[0])&&!st.amigos.some(x=>x[0]===r[0]&&x[1]===r[1])&&!st.sol.some(x=>x[0]===r[0]&&x[1]===r[1]))st.sol.push([...r])})}
    st.likes=st.likes.map(l=>l.length===2?[l[0],l[1],"util"]:l);
    /* Seguir (ejemplo): a quién sigues [id, aceptado] y quién te sigue o pidió seguirte */
    st.fol??=[];st.folMe??=[...(G.fol?.meSiguen||[]).map(u=>[u,true]),...(G.fol?.piden||[]).map(u=>[u,false])];
    const sigoOK=id=>st.fol.some(r=>r[0]===id&&r[1])&&!st.blocks.includes(id),hashN=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))%100003;return h};
    const save=()=>{st.stories=st.stories.filter(x=>Date.now()-new Date(x.creado)<DAY);st.views=st.views.slice(-200);st.comments=st.comments.slice(-300);st.posts=st.posts.slice(0,200);store.set("socDemo",st)};
    const ES=()=>LANG==="es",base0=G.posts.map(({h,...p})=>({...p,creado:H(h)})),baseT={},base=()=>ES()?base0:(baseT[LANG]??=(G.postsFor?.(LANG)||[]).map(({h,...p})=>({...p,creado:H(h)})));
    const baseSt0=G.stories.map(({h,...p})=>({...p,creado:H(h)})),baseSt=()=>ES()?baseSt0:[];
    const baseC0=G.comments.map(({h,...c})=>({...c,creado:H(h)})),baseC=()=>ES()?baseC0:[];
    const baseL=G.likes;
    const blocked=id=>st.blocks.includes(id);
    const nivel=id=>id===uid?"yo":blocked(id)?null:(st.amigos.find(r=>r[0]===id&&r[1]===uid)?.[2])||(P.find(p=>p.user_id===id)?.publico?"publico":null);
    const w=x=>new Promise(r=>setTimeout(()=>r(x),120));
    const allPosts=()=>[...st.posts,...base()].filter(p=>p.user_id===uid||nivel(p.user_id)||sigoOK(p.user_id));
    const allSt=()=>[...baseSt(),...st.stories].filter(p=>(p.user_id===uid||nivel(p.user_id))&&Date.now()-new Date(p.creado)<DAY);
    const gainOf=id=>{const ps=(C[id]||[]).filter(x=>x[2]!=null),sw=ps.reduce((a,x)=>a+x[1],0);return sw?+(ps.reduce((a,x)=>a+x[1]*x[2],0)/sw).toFixed(1):null};
    return{demo:true,uid,v2:true,check:async()=>{},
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
      block:async id=>{st.fol=st.fol.filter(r=>r[0]!==id);st.folMe=st.folMe.filter(r=>r[0]!==id);st.amigos=st.amigos.filter(r=>!(r.includes(id)));st.sol=st.sol.filter(s=>!s.includes(id));st.blocks.push(id);save();return w()},
      blocks:async()=>w(st.blocks),unblock:async id=>{st.blocks=st.blocks.filter(x=>x!==id);save();return w()},
      report:async()=>w(),
      cartera:async id=>{if(id===uid){const s=snapshot();return w({pesos:s.pesos,ganancia:s.ganancia,racha:s.racha})}if(!nivel(id))return w(null);
        const pesos=(C[id]||[]).filter(([s])=>s==="CASH"||D.precios[s]).map(([s,p,g])=>({s,p,g}));return w({pesos,ganancia:gainOf(id),racha:RA[id],actualizado:new Date(Date.now()-3*36e5).toISOString()})},
      montos:async id=>{if(id===uid){const s=snapshot();return w({montos:s.montos,total:s.total})}if(!["yo","cercano"].includes(nivel(id)))return w(null);
        return w({montos:(C[id]||[]).map(([s,p])=>({s,v:+(TOT[id]*p/100).toFixed(2)})),total:TOT[id]})},
      publish:async()=>w(),
      posts:async ids=>w(allPosts().filter(p=>!ids||ids.includes(p.user_id)).sort((a,b)=>b.creado.localeCompare(a.creado))),
      stories:async ids=>w(allSt().filter(p=>!ids||ids.includes(p.user_id)).sort((a,b)=>a.creado.localeCompare(b.creado))),
      likes:async pids=>w([...st.likes,...baseL.filter(l=>!blocked(l[1]))].map(([post_id,user_id,emoji])=>({post_id,user_id,emoji})).filter(l=>pids.includes(l.post_id))),
      like:async(pid,emoji)=>{st.likes=st.likes.filter(l=>!(l[0]===pid&&l[1]===uid));if(emoji)st.likes.push([pid,uid,emoji]);save();return w()},
      postsBy:async sym=>w(allPosts().filter(p=>(p.simbolo||p.mov?.s)===sym).sort((a,b)=>b.creado.localeCompare(a.creado))),
      post:async(texto,simbolo)=>{const p={id:"m"+Date.now(),user_id:uid,texto,simbolo:simbolo||null,mov:null,creado:new Date().toISOString()};st.posts.unshift(p);save();return w(p)},
      story:async(texto,mov)=>{const p={id:"s"+Date.now(),user_id:uid,texto,simbolo:mov.s,mov,creado:new Date().toISOString()};st.stories.push(p);save();return w(p)},
      delPost:async id=>{st.posts=st.posts.filter(p=>p.id!==id);st.stories=st.stories.filter(p=>p.id!==id);save();return w()},
      cCounts:async pids=>{const o={};[...baseC(),...st.comments].filter(c=>pids.includes(c.post_id)&&!blocked(c.user_id)).forEach(c=>o[c.post_id]=(o[c.post_id]||0)+1);return w(o)},
      comments:async pid=>w([...baseC(),...st.comments].filter(c=>c.post_id===pid&&!blocked(c.user_id)).sort((a,b)=>a.creado.localeCompare(b.creado))),
      comment:async(pid,texto)=>{const c={id:"k"+Date.now(),post_id:pid,user_id:uid,texto,creado:new Date().toISOString()};st.comments.push(c);save();return w(c)},
      delComment:async id=>{st.comments=st.comments.filter(c=>c.id!==id);save();return w()},
      carteras:async ids=>w(ids.map(id=>({user_id:id,pesos:(C[id]||[]).map(([s,p])=>({s,p}))}))),
      top:async()=>{const r=P.filter(p=>nivel(p.user_id)).map(p=>({user_id:p.user_id,pesos:(C[p.user_id]||[]).map(([s,p])=>({s,p})),ganancia:gainOf(p.user_id),racha:RA[p.user_id]}));
        if(store.get("socMe",null)){const s=snapshot();if(s.ganancia!=null)r.push({user_id:uid,pesos:s.pesos,ganancia:s.ganancia,racha:s.racha})}return w(r.filter(x=>x.ganancia!=null).sort((a,b)=>b.ganancia-a.ganancia))},
      view:async pid=>{if(!st.views.includes(pid)){st.views.push(pid);save()}return w()},
      views:async pid=>w(pid.startsWith("s")&&Date.now()-Number(pid.slice(1))>3e5?["u1","u2"].filter(u=>nivel(u)):[]),
      activity:async()=>{const mine=[...st.posts,...st.stories.filter(x=>Date.now()-new Date(x.creado)<DAY)],ids=mine.map(p=>p.id),plus=(d,m)=>new Date(new Date(d).getTime()+m*6e4).toISOString();
        const likes=[...mine.slice(0,3).map((p,i)=>({post_id:p.id,user_id:["u1","u2","u5"][i],emoji:["fuego","util","aplauso"][i],creado:plus(p.creado,7+i*9)}))].filter(l=>Date.now()>new Date(l.creado)&&!blocked(l.user_id));
        const comments=mine.slice(0,1).map(p=>({id:"ka",post_id:p.id,user_id:"u1",texto:"¡Qué bien! Gracias por compartirlo.",creado:plus(p.creado,15)})).filter(c=>Date.now()>new Date(c.creado)&&!blocked(c.user_id));
        const me0=store.get("socMe",null),mentions=me0&&!blocked("u5")?[{id:"km",post_id:"d3",user_id:"u5",texto:"@"+me0.usuario+" tú que lees informes, ¿qué opinas?",creado:H(30)}]:[];
        return w({mine,likes:[...likes,...st.likes.filter(()=>false)],comments:[...comments,...st.comments.filter(c=>ids.includes(c.post_id)&&c.user_id!==uid)],mentions})},
      commenters:async pids=>w([...baseC(),...st.comments].filter(c=>pids.includes(c.post_id)&&!blocked(c.user_id)).map(({user_id,post_id})=>({user_id,post_id}))),
      /* Constancia de ejemplo: los meses salen de la racha de cada persona; quienes están en G.mes ya anotaron este mes */
      ideas:true,
      constancia:async ids=>{const ym=k=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-k);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
        return w(ids.filter(id=>id!==uid&&nivel(id)).map(id=>{const off=G.mes.includes(id)?0:1;return{user_id:id,meses:Array.from({length:Math.min(36,RA[id]||0)},(_,k)=>ym(k+off)).reverse()}}))},
      setConstancia:async()=>w(),
      parejas:async()=>w(st.par.filter(r=>!blocked(r.de)&&!blocked(r.a)&&nivel(r.de===uid?r.a:r.de))),
      parInvite:async id=>{st.par=st.par.filter(r=>!(r.de===uid&&r.a===id));st.par.push({de:uid,a:id,aceptada:true,creado:new Date().toISOString()});save();return w()},
      parAccept:async id=>{const r=st.par.find(r=>r.de===id&&r.a===uid);if(r)r.aceptada=true;save();return w()},
      parDrop:async(de,a)=>{st.par=st.par.filter(r=>!(r.de===de&&r.a===a));save();return w()},
      seg:true,
      follows:async()=>w([...st.fol.map(([id,a])=>({seguidor:uid,seguido:id,aceptado:a})),...st.folMe.filter(([u])=>!blocked(u)).map(([u,a])=>({seguidor:u,seguido:uid,aceptado:a}))]),
      follow:async id=>{const pub=!!P.find(p=>p.user_id===id)?.publico;st.fol=st.fol.filter(r=>r[0]!==id);st.fol.push([id,pub]);save();return w(pub)},
      unfollow:async id=>{st.fol=st.fol.filter(r=>r[0]!==id);save();return w()},
      folAccept:async id=>{const r=st.folMe.find(r=>r[0]===id);if(r)r[1]=true;save();return w()},
      folDrop:async id=>{st.folMe=st.folMe.filter(r=>r[0]!==id);save();return w()},
      folN:async id=>{if(id===uid)return w({seguidores:st.folMe.filter(r=>r[1]).length,siguiendo:st.fol.filter(r=>r[1]).length});if(blocked(id))return w({seguidores:0,siguiendo:0});
        const h=hashN(id);return w({seguidores:12+h%420+(sigoOK(id)?1:0)+(st.folMe.some(r=>r[0]===id)?0:0),siguiendo:5+(h>>3)%180})},
      _nivel:nivel}}

  /* ---------- Arranque perezoso: solo cuando la persona entra a Comunidad ---------- */
  let starting=null;
  async function start(){
    /* si entró con ejemplo y luego inició sesión, se cambia a la base real */
    if(api?.demo&&!IS_SHOT&&!/[?&]social=demo/.test(location.search)&&window.PyCuenta?.cliente?.()?.user&&!start.tried){start.tried=true;api=null;starting=null}
    if(api)return api;if(starting)return starting;
    starting=(async()=>{const forceDemo=IS_SHOT||/[?&]social=demo/.test(location.search),c=window.PyCuenta?.cliente?.();
      if(!forceDemo&&c?.sb&&c.user){const r=realApi(c.sb,c.user.id);try{me=await r.me();await r.check();api=r}catch(e){console.warn("comunidad: base sin tablas, uso ejemplo",e?.message)}}
      if(!api){api=demoApi();me=await api.me()}if(!api.demo){if(!me)autoMe().catch(e=>console.warn(e));else syncGoogle()}await loadRel();loadStories().catch(()=>{});setTimeout(()=>window.PyMsg?.start().catch(()=>{}),0);
      if(!api.demo&&me&&Date.now()-store.get("socPubAt",0)>36e5){store.set("socPubAt",Date.now());api.publish(snapshot()).catch(()=>{})}return api})();
    return starting}
  async function loadRel(){const[r,f]=await Promise.all([api.rel(),api.follows?api.follows().catch(()=>[]):[]]),uid=api.uid;rel={amigos:{},dan:{},entrantes:new Set(),salientes:new Set(),sigo:{},meSiguen:new Set(),folReq:new Set()};
    f.forEach(x=>{if(x.seguidor===uid)rel.sigo[x.seguido]=!!x.aceptado;else if(x.aceptado)rel.meSiguen.add(x.seguidor);else rel.folReq.add(x.seguidor)});
    r.amigos.forEach(x=>{if(x.de===uid)rel.amigos[x.a]=x.nivel;else rel.dan[x.de]=x.nivel});r.sol.forEach(x=>{if(x.a===uid)rel.entrantes.add(x.de);else rel.salientes.add(x.a)});badge()}
  const friendIds=()=>Object.keys(rel.amigos);
  /* Historias de las últimas 24 h, agrupadas por persona (mías y de quienes puedo ver) */
  async function loadStories(){const ss=await api.stories(null);storyBy={};ss.forEach(s=>(storyBy[s.user_id]??=[]).push(s));
    for(const k in seen)if(Date.now()-seen[k]>2*DAY)delete seen[k];store.set("socSeen",seen);badge();return ss}
  const unseenStories=()=>Object.entries(storyBy).some(([u,l])=>u!==api?.uid&&l.some(s=>!seen[s.id]));
  function badge(){const n=rel.entrantes.size;
    /* Solicitudes en la pestaña "Personas" de Comunidad; la pestaña Comunidad de la barra suma solicitudes y mensajes (navBadge) */
    document.querySelectorAll('#subnav a[data-v="friends"]').forEach(a=>{a.querySelector(".so-badge")?.remove();if(n)a.append(el("span",{class:"so-badge","aria-label":t("so.reqN",{n})},String(n)))});
    window.PyMsg?.paint?.();window.navBadge?.()}
  /* Mi cartera compartida se actualiza sola (si tengo perfil), con calma para no escribir en cada clic */
  let pubT=null;function changed(){if(!api||api.demo||!me)return;clearTimeout(pubT);pubT=setTimeout(()=>api.publish(snapshot()).catch(()=>{}),4000)}

  /* ---------- Piezas ---------- */
  let RT=0;const shell=id=>{const v=$("v-"+id);v.innerHTML="";v._t=++RT;return v},live=v=>v._t===RT;
  /* Esqueleto mientras carga (se ve más vivo que "Cargando…") */
  const loading=v=>{const s=el("div",{class:"so-skel","aria-label":t("so.loading")});for(let i=0;i<3;i++)s.append(el("div",{class:"sk-post"},el("i",{class:"sk-a"}),el("i",{class:"sk-l"}),el("i",{class:"sk-l s"}),el("i",{class:"sk-b"})));v.append(s);return s};
  function demoNote(v){if(!api?.demo)return;if(v.id==="v-social"){if(sessionStorage.getItem("socDemoN"))return;sessionStorage.setItem("socDemoN","1")}v.append(el("p",{class:"so-demo small"},t("so.demo")))}
  function errBox(v,e){console.warn(e);v.append(el("p",{class:"so-empty muted"},t("so.err")))}
  const lvlTxt=n=>t({yo:"so.lv.yo",cercano:"so.lv.close",amigo:"so.lv.friend",publico:"so.lv.public"}[n]||"so.lv.none");
  function relBtn(p,after){const id=p.user_id,b=el("button",{class:"btn sm",type:"button"});
    const set=()=>{b.className="btn sm";b.disabled=false;
      if(rel.amigos[id]){b.textContent=t("so.friendsBtn")+" ▾";b.onclick=()=>friendMenu(p,after)}
      else if(rel.entrantes.has(id)){b.classList.add("pri");b.textContent=t("so.accept");b.onclick=async()=>{b.disabled=true;try{await api.accept(id);await loadRel();toast(t("so.nowFriends",{n:p.nombre||p.usuario}));pop(b)}catch(e){toast(t("so.err"))}set();after?.()}}
      else if(rel.salientes.has(id)){b.textContent=t("so.sent");b.onclick=async()=>{b.disabled=true;try{await api.dropReq(api.uid,id);rel.salientes.delete(id);toast(t("so.canceled"))}catch(e){toast(t("so.err"))}set()}}
      else{b.classList.add("pri");b.textContent=t("so.add");b.onclick=async()=>{if(needMe())return;b.disabled=true;
        try{await api.request(id);rel.salientes.add(id);toast(t("so.reqSent"))}catch(e){toast(t("so.err"))}set()}}};
    set();return b}
  const pop=n=>{n.classList.remove("pop");void n.offsetWidth;n.classList.add("pop")};
  /* Seguir: distinto de ser amigos. Solo muestra sus publicaciones; perfil privado → queda «Solicitado» hasta que acepte. */
  const followedIds=()=>Object.keys(rel.sigo).filter(k=>rel.sigo[k]);
  function followBtn(p,onChange){if(!api?.seg)return null;const id=p.user_id,b=el("button",{class:"btn sm so-fol",type:"button"}),nm0=p.nombre||"@"+p.usuario;
    const set=()=>{const s=rel.sigo[id];b.disabled=false;b.classList.toggle("pri",s===undefined);b.classList.toggle("on",s!==undefined);b.setAttribute("aria-pressed",String(s===true));
      b.textContent=t(s===true?"so.followingB":s===false?"so.followReq":"so.follow");b.title=t(s===false?"so.followPend":"so.followNote")};
    b.onclick=async()=>{if(needMe())return;const s=rel.sigo[id];b.disabled=true;
      try{if(s===undefined){const okk=await api.follow(id);rel.sigo[id]=!!okk;toast(okk?t("so.followedT",{n:nm0}):t("so.followAsk"));pop(b)}
        else{await api.unfollow(id);delete rel.sigo[id];if(s)toast(t("so.unfollowed",{n:nm0}))}}catch(e){console.warn(e);toast(t("so.err"))}set();onChange?.()};
    set();return b}
  function friendMenu(p,after){const id=p.user_id;sheet((s,close)=>{s.append(el("h2",{},p.nombre||"@"+p.usuario),el("p",{class:"small muted"},t("so.lvAsk")));
    const seg=el("div",{class:"so-levels"});[["amigo","so.lv.friendS","so.lv.friendD"],["cercano","so.lv.closeS","so.lv.closeD"]].forEach(([k,l,d])=>{
      const o=el("button",{type:"button",class:"so-level","aria-pressed":String(rel.amigos[id]===k)});o.append(el("b",{},t(l)),el("span",{class:"note"},t(d)));
      o.onclick=async()=>{try{await api.setLevel(id,k);rel.amigos[id]=k;toast(t("t.saved"))}catch(e){toast(t("so.err"))}close();after?.()};seg.append(o)});
    const rm=el("button",{class:"btn",type:"button"},t("so.unfriend"));rm.onclick=e=>confirmBtn(e.currentTarget,async()=>{await api.unfriend(id);await loadRel();close();toast(t("so.removed"));after?.()});
    const bl=el("button",{class:"btn ghost danger",type:"button"},t("so.block"));bl.onclick=e=>confirmBtn(e.currentTarget,async()=>{await doBlock(p);close()});
    s.append(seg,el("div",{class:"row wrap so-actions"},rm,bl),el("p",{class:"note"},t("s2.blockD")))})}
  async function doBlock(p){await api.block(p.user_id);const bl=store.get("socBlk",{});bl[p.user_id]=p.usuario;store.set("socBlk",bl);delete storyBy[p.user_id];await loadRel();toast(t("so.blocked"));if(VIEW==="friends")rFriends();else location.hash="#friends"}
  function moreSheet(p){sheet((s,close)=>{s.append(el("h2",{},p.nombre||"@"+p.usuario));const box=el("div",{class:"stack"});
    const r=el("button",{class:"btn",type:"button"},t("so.report"));r.onclick=()=>{close();setTimeout(()=>reportSheet({usuario:p.user_id}),350)};
    const b=el("button",{class:"btn danger",type:"button"},t("so.block"));b.onclick=e=>confirmBtn(e.currentTarget,async()=>{close();await doBlock(p)});box.append(r,b,el("p",{class:"note"},t("s2.blockD")));s.append(box)})}
  function reportSheet(o){sheet((s,close)=>{s.append(el("h2",{},t("so.report")),el("p",{class:"small muted"},t("so.reportS")));
    const box=el("div",{class:"stack"});["so.r.scam","so.r.spam","so.r.abuse","so.r.other"].forEach(k=>{const b=el("button",{class:"btn",type:"button"},t(k));
      b.onclick=async()=>{try{await api.report({...o,motivo:t(k)})}catch(e){}close();toast(t("so.reported"))};box.append(b)});s.append(box)})}
  const realId=id=>/^\d+$/.test(String(id))?id:null;

  /* ---------- Historias (movimientos de 24 h) ---------- */
  function storyBar(profs){const bar=el("div",{class:"st-bar",role:"list","data-noswipe":""});
    const mine=storyBy[api.uid]||[],meP=me||{usuario:"?",user_id:api.uid};
    const add=el("button",{class:"st-item",type:"button",role:"listitem"});const a=ava(meP,"st");if(!mine.length)a.append(el("b",{class:"st-plus","aria-hidden":"true"},"+"));
    add.append(a,el("span",{},t("s2.yourStory")));add.onclick=()=>{if(mine.length)openStories([api.uid],0);else storyComposer()};bar.append(add);
    const ids=Object.keys(storyBy).filter(u=>u!==api.uid&&profs[u]).sort((x,y)=>{const ux=storyBy[x].some(s=>!seen[s.id]),uy=storyBy[y].some(s=>!seen[s.id]);return ux===uy?storyBy[y].at(-1).creado.localeCompare(storyBy[x].at(-1).creado):ux?-1:1});
    ids.forEach((u,i)=>{const b=el("button",{class:"st-item",type:"button",role:"listitem"});b.append(ava(profs[u],"st"),el("span",{},profs[u].nombre?.split(" ")[0]||profs[u].usuario));
      b.onclick=()=>openStories(ids,i);bar.append(b)});
    bar._ids=ids;return bar}
  let stProfs={};
  /* Visor a pantalla completa: toca a la derecha/izquierda, mantén para pausar, desliza abajo para cerrar */
  function openStories(order,gi){if(!order.length||document.querySelector(".st-ov"))return;const back=document.activeElement,shellEl=document.querySelector(".shell");const ov=el("div",{class:"st-ov",role:"dialog","aria-modal":"true","aria-label":t("s2.storyOf",{n:""}).trim()}),box=el("div",{class:"st-box"});ov.append(box);box.addEventListener("focusin",e=>{if(e.target.closest(".st-foot"))paused=true});box.addEventListener("focusout",e=>{if(!e.relatedTarget?.closest?.(".st-foot")&&!document.activeElement?.closest?.(".st-in"))paused=false});
    document.body.append(ov);document.documentElement.classList.add("sheet-open");requestAnimationFrame(()=>ov.classList.add("open"));if(shellEl)shellEl.inert=true;
    let g=gi,i=0,raf=0,el0=0,last=0,paused=false,dead=false;const DUR=5500;
    const firstUnseen=l=>{const k=l.findIndex(s=>!seen[s.id]);return k<0?0:k};i=firstUnseen(storyBy[order[g]]||[]);
    const close=()=>{if(dead)return;dead=true;clearTimeout(hcT);if(shellEl)shellEl.inert=false;back?.focus?.();cancelAnimationFrame(raf);ov.classList.remove("open");removeEventListener("keydown",key);removeEventListener("hashchange",close);
      setTimeout(()=>{ov.remove();if(!document.querySelector(".sheet-wrap,.st-ov"))document.documentElement.classList.remove("sheet-open")},250);
      refreshRings()};
    const key=e=>{if(e.target.matches?.("input")&&e.key!=="Escape")return;if(e.key==="Escape")close();else if(e.key==="ArrowRight")next();else if(e.key==="ArrowLeft")prev()};addEventListener("keydown",key);const hcT=setTimeout(()=>addEventListener("hashchange",close),0);
    function next(){const l=storyBy[order[g]]||[];if(i<l.length-1){i++;show()}else if(g<order.length-1){g++;i=firstUnseen(storyBy[order[g]]||[]);show()}else close()}
    function prev(){if(i>0){i--;show()}else if(g>0){g--;i=0;show()}else{el0=0}}
    function tick(now){if(dead)return;if(!paused)el0+=now-last;last=now;const f=box.querySelector(".st-seg.cur i");if(f)f.style.width=Math.min(100,el0/DUR*100)+"%";if(el0>=DUR){next();return}raf=requestAnimationFrame(tick)}
    function show(){cancelAnimationFrame(raf);const uid=order[g],l=storyBy[uid]||[],s=l[i];if(!s){close();return}seen[s.id]=Date.now();store.set("socSeen",seen);
      const p=uid===api.uid?(me||{usuario:"?"}):stProfs[uid]||{usuario:"?"},mine=uid===api.uid,m=s.mov||{s:s.simbolo,k:"aguanto"};box.innerHTML="";box.className="st-box mood-"+(MOODS[m.k]?m.k:"aguanto");
      const segs=el("div",{class:"st-segs"});l.forEach((x,k)=>{const sg=el("span",{class:"st-seg"+(k<i?" done":k===i?" cur":"")});sg.append(el("i"));segs.append(sg)});
      const who=el("a",{class:"st-who",href:mine?"#me":"#u?"+encodeURIComponent(p.usuario)});who.append(ava({...p,user_id:null},"sm"),el("b",{},p.nombre||"@"+p.usuario),el("span",{},ago(s.creado)));
      const x=el("button",{class:"st-x",type:"button","aria-label":t("s2.close")},"✕");x.onclick=e=>{e.stopPropagation();close()};
      const body=el("div",{class:"st-body"});body.append(el("div",{class:"st-mood","aria-hidden":"true"},MOODS[m.k]||"🧘"),el("div",{class:"st-kind"},t("s2.m."+(MOODS[m.k]?m.k:"aguanto"))));
      if(m.s){const tk=el("div",{class:"st-tk"},el("b",{},lab(m.s)),el("span",{},nm(m.s)));body.append(tk)}
      if(m.g!=null)body.append(el("div",{class:"st-g num"},pctf(m.g),el("small",{}," "+t("s2.gain"))));
      if(s.texto&&!(TXT["s2.m."+m.k]||[]).includes(s.texto))body.append(el("p",{class:"st-tx"},s.texto));
      const foot=el("div",{class:"st-foot"});
      if(mine){const info=el("div",{class:"st-mine"});foot.append(info);
        Promise.all([api.views(s.id).catch(()=>[]),api.likes([s.id]).catch(()=>[]),api.cCounts([s.id]).catch(()=>({}))]).then(([V,L,C])=>{if(dead)return;info.innerHTML="";
          const vb=el("button",{class:"st-stat",type:"button"},"👁 "+t("s2.views",{n:V.length}));vb.onclick=async e=>{e.stopPropagation();if(!premium){toast(t("s2.viewsPrem"));return}
            paused=true;const ps=await api.profiles(V).catch(()=>[]);toast(ps.map(x=>x.nombre||"@"+x.usuario).join(", ")||"—");setTimeout(()=>{paused=false},2500)};info.append(vb,el("span",{class:"st-stat"},L.length?L.map(r=>RE(r.emoji)||"💡").join(""):t("s2.noReacts")));
          const n=C[s.id]||0;if(n){const rb=el("button",{class:"st-del",type:"button"},"💬 "+t("s2.replies",{n}));rb.onclick=e=>{e.stopPropagation();close();setTimeout(()=>commentsSheet(s,me,()=>{}),300)};info.append(rb)}});
        const sh=el("button",{class:"st-del",type:"button"},t("s2.share"));sh.onclick=e=>{e.stopPropagation();paused=true;shareCard(s).finally(()=>{paused=false})};foot.append(sh);
        if(window.PyMsg){const sc=el("button",{class:"st-del",type:"button"},"💬 "+t("m.sendChat"));sc.onclick=async e=>{e.stopPropagation();paused=true;const b=await cardBlob(s);close();if(b)setTimeout(()=>PyMsg.sendImage(b,""),300)};foot.append(sc)}
        const del=el("button",{class:"st-del",type:"button"},t("s2.delStory"));del.onclick=e=>{e.stopPropagation();paused=true;del.onblur=()=>{paused=false};confirmBtn(del,async()=>{await api.delPost(s.id);storyBy[uid]=l.filter(z=>z.id!==s.id);if(!storyBy[uid].length)delete storyBy[uid];
          toast(t("t.deleted"));if(storyBy[uid]){i=Math.min(i,storyBy[uid].length-1);show()}else close()})};foot.append(del)}
      else{const rx=el("div",{class:"st-react"}),mark=k=>rx.querySelectorAll("button").forEach(z=>z.setAttribute("aria-pressed",String(z.dataset.k===k)));
        Object.entries(REACT).forEach(([k,e])=>{const b=el("button",{type:"button","aria-label":t("s2.r."+k),"data-k":k,"aria-pressed":"false"},e);
          b.onclick=async ev=>{ev.stopPropagation();if(!me){close();needMe();return}if(b.getAttribute("aria-pressed")==="true")return;fly(e,b);mark(k);paused=false;try{await api.like(s.id,k);toast(t("s2.reacted"))}catch(er){mark(null);toast(t("so.err"))}};rx.append(b)});
        const rf=el("form",{class:"st-reply"}),ri=el("input",{maxlength:String(CLIM),placeholder:t("s2.reply",{n:p.nombre?.split(" ")[0]||"@"+p.usuario}),"aria-label":t("s2.reply",{n:p.nombre||p.usuario}),enterkeyhint:"send"});rf.append(ri);
        ri.onfocus=()=>{paused=true};ri.onblur=()=>{paused=false};ri.onpointerdown=e=>e.stopPropagation();
        rf.onsubmit=async e=>{e.preventDefault();const tx=ri.value.trim();if(!tx)return;if(!me){close();needMe();return}if(badText(tx)){toast(t("so.noPromise"));return}
          try{await api.comment(s.id,tx.slice(0,CLIM));ri.value="";ri.blur();toast(t("s2.replied"))}catch(er){toast(t("so.err"))}};
        foot.append(rx,rf);if(me)api.view(s.id).catch(()=>{});if(me)api.likes([s.id]).then(L=>{const m=L.find(l=>l.user_id===api.uid);if(m&&!dead)mark(m.emoji)}).catch(()=>{})}
      box.append(segs,el("div",{class:"st-hd"},who,x),body,foot);el0=0;last=performance.now();raf=requestAnimationFrame(tick);x.focus({preventScroll:true})}
    /* gestos */
    let sx=0,sy=0,st0=0;
    box.addEventListener("pointerdown",e=>{if(e.target.closest("button,a,input,form"))return;sx=e.clientX;sy=e.clientY;st0=Date.now();paused=true});
    box.addEventListener("pointerup",e=>{if(e.target.closest("input,form"))return;if(e.target.closest("button,a")){paused=false;return}paused=false;const dy=e.clientY-sy,dx=e.clientX-sx;
      if(dy>90&&Math.abs(dx)<80){close();return}if(Math.abs(dx)>70){dx<0?(g<order.length-1?(g++,i=firstUnseen(storyBy[order[g]]||[]),show()):close()):(g>0?(g--,i=0,show()):0);return}
      if(Date.now()-st0<300){const r=box.getBoundingClientRect();if(e.clientX-r.left<r.width/3)prev();else next()}});
    box.addEventListener("pointercancel",()=>{paused=false});box.addEventListener("pointerleave",()=>{paused=false});box.addEventListener("contextmenu",e=>e.preventDefault());
    show()}
  /* Imagen del movimiento para compartir en otras redes (sin montos) */
  async function shareCard(s){const blob=await cardBlob(s);if(!blob)return;const m=s.mov||{s:s.simbolo},f=new File([blob],"py-"+(m.s||"mov")+".png",{type:"image/png"});
    try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f],title:"Seed"});return}}catch(e){if(e?.name==="AbortError")return}
    const a=el("a",{href:URL.createObjectURL(blob),download:f.name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(t("s2.saved"))}
  async function cardBlob(s){const m=s.mov||{s:s.simbolo,k:"aguanto"},k=MOODS[m.k]?m.k:"aguanto",W=1080,H=1920,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
    x.fillStyle={bien:"#0a0a0a",mal:"#b81f15",compre:"#1f1f1f",vendi:"#3a3a3a",aguanto:"#2a2a2a"}[k];x.fillRect(0,0,W,H);
    x.fillStyle="rgba(255,255,255,.14)";x.beginPath();x.arc(W-60,180,320,0,7);x.fill();x.textAlign="center";x.fillStyle="#fff";
    const F=getComputedStyle(document.body).fontFamily;x.font=`280px ${F}`;x.fillText(MOODS[k],W/2,680);
    x.font=`800 92px ${F}`;x.fillText(t("s2.m."+k),W/2,860);if(m.s){x.font=`800 200px ${F}`;x.fillText(lab(m.s),W/2,1080);x.font=`500 54px ${F}`;x.globalAlpha=.85;x.fillText(nm(m.s),W/2,1160);x.globalAlpha=1}
    if(m.g!=null){x.font=`800 120px ${F}`;x.fillText(pctf(m.g),W/2,1340)}
    if(s.texto&&!(TXT["s2.m."+k]||[]).includes(s.texto)){x.font=`600 52px ${F}`;const words=s.texto.slice(0,SLIM).split(/\s+/).map(w=>w.slice(0,24));let line="",y=1480;for(const w of words){if(x.measureText(line+w).width>860){x.fillText(line.trim(),W/2,y);y+=66;line=""}line+=w+" "}x.fillText(line.trim(),W/2,y)}
    x.font=`700 46px ${F}`;x.fillText("Seed",W/2,H-150);x.font=`400 34px ${F}`;x.globalAlpha=.85;x.fillText(t("s2.cardFoot"),W/2,H-95);x.globalAlpha=1;
    return new Promise(r=>c.toBlob(r,"image/png"))}
  /* El emoji sube flotando (como en las redes) */
  function fly(e,from){const r=from.getBoundingClientRect(),f=el("span",{class:"fly","aria-hidden":"true"},e);f.style.left=r.left+r.width/2+"px";f.style.top=r.top+"px";document.body.append(f);setTimeout(()=>f.remove(),1100)}
  function refreshRings(){document.querySelectorAll(".so-ava[data-u]").forEach(a=>{const l=storyBy[a.dataset.u];if(!l){a.classList.remove("ring","seen");return}a.classList.toggle("seen",l.every(x=>seen[x.id]))});
    const bar=document.querySelector("#v-social .st-bar");if(bar&&!storyBy[api.uid]){const a=bar.querySelector(".st-item .so-ava");if(a&&!a.querySelector(".st-plus"))a.append(el("b",{class:"st-plus","aria-hidden":"true"},"+"))}badge()}

  /* Crear: historia de un movimiento o publicación */
  /* «Crear» también ofrece «Nuevo grupo» (prueba de usabilidad 2, Ana). Sin cuenta se ven las 3 opciones y cada una
     explica que pide cuenta, en vez de cortar con el aviso antes de saber qué se podía crear. */
  function create(after){const inv=!!window.PyInvitado?.es();
    const abrir=()=>sheet((s,close)=>{s.append(el("h2",{},t("s2.create")));const box=el("div",{class:"cr-opts"});
      const o=(ic,k,d,fn)=>{const b=el("button",{class:"cr-opt",type:"button"},el("span",{class:"cr-ic","aria-hidden":"true"},ic),el("span",{class:"stack0"},el("b",{},t(k)),el("span",{class:"note"},t(d))));b.onclick=()=>{close();setTimeout(fn,300)};box.append(b)};
      const pide=m=>()=>window.PyInvitado.aviso(m);
      o("⚡","s2.cStory","s2.cStoryD",inv?pide("comunidad"):()=>storyComposer(after));o("✍️","s2.cPost","s2.cPostD",inv?pide("comunidad"):()=>compose(after));
      o("👥","g.new","g.newD",inv?pide("grupos"):()=>window.PyMsg?.nuevoGrupo?.());s.append(box)});
    if(inv)return abrir();
    start().then(()=>{if(needMe())return;abrir()}).catch(()=>toast(t("so.err")))}
  function storyComposer(after){if(needMe())return;start().then(()=>{const syms=[...new Set(holdings.map(h=>h.s))].filter(x=>D.precios[x]);
    sheet((s,close)=>{s.append(el("h2",{},t("s2.cStory")));if(!syms.length){s.append(el("p",{class:"muted"},t("s2.noHold")),el("a",{class:"btn pri",href:"#portfolio"},t("so.nav.money")));return}
      let sym=syms.length===1?syms[0]:null,k=null;const pv=el("div",{class:"st-prev"});
      const symBox=el("div",{class:"cr-chips","data-noswipe":""});syms.forEach(x=>{const b=el("button",{type:"button",class:"chip","aria-pressed":String(x===sym)},lab(x));b.onclick=()=>{sym=x;symBox.querySelectorAll("button").forEach(z=>z.setAttribute("aria-pressed",String(z===b)));draw()};symBox.append(b)});
      const mBox=el("div",{class:"cr-chips"});Object.entries(MOODS).forEach(([m,e])=>{const b=el("button",{type:"button",class:"chip","aria-pressed":String(m===k)},e+" "+t("s2.m."+m));b.onclick=()=>{k=m;mBox.querySelectorAll("button").forEach(z=>z.setAttribute("aria-pressed",String(z===b)));draw()};mBox.append(b)});
      const go=el("button",{class:"btn pri big",type:"button",disabled:""},t("s2.upload"));
      const ta=el("input",{class:"so-in",maxlength:String(SLIM),placeholder:t("s2.storyPh")}),pc=el("label",{class:"so-switch"}),ck=el("input",{type:"checkbox"});ck.checked=false;
      pc.append(ck,el("span",{},el("b",{},t("s2.showPct"))));ta.oninput=draw;ck.onchange=draw;
      function draw(){go.disabled=!(sym&&k);pv.innerHTML="";if(!sym||!k){pv.className="st-prev mood-aguanto empty";pv.append(el("div",{class:"st-mood"},k?MOODS[k]:"✨"),el("p",{class:"st-tx"},t("s2.pickBoth")));return}const g=ck.checked?myGain(sym):null;pv.className="st-prev mood-"+k;pv.append(el("div",{class:"st-mood"},MOODS[k]),el("div",{class:"st-kind"},t("s2.m."+k)),el("div",{class:"st-tk"},el("b",{},lab(sym)),el("span",{},nm(sym))));
        if(g!=null)pv.append(el("div",{class:"st-g num"},pctf(g),el("small",{}," "+t("s2.gain"))));if(ta.value.trim())pv.append(el("p",{class:"st-tx"},ta.value.trim()))}
      go.onclick=async()=>{if(!sym||!k)return;const tx=ta.value.trim();if(tx&&badText(tx)){toast(t("so.noPromise"));return}go.disabled=true;
        const g=ck.checked?myGain(sym):null,mov={s:sym,k,...(g!=null?{g}:{})};
        try{const st=await api.story(tx||t("s2.m."+k),mov);(storyBy[api.uid]??=[]).push(st);close();toast(t("s2.uploaded"));if(after)after();else if(VIEW==="social")rFeed(true)}catch(e){go.disabled=false;toast(t("so.err"))}};
      s.append(pv,el("label",{class:"lbl"},t("s2.pickSym")),symBox,el("label",{class:"lbl"},t("s2.pickMood")),mBox,ta,pc,el("p",{class:"note so-aud"},"👁 "+aud()),el("p",{class:"note"},t("so.rules")),go);draw()})}).catch(()=>toast(t("so.err")))}

  /* ---------- Publicaciones ---------- */
  function postCard(p,prof,likes,cc){const mine=p.user_id===api.uid,c=el("article",{class:"so-post"}),hd=el("div",{class:"so-ph"});
    const who=el("a",{class:"so-who",href:mine?"#me":"#u?"+encodeURIComponent(prof?.usuario||"")}),av=ava(prof?{...prof,user_id:p.user_id}:null);
    if(storyBy[p.user_id])av.onclick=e=>{e.preventDefault();e.stopPropagation();stProfs[p.user_id]=prof;openStories([p.user_id],0)};
    who.append(av,el("span",{class:"stack0"},el("b",{},prof?.nombre||"@"+(prof?.usuario||"?")),el("span",{class:"so-meta note"},el("span",{class:"so-handle"},"@"+(prof?.usuario||"?")),el("span",{class:"so-time"},"\u00a0· "+ago(p.creado)))));
    const more=el("button",{class:"ob so-more",type:"button","aria-label":t("so.opts")},"···");
    more.onclick=()=>{if(mine)confirmBtn(more,async()=>{await api.delPost(p.id);c.remove();toast(t("t.deleted"))});else reportSheet({usuario:p.user_id,post_id:realId(p.id)})};
    hd.append(who,more);c.append(hd);
    /* "Foto" de la publicación: el movimiento o la acción mencionada, grande y con color */
    const sym=p.mov?.s||p.simbolo;if(sym&&D.precios[sym]){const m=p.mov,pc=D.precios[sym],mt=el("div",{class:"so-media mood-"+(m&&MOODS[m.k]?m.k:pc.cambio>=0?"up":"down")});
      mt.append(el("span",{class:"md-tk"},el("b",{},lab(sym)),el("span",{},nm(sym))));
      if(m&&MOODS[m.k])mt.append(el("span",{class:"md-mood"},MOODS[m.k]+" "+t("s2.m."+m.k)));
      mt.append(m?.g!=null?el("span",{class:"md-big num"},pctf(m.g),el("small",{}," "+t("s2.gain"))):el("span",{class:"md-big num"},pctf(pc.cambio),el("small",{}," "+t("so.today"))));mt.append(el("a",{class:"md-link",href:"#market?"+encodeURIComponent(sym)},t("s2.seeCo",{s:lab(sym)})+" ›"));c.append(mt)}
    const tx=el("p",{class:"so-text"+(p.texto.length<90&&!sym?" big":"")});richText(tx,p.texto);c.append(tx);
    /* reacciones: 💡 me sirvió (también con doble toque) + otras */
    const L=likes.filter(l=>l.post_id===p.id);let my=L.find(l=>l.user_id===api.uid)?.emoji||null;const others=L.filter(l=>l.user_id!==api.uid);
    const acts=el("div",{class:"so-acts"}),lk=el("button",{class:"so-act",type:"button"}),rx=el("button",{class:"so-act",type:"button","aria-label":t("s2.react"),"aria-haspopup":"menu","aria-expanded":"false"}),cm=el("button",{class:"so-act",type:"button"}),sum=el("span",{class:"so-sum note"});
    const draw=()=>{const all=[...others.map(l=>l.emoji),...(my?[my]:[])],nU=all.filter(e=>e==="util").length;lk.innerHTML="";lk.append(el("span",{class:"e"},"💡"),el("span",{},t("s2.r.util")+(nU?" · "+nU:"")));lk.setAttribute("aria-pressed",String(my==="util"));
      rx.innerHTML="";rx.append(el("span",{class:"e"},my&&my!=="util"?RE(my):"☺"),el("span",{},my&&my!=="util"?(REACT[my]?t("s2.r."+my):""):"+"));rx.setAttribute("aria-pressed",String(!!my&&my!=="util"));
      const cnt={};all.filter(e=>e!=="util").forEach(e=>cnt[e]=(cnt[e]||0)+1);const ks=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]);sum.textContent=ks.length?ks.slice(0,3).map(k=>RE(k)).join("")+" "+Object.values(cnt).reduce((a,b)=>a+b,0):""};
    let busy=false;const setR=async e=>{if(needMe()||busy)return;busy=true;const old=my;my=my===e?null:e;draw();if(my)navigator.vibrate?.(12);try{await api.like(p.id,my)}catch(er){my=old;draw();toast(t("so.err"))}busy=false};
    lk.onclick=()=>{setR("util");if(my==="util")pop(lk)};
    rx.onclick=()=>picker(rx,e=>{setR(e);fly(RE(e),rx)});
    /* mantener pulsado 💡 (o la publicación) abre las reacciones rápidas, como en las redes */
    const hold=n=>{let tm=0,x0=0,y0=0;n.addEventListener("pointerdown",e=>{if(e.button>0||(n===c&&e.target.closest("a,button,input")))return;x0=e.clientX;y0=e.clientY;tm=setTimeout(()=>{tm=0;n.dataset.held="1";navigator.vibrate?.(15);picker(rx,k=>{setR(k);fly(RE(k),rx)})},480)});
      const stop=()=>{clearTimeout(tm);tm=0};n.addEventListener("pointerup",stop);n.addEventListener("pointercancel",stop);n.addEventListener("pointermove",e=>{if(tm&&Math.hypot(e.clientX-x0,e.clientY-y0)>10)stop()});
      n.addEventListener("contextmenu",e=>{if(n.dataset.held||tm)e.preventDefault()});n.addEventListener("click",e=>{if(n.dataset.held){e.stopImmediatePropagation();e.preventDefault();delete n.dataset.held}},true)};hold(lk);hold(c);
    let n=cc||0;const drawC=()=>{cm.innerHTML="";cm.setAttribute("aria-label",n?t("s2.comments")+": "+n:t("s2.comments"));cm.append(el("span",{class:"e","aria-hidden":"true"},"💬"),el("span",{},n?String(n):t("s2.comments")))};drawC();
    cm.onclick=()=>commentsSheet(p,prof,k=>{n=k;drawC();drawV()});
    const vc=el("button",{class:"so-vc",type:"button"});const drawV=()=>{vc.hidden=!n;vc.textContent=n===1?t("s2.viewC1"):t("s2.viewCN",{n})};drawV();vc.onclick=cm.onclick;
    const sv=el("button",{class:"so-act so-save",type:"button","aria-label":t("s2.save")});const drawS=()=>{const on=!!saved()[p.id];sv.setAttribute("aria-pressed",String(on));sv.innerHTML='<svg viewBox="0 0 24 24" class="ico bm"><path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.5-6.5 4.5v-16a1 1 0 0 1 1-1z"/></svg>'};drawS();
    sv.onclick=()=>{const S=saved();if(S[p.id])delete S[p.id];else{S[p.id]={p,prof:prof?{user_id:prof.user_id,usuario:prof.usuario,nombre:prof.nombre}:null,at:Date.now()};const ks=Object.keys(S);if(ks.length>100)delete S[ks.sort((a,b)=>S[a].at-S[b].at)[0]];toast(t("s2.savedPost"));pop(sv)}store.set("socSaved",S);drawS();if(VIEW==="me"&&profTab==="saved")route()};
    const shb=el("button",{class:"so-act so-share",type:"button","aria-label":t("m.sendTo")});shb.innerHTML='<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M21 3 10 14"/><path d="M21 3 14.5 21l-4.5-7-7-4.5z"/></svg>';shb.onclick=()=>window.PyMsg?.share({t:"post",id:p.id,u:prof?.usuario||"",x:String(p.texto||"").slice(0,140),s:p.mov?.s||p.simbolo||undefined});
    draw();if(api.v2)acts.append(lk,rx,cm,shb,sum,sv);else acts.append(lk,shb,sum,sv);c.append(acts);if(api.v2)c.append(vc);
    /* doble toque = me sirvió, con corazón… bueno, bombillo grande */
    let lastTap=0;c.addEventListener("click",e=>{if(e.target.closest("a,button"))return;const now=Date.now();if(now-lastTap<320){lastTap=0;if(my!=="util")setR("util");const b=el("span",{class:"so-burst","aria-hidden":"true"},"💡");c.append(b);setTimeout(()=>b.remove(),900)}else lastTap=now});
    return c}
  function picker(anchor,cb){document.querySelector(".so-pick")?.remove();const pk=el("div",{class:"so-pick so-pick2",role:"menu","aria-label":t("s2.react")}),fin=()=>{pk.remove();anchor.setAttribute("aria-expanded","false");removeEventListener("pointerdown",off,true)};
    QUICK.forEach(k=>{const b=el("button",{type:"button",role:"menuitem","aria-label":RNAME(k),title:RNAME(k)},RE(k));b.onclick=ev=>{ev.stopPropagation();fin();cb(k)};pk.append(b)});
    /* + abre el selector completo, como en WhatsApp */
    const more=el("button",{type:"button",role:"menuitem",class:"so-pk-more","aria-label":t("emo.more"),title:t("emo.more")},"+");more.onclick=ev=>{ev.stopPropagation();fin();window.PyEmoji?.open({anchor,keep:false,title:t("s2.react"),onPick:e=>cb(e)})};pk.append(more);
    anchor.closest(".so-acts").append(pk);if(anchor.getBoundingClientRect().top<(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-h"))||64)+140)pk.classList.add("down");anchor.setAttribute("aria-expanded","true");pk.firstChild?.focus({preventScroll:true});
    pk.onkeydown=e=>{const b=[...pk.querySelectorAll("button")],i=b.indexOf(document.activeElement);if(e.key==="Escape"){e.stopPropagation();fin();anchor.focus()}else if(/Arrow(Right|Left)/.test(e.key)){e.preventDefault();b[(i+(e.key==="ArrowRight"?1:b.length-1))%b.length].focus()}};
    const off=e=>{if(!pk.contains(e.target))fin()};setTimeout(()=>addEventListener("pointerdown",off,true),0)}
  function commentsSheet(p,prof,onCount){sheet((s,close)=>{s.classList.add("so-csheet");s.append(el("h2",{},t("s2.comments")));const list=el("div",{class:"so-clist"});s.append(list);
    const by={};if(me)by[api.uid]=me;if(prof)by[p.user_id]=prof;
    const draw=async()=>{list.innerHTML="";loading(list);let cs=[];try{cs=await api.comments(p.id);const need=[...new Set(cs.map(c=>c.user_id))].filter(u=>!by[u]);if(need.length)(await api.profiles(need)).forEach(x=>by[x.user_id]=x)}catch(e){list.innerHTML="";errBox(list,e);return}
      list.innerHTML="";onCount(cs.length);if(!cs.length){list.append(el("p",{class:"so-empty muted"},t("s2.noComments")));return}
      cs.forEach(c=>{const u=by[c.user_id]||{usuario:"…"},r=el("div",{class:"so-cm"}),tx=el("p",{});tx.append(el("b",{},u.nombre||"@"+u.usuario)," ");richText(tx,c.texto);
        const meta=el("span",{class:"note"},ago(c.creado));r.append(ava({...u,user_id:null},"sm"),el("div",{class:"stack0"},tx,meta));
        if(c.user_id===api.uid||p.user_id===api.uid){const d=el("button",{class:"ob so-more",type:"button","aria-label":t("mkt.del")},"✕");d.onclick=()=>confirmBtn(d,async()=>{await api.delComment(c.id);toast(t("t.deleted"));draw()});r.append(d)}
        else{const rp=el("button",{class:"ob so-more",type:"button","aria-label":t("so.report")},"···");rp.onclick=()=>reportSheet({usuario:c.user_id,post_id:realId(p.id)});r.append(rp)}list.append(r)})};
    const form=el("form",{class:"so-cform"}),inp=el("input",{class:"so-in",maxlength:String(CLIM),placeholder:t("s2.commentPh"),"aria-label":t("s2.commentPh")}),go=el("button",{class:"btn pri",type:"submit"},t("s2.send"));
    form.append(ava(me?{...me,user_id:null}:null,"sm"),inp,...(window.PyEmoji?[PyEmoji.button(inp,"so-emo")]:[]),go);s.append(form);mentionAC(inp);
    form.onsubmit=async e=>{e.preventDefault();window.PyEmoji?.close();if(needMe()){close();return}const tx=inp.value.trim();if(!tx)return;if(badText(tx)){toast(t("so.noPromise"));return}go.disabled=true;
      try{await api.comment(p.id,tx.slice(0,CLIM));inp.value="";toast(t("s2.commented"));await draw()}catch(er){toast(t("so.err"))}go.disabled=false};
    draw()})}
  async function postList(box,ids,emptyKey,ads,end){box.innerHTML="";loading(box);
    try{const ps=typeof ids==="string"?await api.postsBy(ids):await api.posts(ids),uids=[...new Set(ps.map(p=>p.user_id))],pids=ps.map(p=>p.id),[profs,likes,cc]=await Promise.all([api.profiles(uids.filter(u=>u!==api.uid)),api.likes(pids),api.cCounts(pids).catch(()=>({}))]);
      const by=Object.fromEntries(profs.map(p=>[p.user_id,p]));if(me)by[api.uid]=me;box.innerHTML="";Object.assign(stProfs,by);
      if(!ps.length){box.append(el("p",{class:"so-empty muted"},t(emptyKey)));return}ps.forEach((p,i)=>{box.append(postCard(p,by[p.user_id],likes,cc[p.id]));if(ads&&!premium&&(i===3||(i>3&&(i-3)%8===0))&&i<ps.length-1&&window.PyAnuncios)box.append(PyAnuncios.espacio("normal"))});
      if(end&&ps.length<6){const car=el("div",{class:"so-people","data-noswipe":""});api.discover().then(xs=>{xs.filter(x=>!rel.amigos[x.user_id]&&!rel.salientes.has(x.user_id)).slice(0,8).forEach(x=>car.append(personCard(x)));if(car.children.length)car.before(el("h2",{class:"h3 so-h"},t("s2.moreFeed")))}).catch(()=>{});box.append(car)}
      if(end)box.append(el("div",{class:"so-end"},el("span",{class:"so-endic","aria-hidden":"true"},"✓"),el("b",{},t("s2.caught")),el("span",{class:"note"},t("s2.caughtS")),el("a",{class:"btn sm",href:"#top"},t("s2.topT"))),el("p",{class:"note so-legal"},t("s2.legal")))}
    catch(e){box.innerHTML="";errBox(box,e)}}

  /* Escribir una publicación */
  function compose(after,pre){start().then(()=>{if(needMe())return;
    sheet((s,close)=>{s.append(el("h2",{},t("so.newPost")));const ta=el("textarea",{class:"so-ta",maxlength:String(LIM),rows:"5",placeholder:t("so.postPh")}),cnt=el("span",{class:"note num"},"0 / "+LIM);
      const sel=el("select",{class:"so-symsel"});sel.append(el("option",{value:""},t("so.noSym")));mySyms().forEach(x=>sel.append(el("option",{value:x},lab(x)+" · "+nm(x))));
      const go=el("button",{class:"btn pri big",type:"button",disabled:""},t("so.publish"));
      mentionAC(ta);ta.oninput=()=>{const n=ta.value.trim().length;cnt.textContent=ta.value.length+" / "+LIM;go.disabled=!n};if(pre?.sym&&!mySyms().includes(pre.sym))sel.append(el("option",{value:pre.sym},lab(pre.sym)+" · "+nm(pre.sym)));if(pre?.sym)sel.value=pre.sym;if(pre?.text){ta.value=pre.text;ta.oninput()}
      go.onclick=async()=>{const tx=ta.value.trim();if(!tx||go.disabled)return;if(badText(tx)){toast(t("so.noPromise"));return}
        go.disabled=true;window.PyEmoji?.close();try{await api.post(tx.slice(0,LIM),sel.value);close();toast(t("so.posted"));after?.()}catch(e){go.disabled=false;toast(t("so.err"))}};
      const lb=el("label",{class:"lbl"},t("so.symQ"));const tools=el("div",{class:"so-tatools"},...(window.PyEmoji?[PyEmoji.button(ta,"so-emo")]:[]),cnt);s.append(el("p",{class:"note so-aud"},"👁 "+aud()),ta,tools,el("p",{class:"note"},t("so.rules")),lb,sel,go);setTimeout(()=>ta.focus(),300)})}).catch(()=>toast(t("so.err")))}

  /* Reparto de una persona (lo que yo puedo ver) */
  function holdingsBox(c,m,nivel){const box=el("div",{class:"so-hold"});
    box.append(el("div",{class:"row between"},el("h2",{class:"h3"},t("so.portfolio")),el("span",{class:"so-lvpill note"},lvlTxt(nivel))));
    if(!c||!c.pesos?.length){box.append(el("p",{class:"muted small"},t(c?"so.noHold":"so.private")));return box}
    const mv=Object.fromEntries((m?.montos||[]).map(x=>[x.s,x.v])),best=c.pesos.filter(x=>x.g!=null).sort((a,b)=>b.g-a.g)[0];
    const yo=nivel==="yo",K=k=>t(yo&&TXT[k+"Me"]?k+"Me":k);
    /* dona con el reparto: se entiende de un vistazo */
    const don=el("div",{class:"so-donut"});let acc=0;const stops=c.pesos.map((x,k)=>{const a=acc;acc+=x.p;return`${col(k)} ${a}% ${acc}%`});don.style.background=`conic-gradient(${stops.join(",")}${acc<100?`,var(--sunk) ${acc}% 100%`:""})`;
    const mid=el("div",{class:"so-dmid"});if(m?.total!=null)mid.append(el("b",{class:"so-total num"},money(m.total*fxNow())));if(c.ganancia!=null)mid.append(el("span",{class:"num "+(c.ganancia>=0?"up":"dn")},pctf(c.ganancia)));
    don.append(mid);box.append(don);
    if(c.ganancia!=null)box.append(el("div",{class:"note so-gl"},K("so.gainAll")+" ",el("b",{class:"num "+(c.ganancia>=0?"up":"dn")},pctf(c.ganancia))));
    const list=el("div",{class:"so-rows"});c.pesos.forEach((x,k)=>{const cash=x.s==="CASH",r=el(cash?"div":"a",{class:"so-row",...(cash?{}:{href:"#market?"+encodeURIComponent(x.s)})});
      const bar=el("span",{class:"so-bar"});bar.style.setProperty("--w",Math.max(2,Math.min(100,x.p))+"%");bar.style.setProperty("--c",col(k));
      const nmEl=el("span",{class:"stack0"},el("b",{},cash?t("so.cash"):lab(x.s)),el("span",{class:"note"},cash?"":nm(x.s)));
      const right=el("span",{class:"r stack0"},el("b",{class:"num"},fix(x.p,1)+" %"));if(mv[x.s]!=null)right.append(el("span",{class:"note num"},money(mv[x.s]*fxNow())));
      const g=x.g!=null?el("span",{class:"num so-g "+(x.g>=0?"up":"dn")},pctf(x.g)):el("span",{class:"so-g"});r.append(nmEl,bar,g,right);list.append(r)});box.append(list);
    if(best&&best.g>=20)box.append(el("a",{class:"so-best",href:"#market?"+encodeURIComponent(best.s)},t(yo?"so.bestMe":"so.best",{s:lab(best.s),g:pctf(best.g)})));
    if(c.actualizado&&!yo)box.append(el("p",{class:"note"},t("so.updated",{x:ago(c.actualizado)})));box.append(el("p",{class:"note so-disc"},K("so.disc")));return box}

  /* Cabecera de perfil, estilo red social: foto, números, nombre, bio y botones */
  function profHead(p,isMe,after,stats){const h=el("div",{class:"so-head"}),av=ava({...p,user_id:isMe?api.uid:p.user_id},"big");
    const sid=isMe?api.uid:p.user_id;if(storyBy[sid]){av.classList.add("tap");av.onclick=()=>{stProfs[sid]=p;openStories([sid],0)}}
    const nums=el("div",{class:"so-stats"});stats.forEach(([v,k,cls])=>nums.append(el("div",{},el("b",{class:"num "+(cls||"")},v),el("span",{},t(k)))));
    h.append(av,nums);const tx=el("div",{class:"so-hname"});tx.append(el("h1",{},p.nombre||"@"+p.usuario),el("span",{class:"note"},"@"+p.usuario+" · "+t(p.publico?"so.public":"so.privateP")));
    if(p._fol)tx.append(el("span",{class:"so-folline"},t("so.folLine",{a:Number(p._fol.seguidores||0).toLocaleString(loc()),b:Number(p._fol.siguiendo||0).toLocaleString(loc())})));
    if(isMe&&premium)tx.append(el("span",{class:"pill-pr so-prb"},"★ Premium"));if(p.mostrar?.bot===true){const tb=el("button",{class:"so-testb",type:"button"},"🤖 "+t("so.botTag"));tb.onclick=()=>toast(t("so.botD"));tx.append(tb)}if(p._racha>0)tx.append(el("span",{class:"so-streak"},"🔥 "+t(p._racha===1?"s2.streak1":"s2.streak",{n:p._racha})));if(p.bio)tx.append(el("p",{class:"so-bio"},p.bio));h.append(tx);
    const act=el("div",{class:"so-hact"});
    if(isMe){const ed=el("button",{class:"btn sm",type:"button"},t("so.edit"));ed.onclick=()=>editMe(after);const pv=el("button",{class:"btn sm ghost",type:"button","aria-label":t("s2.privT")},"🔒");pv.onclick=privacySheet;const cr=el("button",{class:"btn sm pri",type:"button"},"+ "+t("s2.nav.create"));cr.onclick=()=>create(after);act.append(ed,cr,pv)}
    else{act.append(relBtn(p,after));const fb=followBtn(p,after);if(fb)act.append(fb);if(rel.amigos[p.user_id]){const dm=el("a",{class:"btn sm",href:"#chat?"+encodeURIComponent(p.usuario)},"💬 "+t("m.msg"));act.append(dm)}const mo=el("button",{class:"btn sm ghost",type:"button","aria-label":t("so.opts")},"···");mo.onclick=()=>moreSheet(p);act.append(mo)}
    h.append(act);if(!isMe&&rel.amigos[p.user_id])h.append(el("p",{class:"note so-rel"},t("so.youShowL",{l:t(rel.amigos[p.user_id]==="cercano"?"so.lvShowClose":"so.lvShowFriend")})));
    return h}

  /* ---------- Vistas ---------- */
  function tabsUnder(items,cur,on){const tb=el("div",{class:"so-tabs",role:"tablist"});items.forEach(([k,l])=>{const b=el("button",{type:"button",role:"tab","aria-selected":String(cur===k)},t(l));b.onclick=()=>on(k);tb.append(b)});return tb}
  async function rFeed(quiet){const v=shell("social");
    if(feedTab==="following"&&api&&!api.seg)feedTab="friends";
    const top=el("div",{class:"so-feedtop"});top.append(el("h1",{class:"so-logo"},t("so.nav.comm")),tabsUnder([["friends","so.tabFriends"],...(api?.seg===false?[]:[["following","so.tabFollowing"]]),["discover","so.tabDiscover"]],feedTab,k=>{feedTab=k;store.set("socTab",k);rFeed(true)}));
    const bell=el("button",{class:"so-bell",type:"button","aria-label":t("s2.act")},el("span",{"aria-hidden":"true"}));bell.firstChild.innerHTML='<svg viewBox="0 0 24 24" class="so-ic"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';bell.title=t("s2.act");bell.onclick=()=>activitySheet(bell);top.insertBefore(bell,top.children[1]);{const tp=el("a",{class:"so-bell so-topb",href:"#top","aria-label":t("s2.topT"),title:t("s2.topT")});tp.innerHTML='<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3 4M16.5 6h3a3 3 0 0 1-3 4M12 13.5V17M8.5 20.5h7M10 17h4"/></svg>';top.insertBefore(tp,bell)}v.append(top);
    const sk=quiet?null:loading(v);
    try{await start();await loadStories()}catch(e){sk?.remove();errBox(v,e);return}if(!live(v))return;sk?.remove();demoNote(v);
    const sids=Object.keys(storyBy).filter(u=>u!==api.uid),profs=Object.fromEntries((await api.profiles(sids).catch(()=>[])).map(p=>[p.user_id,p]));Object.assign(stProfs,profs);if(!live(v))return;
    v.append(storyBar(profs));if(me)loadAct().then(n=>{bell.querySelector(".so-badge")?.remove();if(n)bell.append(el("span",{class:"so-badge"},String(Math.min(n,99))))}).catch(()=>{});
    if(!me)v.append(onbCard());
    else{const cp=el("button",{class:"so-compose",type:"button"});cp.append(ava(me),el("span",{class:"muted"},t("so.postPh")),el("span",{class:"so-cpic","aria-hidden":"true"},"⚡"));cp.onclick=()=>create(()=>rFeed(true));v.append(cp)}
    if(friendIds().length<3)v.append(el("a",{class:"so-findp",href:"#friends"},el("span",{"aria-hidden":"true"},"🔍"),el("span",{class:"stack0"},el("b",{},t("so.findT")),el("span",{class:"note"},t(rel.entrantes.size?"so.findReq":"so.findD",{n:rel.entrantes.size}))),el("span",{"aria-hidden":"true"},"›")));
    if(feedTab==="discover"){const ppl=el("div",{class:"so-people","data-noswipe":""});const hh=el("h2",{class:"h3 so-h"},t("so.people"));v.append(hh,ppl);
      api.discover().then(ps=>{ps.filter(p=>!rel.amigos[p.user_id]).slice(0,10).forEach(p=>ppl.append(personCard(p)));if(!ppl.children.length){hh.remove();ppl.remove()}}).catch(()=>{})}
    const as=el("aside",{class:"so-aside"});v.append(as);if(matchMedia("(min-width:1100px)").matches)fillAside(as);
    const box=el("div",{class:"so-feed"});v.append(box);
    await postList(box,feedTab==="friends"?[api.uid,...friendIds()]:feedTab==="following"?followedIds():null,feedTab==="friends"?"so.emptyFriends":feedTab==="following"?"so.emptyFollowing":"so.emptyAll",true,true);if(!live(v))return;window.PyIdeas?.feed(v,box).catch(e=>console.warn(e));
    if(!store.get("socDblTip",false)&&box.querySelector(".so-post")){if(dblF)removeEventListener("scroll",dblF);const f=dblF=()=>{if(scrollY<300)return;removeEventListener("scroll",f);if(VIEW!=="social"||store.get("socDblTip",false))return;store.set("socDblTip",true);toast(t("s2.dbl"))};addEventListener("scroll",f,{passive:true})}}
  /* Columna derecha (computador): quizá conozcas + top de constancia */
  async function fillAside(as){try{const [ps,top]=await Promise.all([api.discover(),api.top()]);const sug=ps.filter(p=>!rel.amigos[p.user_id]&&!rel.salientes.has(p.user_id)).slice(0,4);
      if(sug.length){const c=el("section",{class:"so-sec"});c.append(el("h2",{class:"h3"},t("so.people")));sug.forEach(p=>c.append(personRow(p,[relBtn(p,()=>{})])));as.append(c)}
      const st=top.filter(r=>r.racha>0).sort((x,y)=>y.racha-x.racha).slice(0,3),by=Object.fromEntries((await api.profiles(st.map(r=>r.user_id).filter(u=>u!==api.uid))).map(p=>[p.user_id,p]));if(me)by[api.uid]=me;
      if(st.length){const c=el("section",{class:"so-sec"});c.append(el("h2",{class:"h3"},t("s2.tSteady")));st.forEach((r,k)=>{const p=by[r.user_id];if(!p)return;const a=el("a",{class:"so-asrow",href:r.user_id===api.uid?"#me":"#u?"+encodeURIComponent(p.usuario)});
        a.append(el("span",{},["🥇","🥈","🥉"][k]),el("b",{},p.nombre||"@"+p.usuario),el("span",{class:"so-tv num"},"🔥 "+r.racha));c.append(a)});c.append(el("a",{class:"link",href:"#top"},t("s2.topT")+" ›"));as.append(c)}
      as.append(el("p",{class:"note"},t("s2.legal")))}catch(e){}}
  /* Tarjeta de "personas para seguir" (como las sugerencias de Instagram) */
  function personCard(p){const c=el("div",{class:"so-pcard"}),a=el("a",{class:"so-pc-who",href:"#u?"+encodeURIComponent(p.usuario)});a.append(ava(p,"mid"),el("b",{},p.nombre||p.usuario),el("span",{class:"note"},"@"+p.usuario));
    c.append(a,relBtn(p,()=>{}));return c}
  function personRow(p,extra){const r=el("div",{class:"so-prow"}),a=el("a",{class:"so-who",href:"#u?"+encodeURIComponent(p.usuario)});
    a.append(ava(p),el("span",{class:"stack0"},el("b",{},p.nombre||"@"+p.usuario),el("span",{class:"note"},"@"+p.usuario)));r.append(a);extra.forEach(x=>r.append(x));return r}

  async function rFriends(){const v=shell("friends");v.append(el("h1",{class:"so-logo"},t("nav.people")));const sk=loading(v);
    try{await start();await loadRel()}catch(e){sk.remove();errBox(v,e);return}if(!live(v))return;sk.remove();demoNote(v);
    const q=el("input",{type:"search",class:"so-search",placeholder:t("so.searchPh"),"aria-label":t("so.searchPh"),autocomplete:"off"}),res=el("div",{class:"so-list"});let qt=null;
    q.oninput=()=>{clearTimeout(qt);qt=setTimeout(async()=>{res.innerHTML="";if(cleanQ(q.value).length<2)return;const ps=await api.search(q.value).catch(()=>[]);
      if(!ps.length){res.append(el("p",{class:"muted small"},t("so.noFound")));return}ps.forEach(p=>res.append(personRow(p,[relBtn(p,rFriends)])))},300)};
    v.append(q,res);
    const ids=[...rel.entrantes,...rel.salientes,...friendIds(),...rel.folReq],profs=await api.profiles(ids).catch(()=>[]),by=Object.fromEntries(profs.map(p=>[p.user_id,p]));if(!live(v))return;
    const sec=(k,list,mk)=>{if(!list.length)return;const c=el("section",{class:"so-sec"});c.append(el("h2",{class:"h3"},t(k,{n:list.length})));list.forEach(id=>by[id]&&c.append(mk(by[id])));v.append(c)};
    sec("so.followReqs",[...rel.folReq],p=>{const y=el("button",{class:"btn sm pri",type:"button"},t("so.accept")),no=el("button",{class:"btn sm ghost",type:"button"},t("so.reject"));
      y.onclick=async()=>{y.disabled=true;try{await api.folAccept(p.user_id);await loadRel();toast(t("so.followAccepted",{n:p.nombre||"@"+p.usuario}))}catch(e){toast(t("so.err"))}rFriends()};
      no.onclick=async()=>{no.disabled=true;try{await api.folDrop(p.user_id);await loadRel()}catch(e){toast(t("so.err"))}rFriends()};return personRow(p,[y,no])});
    sec("so.incoming",[...rel.entrantes],p=>{const no=el("button",{class:"btn sm ghost",type:"button"},t("so.reject"));no.onclick=async()=>{await api.dropReq(p.user_id,api.uid);await loadRel();toast(t("so.rejected"));rFriends()};return personRow(p,[relBtn(p,rFriends),no])});
    {const ppl=el("div",{class:"so-people","data-noswipe":""}),hh=el("h2",{class:"h3 so-h"},t("so.people"));v.append(hh,ppl);
      api.discover().then(ps=>{ps.filter(p=>!rel.amigos[p.user_id]&&!rel.salientes.has(p.user_id)&&!rel.entrantes.has(p.user_id)).slice(0,10).forEach(p=>ppl.append(personCard(p)));if(!ppl.children.length){hh.remove();ppl.remove()}}).catch(()=>{})}
    const fr=friendIds();
    if(fr.length)sec("so.yourFriends",fr,p=>{const lv=el("span",{class:"note so-lvl"},t("so.youShow",{l:t(rel.amigos[p.user_id]==="cercano"?"so.lv.closeS":"so.lv.friendS")}));return personRow(p,[lv,relBtn(p,rFriends)])});
    else v.append(el("section",{class:"so-sec"},el("h2",{class:"h3"},t("so.noFriendsT")),el("p",{class:"small muted"},t("so.noFriends"))));
    sec("so.outgoing",[...rel.salientes],p=>personRow(p,[relBtn(p,rFriends)]));
    {const bl=await api.blocks().catch(()=>[]),names=store.get("socBlk",{});if(!live(v))return;if(bl.length){const c=el("details",{class:"so-sec so-blk"});c.append(el("summary",{},t("so.blockedN",{n:bl.length})));
      bl.forEach(id=>{const un=el("button",{class:"btn sm",type:"button"},t("so.unblock"));un.onclick=async()=>{await api.unblock(id);const nb=store.get("socBlk",{});delete nb[id];store.set("socBlk",nb);toast(t("so.unblocked"));rFriends()};
        const r=el("div",{class:"so-prow"});r.append(el("span",{class:"so-who"},"@"+(names[id]||"…")),un);c.append(r)});v.append(c)}}
    v.append(el("section",{class:"so-sec so-explain"},el("h2",{class:"h3"},t("so.levelsT")),el("p",{class:"small"},el("b",{},t("so.lv.friendS")+": "),t("so.lv.friendD")),el("p",{class:"small"},el("b",{},t("so.lv.closeS")+": "),t("so.lv.closeD")),el("p",{class:"small muted"},t("so.levelsNote"))));if(!premium&&window.PyAnuncios)v.append(PyAnuncios.espacio("normal"))}

  /* Top: podio de los que mejor les va + lo que viene (fondos y verificados) */
  /* Top: podio por ganancia, por lo más útil (💡 recibidos) o por constancia (racha), + lo que viene */
  let topTab=store.get("socTopTab","steady");
  async function rTop(){const v=shell("top");v.append(el("h1",{class:"so-logo"},t("s2.topT")),el("p",{class:"muted small so-sub"},t("s2.topSub")),
      tabsUnder([["steady","s2.tSteady"],["useful","s2.tUseful"],["gain","s2.tGain"]],topTab,k=>{topTab=k;store.set("socTopTab",k);rTop()}));const sk=loading(v);
    let rows=[];try{await start();
      if(topTab==="useful"){const ps=(await api.posts(null)).filter(p=>Date.now()-new Date(p.creado)<30*DAY),L=await api.likes(ps.map(p=>p.id)),au=Object.fromEntries(ps.map(p=>[p.id,p.user_id])),n={};
        L.filter(l=>l.emoji==="util"&&l.user_id!==au[l.post_id]).forEach(l=>{const u=au[l.post_id];n[u]=(n[u]||0)+1});rows=Object.entries(n).map(([user_id,k])=>({user_id,val:k})).sort((x,y)=>y.val-x.val)}
      else{const all=await api.top();rows=topTab==="steady"?all.filter(r=>r.racha>0).map(r=>({...r,val:r.racha})).sort((x,y)=>y.val-x.val):all.filter(r=>r.ganancia!=null&&(r.pesos||[]).filter(x=>x.s!=="CASH").length>=3).map(r=>({...r,val:r.ganancia})).sort((x,y)=>y.val-x.val)}}
    catch(e){sk.remove();errBox(v,e);return}if(!live(v))return;sk.remove();demoNote(v);
    rows=rows.slice(0,10);const ids=rows.map(r=>r.user_id).filter(u=>u!==api.uid),by=Object.fromEntries((await api.profiles(ids).catch(()=>[])).map(p=>[p.user_id,p]));if(me)by[api.uid]=me;if(!live(v))return;
    rows=rows.filter(r=>by[r.user_id]);
    const fmt=r=>topTab==="gain"?el("span",{class:"num "+(r.val>=0?"up":"dn")},pctf(r.val)):el("span",{class:"num so-tv"},(topTab==="useful"?"💡 ":"🔥 ")+t(topTab==="useful"?"s2.usefulN":"s2.monthsN",{n:r.val}));
    const sub=r=>topTab==="useful"?"":style(r);
    if(rows.length<2){v.append(el("p",{class:"so-empty muted"},t("s2.topEmpty")))}
    else{const pod=el("div",{class:"so-podium"});[1,0,2].forEach(k=>{const r=rows[k];if(!r)return;const p=by[r.user_id],a=el("a",{class:"pd pd"+(k+1),href:r.user_id===api.uid?"#me":"#u?"+encodeURIComponent(p.usuario)});
        a.append(el("span",{class:"pd-medal","aria-hidden":"true"},["🥇","🥈","🥉"][k]),ava(p,"mid"),el("b",{},p.nombre?.split(" ")[0]||p.usuario),fmt(r));if(sub(r))a.append(el("span",{class:"pd-style note"},sub(r)));a.append(el("span",{class:"pd-base"},String(k+1)));pod.append(a)});v.append(pod);
      const list=el("div",{class:"so-toplist"});rows.slice(3).forEach((r,k)=>{const p=by[r.user_id];const a=el("a",{class:"so-trow",href:r.user_id===api.uid?"#me":"#u?"+encodeURIComponent(p.usuario)});
        a.append(el("span",{class:"so-rank num"},String(k+4)),ava(p),el("span",{class:"stack0"},el("b",{},p.nombre||"@"+p.usuario),el("span",{class:"note"},sub(r))),fmt(r));list.append(a)});
      v.append(list)}
    v.append(el("p",{class:"so-warn small"},t({gain:"s2.topNote",useful:"s2.topNoteU",steady:"s2.topNoteS"}[topTab])));
    if(window.PyAnuncios&&!premium)v.append(PyAnuncios.espacio("normal"));
    const fam=el("section",{class:"so-sec"});fam.append(el("h2",{class:"h3"},t("s2.famousT")));
    [["🏦","s2.funds","s2.fundsD"],["✔︎","s2.verified","s2.verifiedD"]].forEach(([ic,k,d])=>fam.append(el("div",{class:"so-soon"},el("span",{class:"cr-ic","aria-hidden":"true"},ic),el("span",{class:"stack0"},el("b",{},t(k)),el("span",{class:"note"},t(d))),el("span",{class:"so-soonp"},t("s2.soon")))));
    v.append(fam)}
  const style=r=>{const ps=(r.pesos||[]).filter(x=>x.s!=="CASH"),mx=Math.max(0,...ps.map(x=>x.p));return (mx>=60?t("s2.conc"):t("s2.varied"))+" · "+ps.slice(0,3).map(x=>lab(x.s)).join(", ")};

  async function rProfile(user){const isMe=!user,v=shell(isMe?"me":"u");const sk=loading(v);
    try{await start()}catch(e){v.innerHTML="";errBox(v,e);return}if(!live(v))return;sk.remove();demoNote(v);
    if(isMe&&!me){v.append(el("h1",{class:"so-logo"},t("so.myProfile")),onbCard());return}
    const p=isMe?me:await api.byUser(String(user).toLowerCase()).catch(()=>null);if(!live(v))return;
    if(!p){v.append(el("h1",{},t("so.notFound")),el("a",{class:"btn",href:"#friends"},t("s2.nav.search")));return}
    if(!isMe&&p.user_id===api.uid){location.replace("#me");return}
    const uid=isMe?api.uid:p.user_id,again=()=>rProfile(user);
    const nivel=isMe?"yo":(api.demo?api._nivel(p.user_id):rel.dan[p.user_id]||(p.publico?"publico":null));
    const verPosts=!!nivel||rel.sigo[p.user_id]===true;
    const [c,m,ps,fn]=await Promise.all([api.cartera(uid).catch(()=>null),["yo","cercano"].includes(nivel)?api.montos(uid).catch(()=>null):null,verPosts?api.posts([uid]).catch(()=>[]):[],api.folN?api.folN(uid).catch(()=>null):null]);
    if(!live(v))return;const hold=(c?.pesos||[]).filter(x=>x.s!=="CASH").length;
    /* Seguidores: solo cuántas personas, nunca dinero */
    v.append(profHead({...p,_racha:c?.racha||0,_fol:fn},isMe,again,[[String(ps.length),"s2.stPosts"],[nivel?String(hold):"–","s2.stHold"],[c?.ganancia!=null?pctf(c.ganancia):"–","s2.stGain",c?.ganancia!=null?(c.ganancia>=0?"up":"dn"):""]]));
    {const B=badges(c,ps.length);if(B.length){const bx=el("div",{class:"so-badges","data-noswipe":""});B.forEach(([e,k])=>bx.append(el("span",{class:"so-bdg",title:t(k+"D")},el("i",{"aria-hidden":"true"},e),t(k))));v.append(bx)}}
    if(isMe)v.append(el("p",{class:"small muted so-seeas"},t("so.seeAs")));
    if(!isMe&&profTab==="saved")profTab="port";
    v.append(tabsUnder([["port","s2.tabPort"],["posts","s2.tabPosts"],...(isMe?[["saved","s2.tabSaved"]]:[])],profTab,k=>{profTab=k;store.set("socProfTab",k);again()}));
    if(profTab==="port"){const hb=holdingsBox(c,m,nivel);v.append(hb);if(!isMe&&c?.pesos?.length){const cb=el("button",{class:"btn so-cmp",type:"button"},"⇄ "+t("s2.compare"),el("span",{class:"pill-pr"},"★"));cb.onclick=()=>compareSheet(p,c);hb.insertBefore(cb,hb.querySelector(".so-disc"))}}
    else if(profTab==="saved"){const pb=el("div",{class:"so-feed"});v.append(pb);let S=Object.values(saved()).sort((a,b)=>b.at-a.at);
      if(!api.demo&&S.length){try{const vivos=new Set(await api.byIds(S.map(x=>x.p.id).filter(realId)));if(!live(v))return;const SS=saved();S=S.filter(x=>{const ok=vivos.has(String(x.p.id));if(!ok)delete SS[x.p.id];return ok});store.set("socSaved",SS)}catch(e){}}
      if(!S.length)pb.append(el("p",{class:"so-empty muted"},t("s2.noSaved")));else{const ids=S.map(x=>x.p.id),[L,cc]=await Promise.all([api.likes(ids).catch(()=>[]),api.cCounts(ids).catch(()=>({}))]);if(!live(v))return;S.forEach(x=>pb.append(postCard(x.p,x.prof,L,cc[x.p.id])))}}
    else{const pb=el("div",{class:"so-feed"});v.append(pb);if(!verPosts){pb.append(el("p",{class:"so-empty muted"},t("so.privatePosts")))}else await postList(pb,[uid],"so.noPosts")}
    if(!live(v))return;if(!isMe&&!premium&&window.PyAnuncios&&profTab==="port")v.append(PyAnuncios.espacio("normal"));
    if(isMe)changed()}
  /* ---------- Actividad: reacciones, comentarios y menciones para mí ---------- */
  let actCache=null,dblF=null;
  async function loadAct(){const a=await api.activity();const items=[];const P=Object.fromEntries(a.mine.map(p=>[p.id,p]));
    a.likes.forEach(l=>items.push({k:"like",u:l.user_id,e:l.emoji,p:P[l.post_id],at:l.creado||P[l.post_id]?.creado}));
    a.comments.forEach(c=>items.push({k:"com",u:c.user_id,tx:c.texto,p:P[c.post_id],at:c.creado}));
    a.mentions.filter(m=>!a.comments.some(c=>c.id===m.id)).forEach(m=>items.push({k:"men",u:m.user_id,tx:m.texto,pid:m.post_id,p:P[m.post_id],at:m.creado}));
    [...rel.entrantes].forEach(u=>items.push({k:"req",u,at:null}));
    items.sort((x,y)=>String(y.at||"9").localeCompare(String(x.at||"9")));actCache=items;
    const last=store.get("socActAt","");return items.filter(i=>!i.at||i.at>last).length}
  async function activitySheet(bell){if(needMe())return;sheet(async(s,close)=>{s.append(el("h2",{},t("s2.act")));const list=el("div",{class:"so-actlist"});s.append(list);loading(list);
    try{if(!actCache)await loadAct();const items=actCache||[],ids=[...new Set(items.map(i=>i.u))],by=Object.fromEntries((await api.profiles(ids)).map(p=>[p.user_id,p])),last=store.get("socActAt","");list.innerHTML="";
      store.set("socActAt",new Date().toISOString());bell?.querySelector(".so-badge")?.remove();
      if(!items.length){list.append(el("p",{class:"so-empty muted"},t("s2.actEmpty")));return}
      items.slice(0,60).forEach(i=>{const p=by[i.u];if(!p)return;const r=el("button",{class:"so-actrow"+((!i.at||i.at>last)?" new":""),type:"button"}),tx=el("span",{class:"stack0"}),line=el("span",{});
        line.append(el("b",{},p.nombre||"@"+p.usuario)," ",i.k==="like"?t("s2.a.like",{e:RE(i.e)||"💡"}):i.k==="com"?t("s2.a.com"):i.k==="men"?t("s2.a.men"):t("s2.a.req"));tx.append(line);
        if(i.tx)tx.append(el("span",{class:"note so-actq"},"«"+i.tx.slice(0,90)+"»"));else if(i.p)tx.append(el("span",{class:"note so-actq"},"«"+String(i.p.texto).slice(0,60)+"»"));if(i.at)tx.append(el("span",{class:"note"},ago(i.at)));
        r.append(ava(p),tx);r.onclick=()=>{close();setTimeout(()=>{if(i.k==="req")location.hash="#friends";else if(i.p&&i.k!=="men")commentsSheet(i.p,me,()=>{});else if(i.k==="men"&&i.pid)commentsSheet({id:i.pid,user_id:null},null,()=>{});else location.hash="#u?"+encodeURIComponent(p.usuario)},300)};list.append(r)})}
    catch(e){list.innerHTML="";errBox(list,e)}})}
  /* Autocompletar @ con amigos (y personas que ya cargaste) */
  function mentionAC(inp){const box=el("div",{class:"so-ac",role:"listbox"});box.hidden=true;let pool=null;
    inp.addEventListener("input",async()=>{const pos=inp.selectionStart||inp.value.length,m=/@([a-z0-9_]{0,20})$/i.exec(inp.value.slice(0,pos));if(!box.isConnected)inp.after(box);if(!m){box.hidden=true;return}
      if(!pool)pool=[...new Map([...(await api.profiles(friendIds()).catch(()=>[])),...Object.values(stProfs)].filter(p=>p?.usuario&&p.user_id!==api.uid).map(p=>[p.usuario,p])).values()];
      const q=m[1].toLowerCase(),hits=pool.filter(p=>p.usuario.startsWith(q)||plain(p.nombre).includes(q)).slice(0,5);box.innerHTML="";box.hidden=!hits.length;
      hits.forEach(p=>{const b=el("button",{type:"button",role:"option"},ava({...p,user_id:null},"sm"),el("b",{},"@"+p.usuario),el("span",{class:"note"},p.nombre||""));
        b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{const a=inp.value.slice(0,pos-m[0].length),z=inp.value.slice(pos);inp.value=a+"@"+p.usuario+" "+z;box.hidden=true;inp.focus();inp.dispatchEvent(new Event("input"))};box.append(b)})});
    inp.addEventListener("blur",()=>setTimeout(()=>{box.hidden=true},150))}
  /* Insignias: premian constancia, diversificar y compartir lo aprendido (nunca la ganancia) */
  function badges(c,nPosts){const B=[],ps=(c?.pesos||[]).filter(x=>x.s!=="CASH"),r=c?.racha||0,mx=Math.max(0,...ps.map(x=>x.p));
    if(ps.length)B.push(["🌱","s2.b.first"]);if(ps.length>=4&&mx<40)B.push(["🧺","s2.b.spread"]);if(r>=12)B.push(["🏆","s2.b.r12"]);else if(r>=6)B.push(["🔥","s2.b.r6"]);else if(r>=3)B.push(["✨","s2.b.r3"]);
    if(nPosts>=5)B.push(["✍️","s2.b.writer"]);return B}
  /* Quién ve qué, en un solo lugar (desde mi perfil) */
  function privacySheet(){sheet((s,close)=>{s.append(el("h2",{},t("s2.privT")));
    const L=[["🌍",me?.publico?"s2.pv.pubOn":"s2.pv.pubOff"],["👥","so.lv.friendD"],["💛","so.lv.closeD"],["🔒","s2.pv.never"]];
    L.forEach(([ic,k])=>s.append(el("div",{class:"so-pvrow"},el("span",{class:"cr-ic","aria-hidden":"true"},ic),el("p",{class:"small"},t(k)))));
    const ed=el("button",{class:"btn",type:"button"},t("so.edit"));ed.onclick=()=>{close();setTimeout(()=>editMe(()=>route()),300)};
    const bl=el("a",{class:"btn",href:"#friends"},t("s2.pv.blocked"));bl.onclick=()=>{close();setTimeout(()=>document.querySelector(".so-blk")?.setAttribute("open",""),700)};
    s.append(el("div",{class:"row wrap so-actions"},ed,bl))})}
  /* Premium: comparar mi cartera con la de alguien (en qué se parecen, nunca quién ganó más) */
  function compareSheet(p,c){sheet((s,close)=>{s.append(el("h2",{},t("s2.compare")));
    if(!premium){s.append(el("p",{class:"muted"},t("s2.cmpPrem")),el("a",{class:"btn pri big",href:"#premium"},"★ Premium"));return}
    const mine=snapshot().pesos.filter(x=>x.s!=="CASH"),their=(c.pesos||[]).filter(x=>x.s!=="CASH"),M=Object.fromEntries(mine.map(x=>[x.s,x.p])),O=Object.fromEntries(their.map(x=>[x.s,x.p]));
    if(!mine.length){s.append(el("p",{class:"muted"},t("s2.noHold")));return}
    const both=their.filter(x=>M[x.s]!=null),ov=both.reduce((a,x)=>a+Math.min(x.p,M[x.s]),0);
    s.append(el("div",{class:"so-ovl"},el("b",{class:"num"},fix(ov,0)+" %"),el("span",{class:"note"},t("s2.cmpOv",{n:p.nombre?.split(" ")[0]||"@"+p.usuario}))));
    const row=(k,list,f)=>{if(!list.length)return;const d=el("div",{class:"so-sec"});d.append(el("h3",{},t(k)));list.forEach(x=>d.append(el("div",{class:"so-cmprow"},el("b",{},lab(x.s)),el("span",{class:"note"},nm(x.s)),el("span",{class:"num"},f(x)))));s.append(d)};
    row("s2.cmpBoth",both,x=>fix(M[x.s],0)+" % · "+fix(x.p,0)+" %");row("s2.cmpTheirs",their.filter(x=>M[x.s]==null),x=>fix(x.p,0)+" %");row("s2.cmpMine",mine.filter(x=>O[x.s]==null),x=>fix(x.p,0)+" %");
    s.append(el("p",{class:"note"},t("so.disc")))})}

  /* Bienvenida: sigue a gente y sube tu primer movimiento */
  async function welcome(){const ps=await api.discover().catch(()=>[]);sheet((s,close)=>{s.append(el("div",{class:"so-onbart","aria-hidden":"true"},"🎉"),el("h2",{},t("s2.welT")),el("p",{class:"muted small"},t("s2.welS")));
    const steps=el("ol",{class:"so-steps"});steps.append(el("li",{},el("b",{},t("s2.wel1"))));const car=el("div",{class:"so-people","data-noswipe":""});ps.filter(p=>!rel.amigos[p.user_id]).slice(0,8).forEach(p=>car.append(personCard(p)));
    steps.firstChild.append(car);const st=el("button",{class:"btn pri",type:"button"},"⚡ "+t("s2.cStory"));st.onclick=()=>{close();setTimeout(()=>storyComposer(()=>rFeed(true)),300)};steps.append(el("li",{},el("b",{},t("s2.wel2")),el("div",{},st)));
    s.append(steps)})}
  /* Crear / editar mi perfil (sin pasos extra al crear la cuenta: solo si entras a Comunidad) */
  function onbCard(){const c=el("div",{class:"so-onb"});c.append(el("div",{class:"so-onbart","aria-hidden":"true"},"👋"),el("h2",{},t("so.onbT")),el("p",{class:"muted small"},t("so.onbS")));
    const b=el("button",{class:"btn pri big",type:"button"},t("so.onbGo"));b.onclick=()=>needMe();c.append(b,el("p",{class:"note"},t("s2.autoTerms")));return c}
  function editMe(after){sheet((s,close)=>{const p=me||{usuario:"",nombre:"",bio:"",publico:false};s.append(el("h2",{},t(me?"so.edit":"so.onbT")));
    const f=(k,l,a)=>{const i=el(a.tag||"input",{id:"so_"+k,class:"so-in",...a});i.value=p[k]||"";s.append(el("label",{class:"lbl",for:"so_"+k},t(l)),i);return i};
    const u=f("usuario","so.user",{maxlength:"20",autocomplete:"off",autocapitalize:"none",spellcheck:"false",placeholder:"tu_nombre"}),hint=el("span",{class:"note"},t("so.userHint"));s.append(hint);
    u.oninput=()=>{u.value=plain(u.value).replace(/\s+/g,"_").replace(/[^a-z0-9_]/g,"").slice(0,20)};
    const n=f("nombre","so.name",{maxlength:"40",autocomplete:"name"}),bio=f("bio","so.bio",{tag:"textarea",maxlength:"160",rows:"2"});
    {const ph=el("div",{class:"so-avapick"});ph.append(ava({...p,user_id:null,mostrar:p.mostrar},"big"),el("span",{class:"note"},t(p.mostrar?.foto?"s2.photoG":"s2.photoNone")));const L=[...s.children].find(z=>z.matches("label"));L?s.insertBefore(ph,L):s.append(ph)}
    const pub=el("label",{class:"so-switch"}),ck=el("input",{type:"checkbox"});ck.checked=!!p.publico;pub.append(ck,el("span",{class:"stack0"},el("b",{},t("so.publicQ")),el("span",{class:"note"},t("so.publicD"))));s.append(pub);
    const go=el("button",{class:"btn pri big",type:"button"},t(me?"so.save":"so.create"));if(!me)s.append(el("p",{class:"note"},t("so.terms")));s.append(go);
    go.onclick=async()=>{if(!validUser(u.value)){toast(t("so.badUser"));u.focus();return}if(badText(bio.value)||badText(n.value)){toast(t("so.noPromise"));return}go.disabled=true;
      try{me=await api.saveMe({usuario:u.value,nombre:n.value.trim().slice(0,40)||null,bio:bio.value.trim().slice(0,160)||null,publico:ck.checked,mostrar:{...(p.mostrar||{}),reparto:true,ganancia:true}});
        const nuevo=!store.get("socOnb",0);if(!api.demo)await api.publish(snapshot()).catch(()=>{});close();toast(t("t.saved"));after?.();if(nuevo){store.set("socOnb",1);setTimeout(welcome,500)}}
      catch(e){go.disabled=false;toast(String(e?.code)==="23505"?t("so.taken"):t("so.err"))}}})}

  /* Tema: una noticia o empresa y lo que dice la comunidad de ella (se abre desde las noticias de Tu dinero) */
  async function rTema(){const v=$("v-tema");v.innerHTML="";const [sym0,u0]=String(ROUTE_ARG||"").split("|"),sym=safeDec(sym0||""),nu=u0?safeDec(u0):"";await start();if(VIEW!=="tema")return;
    const n=nu&&typeof NEWS!=="undefined"&&NEWS?.temas?Object.entries(NEWS.temas).flatMap(([k,l])=>l.map(z=>({...z,k}))).find(z=>z.u===nu):null;
    const hd=el("div",{class:"m-hd"});const bk=el("button",{class:"co-back",type:"button"},el("span",{"aria-hidden":"true"},"‹")," "+t("co.back"));bk.onclick=()=>history.length>1?history.back():location.hash="#home";hd.append(bk,el("h1",{},t("s2.temaT",{s:sym&&D.precios[sym]?lab(sym):t("st.market")})));v.append(hd);
    if(n){const c=el("button",{type:"button",class:"so-tema-news"});c.append(el("span",{class:"m-att-k"},"📰 "+(n.f||"")),el("b",{},nT(n)));c.onclick=()=>newsSheet(n);v.append(c)}
    if(sym&&D.precios[sym]){const p=D.precios[sym],a=el("a",{class:"so-tema-co",href:"#market?"+encodeURIComponent(sym)});a.append(el("b",{},lab(sym)),el("span",{class:"note"},nm(sym)),el("span",{class:"num "+(p.cambio>=0?"up":"dn")},pctf(p.cambio)+" "+t("so.today")));v.append(a)}
    const cb=el("button",{class:"so-compose",type:"button"});cb.append(ava(me?{...me,user_id:null}:null,"sm"),el("span",{class:"muted"},t("s2.temaPh")));
    cb.onclick=()=>compose(()=>route(),{sym:sym||"",text:n?"📰 "+String(nT(n)).slice(0,160)+"\n\n":""});v.append(cb);
    const box=el("div",{class:"so-feed"});v.append(box);if(sym)await postList(box,sym,"s2.temaEmpty",false,false);else box.append(el("p",{class:"so-empty muted"},t("s2.temaEmpty")))}
  /* Para Tu dinero: qué amigos tienen esta empresa (solo el %, nunca montos) */
  async function holders(sym){const a=await start();if(!me)return[];const ids=friendIds();if(!ids.length)return[];const cs=await a.carteras(ids);
    const hit=cs.filter(c=>(c.pesos||[]).some(x=>x.s===sym)).map(c=>c.user_id);if(!hit.length)return[];return a.profiles(hit)}
  /* "Lo que opina la comunidad" en una noticia: cuántas personas hablaron de esta empresa y las 3 publicaciones más útiles */
  async function opina(sym){const a=await start(),ps=(await a.postsBy(sym)).slice(0,40);if(!ps.length)return{n:0,posts:0,top:[],demo:a.demo};
    const pids=ps.map(p=>p.id),[likes,cs]=await Promise.all([a.likes(pids),a.commenters(pids).catch(()=>[])]);const who=new Set(ps.map(p=>p.user_id));cs.forEach(c=>who.add(c.user_id));who.delete(a.uid);
    const nl={},nc={};likes.forEach(l=>nl[l.post_id]=(nl[l.post_id]||0)+1);cs.forEach(c=>nc[c.post_id]=(nc[c.post_id]||0)+1);
    const sc=p=>(nl[p.id]||0)+2*(nc[p.id]||0)+Math.max(0,8-(Date.now()-new Date(p.creado))/864e5),top=ps.filter(p=>p.user_id!==a.uid&&String(p.texto||"").trim()).sort((x,y)=>sc(y)-sc(x)).slice(0,3);
    const profs=Object.fromEntries((await a.profiles([...new Set(top.map(p=>p.user_id))])).map(p=>[p.user_id,p]));
    return{n:who.size,posts:ps.length,top:top.filter(p=>profs[p.user_id]).map(p=>({p,prof:profs[p.user_id],nl:nl[p.id]||0,nc:nc[p.id]||0})),demo:a.demo}}
  /* Historia rápida (al anotar una compra): sin montos ni ganancia */
  async function quickStory(sym,texto){await start();if(needMe())return false;const st=await api.story(texto,{s:sym,k:"compre"});(storyBy[api.uid]??=[]).push(st);return true}
  return{opina,quickStory,okText:x=>!badText(x),meses:()=>meses(),aud:()=>aud(),isDemo:()=>!!api?.demo,rel:()=>rel,rTema,holders,friendIds:()=>friendIds(),ava:(p,c)=>ava(p,c),getMe:()=>me,needMe:()=>needMe(),ago:d=>ago(d),SOC_VIEWS,badge,rFeed,rFriends,rProfile,rTop,compose,create,changed,snapshot,start,_api:()=>api}
})();

/* para window.PySocial?.changed() en app.js (publicar la cartera y la constancia al cambiar) */
window.PySocial=PySocial;
