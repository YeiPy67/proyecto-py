"use strict";
/* Seed — noticias casi en tiempo real, gratis.
   La base de Supabase (supabase/vivo.sql: pg_cron + pg_net) lee RSS públicos cada minuto y guarda los titulares nuevos
   en public.noticias_vivo. Aquí: se leen los de las últimas horas, se escucha cada titular nuevo por Realtime y
   - se muestran arriba en Inicio y en Noticias ("Nueva · hace 1 min"),
   - si tienes ese símbolo, sale un aviso dentro de la app.
   Si la tabla no existe todavía (falta pegar vivo.sql) no hace nada: siguen las noticias del bot (cada 3 h). */
Object.assign(TXT,{
"nv.title":["Recién llegadas","Just in","Acabaram de chegar","À l'instant","Gerade eingetroffen"],
"nv.new":["Nueva","New","Nova","Nouveau","Neu"],
"nv.en":["en inglés","in English","em inglês","en anglais","auf Englisch"],
"nv.market":["Mercado","Market","Mercado","Marché","Markt"],
"nv.alert":["Noticia nueva de {s}: {t}","News on {s}: {t}","Notícia nova de {s}: {t}","Nouvelle info sur {s} : {t}","Neu zu {s}: {t}"],
"nv.alertN":["{n} noticias nuevas de lo tuyo","{n} new stories on your holdings","{n} notícias novas do que você tem","{n} nouvelles infos sur vos placements","{n} neue Meldungen zu deinen Werten"]
});
const PyNotiVivo=(()=>{
  const MAX=80,HORAS=6,NUEVA=30*6e4;let L=[],sb=null,activo=false,cola=[],colaT=null,rt=null;
  const visto=new Set(store.get("nvVisto",[]));
  const fila=r=>({id:r.id,s:r.simbolo||null,f:r.fuente,t:r.titulo,u:r.url,fecha:Date.parse(r.fecha),creado:Date.parse(r.creado)});
  const mios=()=>typeof ownSyms==="function"?ownSyms():[];
  const sigo=()=>typeof mySyms==="function"?mySyms():[];
  function agregar(r){if(!r||!/^https?:\/\//.test(r.url||"")||L.some(x=>x.id===r.id||x.u===r.url&&x.s===(r.simbolo||null)))return null;
    const n=fila(r);L.unshift(n);L.sort((a,b)=>b.creado-a.creado);L=L.slice(0,MAX);return n}
  /* Para quien tiene el símbolo: aviso dentro de la app (agrupado si llegan varios juntos; una vez por titular). */
  function avisar(n){if(!n.s||!mios().includes(n.s)||visto.has(n.id)||Date.now()-n.fecha>90*6e4)return;visto.add(n.id);store.set("nvVisto",[...visto].slice(-200));
    cola.push(n);clearTimeout(colaT);colaT=setTimeout(()=>{const c=cola;cola=[];if(!c.length||typeof toast!=="function")return;
      toast(c.length===1?t("nv.alert",{s:lab(c[0].s),t:c[0].t.slice(0,90)}):t("nv.alertN",{n:c.length}))},1500)}
  /* Vuelve a dibujar Inicio o Noticias sin molestar (no si hay una ventana abierta o estás escribiendo). */
  function repintar(){clearTimeout(rt);rt=setTimeout(()=>{const a=document.activeElement;
    if(document.querySelector(".sheet-wrap")||(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)))return repintar();
    if((VIEW==="home"||VIEW==="news")&&typeof render==="function"){window.LIVE_TICK=true;render();setTimeout(()=>window.LIVE_TICK=false,400)}},800)}
  function llega(r){const n=agregar(r);if(!n)return;avisar(n);repintar()}
  /* Isla "Recién llegadas": primero lo tuyo y lo que sigues, después el mercado. donde: "home" | "news"; tab: pestaña de Noticias. */
  function isla(donde,tab){const lim=Date.now()-HORAS*36e5,mine=sigo();let xs=L.filter(n=>n.creado>lim);
    if(donde==="news"&&tab&&tab!=="you")xs=tab==="MERCADO"?xs.filter(n=>!n.s):tab==="MUNDO"?[]:xs.filter(n=>n.s===tab);
    else xs=xs.filter(n=>!n.s||mine.includes(n.s));
    xs.sort((a,b)=>(mine.includes(b.s)-mine.includes(a.s))||b.creado-a.creado);
    xs=xs.filter((n,i)=>xs.findIndex(o=>o.t.toLowerCase()===n.t.toLowerCase())===i).slice(0,donde==="home"?4:6);if(!xs.length)return null;
    const c=el("section",{class:"nv-isla card",id:donde==="home"?"homeVivo":"newsVivo"}),hd=el("div",{class:"st-hd"});
    hd.append(el("h2",{},t("nv.title")),el("span",{class:"nv-live"},t("live")));c.append(hd);
    xs.forEach(n=>{const a=el("a",{class:"nv-n",href:n.u,target:"_blank",rel:"noopener"}),meta=el("span",{class:"note"}),nueva=Date.now()-n.creado<NUEVA;
      if(nueva)meta.append(el("b",{class:"nv-badge"},t("nv.new")),document.createTextNode(" · "));
      meta.append(document.createTextNode([PyMkt.hora(Math.min(n.fecha,n.creado)),n.f,LANG!=="en"?t("nv.en"):""].filter(Boolean).join(" · ")));
      const tag=el("span",{class:"st-tile"+(n.s&&D.precios[n.s]?(D.precios[n.s].cambio>=0?" up":" dn"):"")},n.s?lab(n.s).slice(0,5):"WS");
      const tx=el("span",{class:"nv-tx"});tx.append(el("span",{class:"nv-t"},n.t),meta);a.append(tag,tx);
      a.addEventListener("click",()=>{try{PyMedir.ev("noticia_vivo",(n.s||"MERCADO")+" "+n.f)}catch(e){}});c.append(a)});
    return c}
  async function cliente(){for(let i=0;i<40;i++){const c=window.PyCuenta?.cliente?.()?.sb;if(c)return c;if(!window.PyCuenta?.ready?.())return null;await new Promise(r=>setTimeout(r,1500))}return null}
  async function init(){if(activo||!window.PY_CONFIG?.vivo)return;activo=true;sb=await cliente();if(!sb)return;
    try{const desde=new Date(Date.now()-HORAS*36e5).toISOString();
      const {data,error}=await sb.from("noticias_vivo").select("id,simbolo,fuente,titulo,url,fecha,creado").gte("creado",desde).order("creado",{ascending:false}).limit(MAX);
      if(error)return;/* falta pegar supabase/vivo.sql: no pasa nada, quedan las noticias del bot */
      (data||[]).reverse().forEach(agregar);(data||[]).forEach(r=>visto.add(r.id));if(L.length)repintar();
      sb.channel("seed-noticias-vivo").on("postgres_changes",{event:"INSERT",schema:"public",table:"noticias_vivo"},x=>llega(x.new)).subscribe()}
    catch(e){console.warn("noticias en vivo",e)}}
  if(document.readyState==="complete")setTimeout(init,3000);else addEventListener("load",()=>setTimeout(init,3000));
  return{init,isla,llega,lista:()=>L.slice()};
})();
window.PyNotiVivo=PyNotiVivo;
