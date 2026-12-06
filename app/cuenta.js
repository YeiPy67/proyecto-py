"use strict";
/* Proyecto Py — cuentas y sincronización con Supabase (plan gratis).
   Se activa solo si app/config.js tiene supabaseUrl y supabaseKey (la clave "anon", que es pública).
   Guarda todo lo del usuario (las claves py.* del navegador) en una fila de la tabla "datos". */
const PyCuenta=(()=>{
  const CFG=window.PY_CONFIG||{};const ready=!!(CFG.supabaseUrl&&CFG.supabaseKey);
  let sb=null,user=null,pushT=null,lastSync=store.get("lastSync",null),applying=false;
  const AVATARS=["∑","π","∞","√","∫","Δ","φ","λ","≈","±","∂","θ"];
  const dump=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("py.")&&k!=="py.lastSync")o[k]=localStorage.getItem(k)}return o};
  async function load(){if(window.supabase)return;await new Promise((ok,ko)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";s.onload=ok;s.onerror=ko;document.head.append(s)})}
  async function init(){if(!ready)return;try{await load();sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey);
      const {data}=await sb.auth.getSession();user=data.session?.user||null;if(user){await pull();perfil()}
      sb.auth.onAuthStateChange(async(ev,session)=>{const was=user;user=session?.user||null;if(user&&!was){await pull();perfil()}if(VIEW==="settings")draw();muro()});}
    catch(e){console.warn("cuenta",e)}muro()}
  const GSVG='<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const gBtn=(cls)=>{const g=el("button",{class:cls,type:"button"});g.innerHTML=GSVG+"<span></span>";g.lastChild.textContent=t("acc.google");g.onclick=()=>{PyMedir.ev("login","google");sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}})};return g};
  async function perfil(){if(!sb||!user)return;const prof=store.get("profile",{}),mk=store.get("mkt",null);
    const row={user_id:user.id,correo:user.email||null,nombre:(prof.name||"").slice(0,60)||null,idioma:LANG,moneda:CUR,zona:(Intl.DateTimeFormat().resolvedOptions().timeZone||"").slice(0,40),actualizado:new Date().toISOString()};
    if(mk){row.acepta_correos=!!mk.on;row.acepta_fecha=mk.fecha}
    try{await sb.from("perfiles").upsert(row)}catch(e){}}
  async function pull(){const {data,error}=await sb.from("datos").select("datos,actualizado").eq("user_id",user.id).maybeSingle();if(error)throw error;
    if(data&&(!lastSync||data.actualizado>lastSync)&&Object.keys(data.datos||{}).length){applying=true;Object.entries(data.datos).forEach(([k,v])=>localStorage.setItem(k,v));
      lastSync=data.actualizado;store.set("lastSync",lastSync);location.reload();return}
    await push()}
  async function push(){if(!sb||!user||applying)return;const now=new Date().toISOString();
    const {error}=await sb.from("datos").upsert({user_id:user.id,datos:dump(),actualizado:now});if(!error){lastSync=now;store.set("lastSync",now);if(VIEW==="settings")draw()}}
  function changed(){if(!user||applying)return;clearTimeout(pushT);pushT=setTimeout(push,2500)}
  function draw(){const c=$("acctCard");if(!c)return;c.innerHTML="";
    const hd=el("div",{class:"sh"});hd.append(el("span",{class:"lbl"},t("set.account")));if(!ready)hd.append(el("span",{class:"pill-soon"},t("set.soon")));c.append(hd);
    c.append(el("p",{class:"small muted"},t("acc.why")));
    // Perfil (funciona con o sin cuenta)
    const prof=store.get("profile",{name:"",avatar:"∑"}),row=el("div",{class:"row"}),nameIn=el("input",{type:"text",placeholder:t("acc.name"),"aria-label":t("acc.name"),maxlength:"30",style:"flex:1;min-width:140px"});nameIn.value=prof.name||"";
    nameIn.onchange=()=>{prof.name=nameIn.value.trim();store.set("profile",prof);changed()};
    const av=el("div",{class:"avatars"});AVATARS.forEach(a=>{const b=el("button",{type:"button",class:"sym-tile"+(a===prof.avatar?" on":""),"aria-pressed":String(a===prof.avatar)},a);b.onclick=()=>{prof.avatar=a;store.set("profile",prof);changed();draw()};av.append(b)});
    row.append(nameIn);c.append(row,av);
    {const mk=store.get("mkt",null),l=el("label",{class:"pv-row"}),i=el("input",{type:"checkbox"});i.checked=!!mk?.on;
      i.onchange=()=>{store.set("mkt",{on:i.checked,fecha:new Date().toISOString()});perfil();PyMedir.ev("correos",i.checked?"si":"no")};
      const tx=el("span",{});tx.append(el("b",{},t("acc.mkt")),el("small",{class:"muted"},t("acc.mktS")));l.append(i,tx);c.append(l)}
    if(!ready){c.append(el("p",{class:"note"},t("acc.notReady")));return}
    if(!user){const em=el("input",{type:"email",placeholder:t("acc.email"),"aria-label":t("acc.email"),autocomplete:"email"}),send=el("button",{class:"btn pri",type:"button"},t("acc.send")),msg=el("p",{class:"small muted"});
      send.onclick=async()=>{if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())){msg.textContent=t("acc.badMail");em.focus();return}send.disabled=true;const {error}=await sb.auth.signInWithOtp({email:em.value.trim(),options:{emailRedirectTo:location.origin+location.pathname}});
        msg.textContent=error?t("acc.err",{m:error.message}):t("acc.sent");send.disabled=false};
      const g=gBtn("btn pri g-btn");
      const f=el("div",{class:"stack"}),au=el("p",{class:"note"});au.append(t("acc.auth1")+" ",el("a",{href:"legal.html#terminos"},t("pv.terms"))," "+t("acc.auth2")+" ",el("a",{href:"legal.html#privacidad"},t("pv.policy")),".");
      if(CFG.googleLogin){send.className="btn";f.append(g,el("div",{class:"note center"},t("acc.or")))}f.append(em,send,au);f.append(msg);c.append(f);return}
    const who=el("div",{class:"row"});who.append(el("span",{class:"sym-tile"},prof.avatar||"∑"),el("span",{class:"small"},t("acc.signedAs",{e:user.email||""})));
    const st=el("p",{class:"note"},lastSync?t("acc.synced",{t:new Date(lastSync).toLocaleString(loc(),{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}):"");
    const r2=el("div",{class:"row"}),sy=el("button",{class:"btn",type:"button"},"⟳ "+t("acc.sync")),out=el("button",{class:"btn danger",type:"button"},t("acc.out"));
    sy.onclick=push;out.onclick=async()=>{await sb.auth.signOut();user=null;draw()};r2.append(sy,out);c.append(who,st,r2)}
  /* Cuenta obligatoria: si PY_CONFIG.cuentaObligatoria es true, después de la bienvenida se pide crear cuenta. */
  function muro(){const w=$("acctWall"),fz=/[?&]wall=/.test(location.search);if(!CFG.cuentaObligatoria||!ready||(typeof IS_SHOT!=="undefined"&&IS_SHOT&&!fz)){w?.remove();return}
    if(user||(!store.get("onboarded")&&!fz)){w?.remove();return}if(w)return;
    document.querySelector(".tour")?.remove();const o=el("div",{id:"acctWall",class:"acct-wall",role:"dialog","aria-modal":"true"}),b=el("div",{class:"aw-box"});
    b.append(el("div",{class:"aw-logo"},"π"),el("h2",{},t("aw.title")),el("p",{class:"muted"},t("aw.sub")));
    const em=el("input",{type:"email",placeholder:t("acc.email"),autocomplete:"email"}),send=el("button",{class:"btn pri",type:"button"},t("acc.send")),msg=el("p",{class:"small muted"});
    const mk=el("label",{class:"pv-row"}),mi=el("input",{type:"checkbox"});const mt=el("span",{});mt.append(el("b",{},t("acc.mkt")),el("small",{class:"muted"},t("acc.mktS")));mk.append(mi,mt);
    send.onclick=async()=>{if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value.trim())){msg.textContent=t("acc.badMail");em.focus();return}send.disabled=true;store.set("mkt",{on:mi.checked,fecha:new Date().toISOString()});
      const {error}=await sb.auth.signInWithOtp({email:em.value.trim(),options:{emailRedirectTo:location.origin+location.pathname}});msg.textContent=error?t("acc.err",{m:error.message}):t("acc.sent");send.disabled=false};
    const au=el("p",{class:"note"});au.append(t("acc.auth1")+" ",el("a",{href:"legal.html#terminos"},t("pv.terms"))," "+t("acc.auth2")+" ",el("a",{href:"legal.html#privacidad"},t("pv.policy")),".");
    if(CFG.googleLogin){send.className="btn";b.append(gBtn("btn pri g-btn"),el("div",{class:"note center"},t("acc.orMail")))}b.append(em,send);
    b.append(mk,msg,au);o.append(b);document.body.append(o)}
  return{init,draw,changed,muro,ready:()=>ready,user:()=>user};
})();
window.PyCuenta=PyCuenta; /* visible como window.PyCuenta para los demás módulos */
