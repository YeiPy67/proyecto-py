"use strict";
/* Proyecto Py — anuncios reales (Google AdSense) listos para encender.
   Mientras PY_CONFIG.adsense.client esté vacío, la app muestra anuncios PROPIOS de Py (promos de la casa)
   con el mismo formato y etiqueta que un bloque de AdSense: así se ve cómo quedará y no se pierde el espacio.
   Para encender: crear cuenta en AdSense (necesita dominio propio), poner el id "ca-pub-..." en config.js
   y los ids de los bloques en adsense.slots. ads.txt va en la raíz del dominio (plantilla en app/ads.txt.ejemplo).
   Reglas de Google que se respetan aquí:
   - Nada de anuncios dentro de ventanas emergentes propias ni intersticiales propios (los "entre páginas"
     los pone Google con Anuncios automáticos › Viñetas, si se activan en AdSense).
   - Siempre con la etiqueta "Anuncio" y separados del contenido.
   - Personalizados solo si la persona lo aceptó (Ajustes › Privacidad); si no, no personalizados.
   - En Europa, Reino Unido y Suiza Google exige su propio aviso certificado (IAB TCF): se activa gratis en
     AdSense › Privacidad y mensajes › Europa. Ese aviso aparece solo allá; en el resto vale el de Py. */
const PyAnuncios=(()=>{
  const A=(window.PY_CONFIG||{}).adsense||{};let cargado=false;
  const real=()=>{try{return !!A.client&&!IS_SHOT&&!premium}catch(e){return false}};
  function cargar(){if(cargado||!real())return;cargado=true;window.adsbygoogle=window.adsbygoogle||[];
    window.adsbygoogle.requestNonPersonalizedAds=PyMedir.consent()?.ads?0:1;
    const s=document.createElement("script");s.async=true;s.crossOrigin="anonymous";
    s.src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+encodeURIComponent(A.client);document.head.append(s)}
  function bloque(tipo){cargar();const w=el("div",{class:"ad-real"});w.append(el("small",{class:"ad-lab"},t("ad.label")));
    const ins=el("ins",{class:"adsbygoogle",style:"display:block","data-ad-client":A.client,"data-ad-slot":(A.slots||{})[tipo]||(A.slots||{}).normal||"","data-ad-format":"auto","data-full-width-responsive":"true"});
    w.append(ins);requestAnimationFrame(()=>{try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch(e){}});return w}
  function cambio(){if(cargado)location.reload()}
  /* Promos de la casa (formato de anuncio de display). Rotan por pantalla y no repiten seguidas. */
  const CASA=[["premium","#premium","ad.c.premT","ad.c.premS","ad.c.premB"],    ["sim","#sim","ad.c.simT","ad.c.simS","ad.c.simB"],["share","","ad.c.shrT","ad.c.shrS","ad.c.shrB"],["dates","#dates","ad.c.dtT","ad.c.dtS","ad.c.dtB"]];
  let k=Math.floor(Math.random()*CASA.length);
  function casa(tipo){let [id,href,tt,ss,bb]=CASA[k++%CASA.length];
    /* en el Inicio ya está la franja de fechas: no repetirla como promo */
    if(tipo==="inicio"&&id==="dates")[id,href,tt,ss,bb]=CASA[k++%CASA.length];
    const w=el("a",{class:"ad-house ad-"+(tipo||"normal")+" adh-"+id,href:href||"#",rel:"nofollow"});
    if(!href)w.addEventListener("click",e=>{e.preventDefault();window.sharePy?.()});
    const art=el("span",{class:"adh-art","aria-hidden":"true"});art.innerHTML=ICONOS[id]||"";
    const tx=el("span",{class:"adh-tx"});tx.append(el("b",{},t(tt)),el("span",{},t(ss)));
    w.append(el("small",{class:"ad-lab"},t("ad.label")),art,tx,el("span",{class:"adh-cta"},t(bb)));return w}
  const SVG=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  const ICONOS={premium:SVG("M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"),learn:SVG("M4 5.5A1.5 1.5 0 0 1 5.5 4H12v16H5.5A1.5 1.5 0 0 1 4 18.5zM12 4h6.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H12"),
    sim:SVG("M3.5 20.5h17M5 17c3-1 5-4 7-7s4.5-4.5 7-5"),share:SVG("M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12v7a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-7"),dates:SVG("M4 6h16v14H4zM4 10h16M8 3v4M16 3v4")};
  /* ---------- Anuncios de MUESTRA a tamaño real (solo modo desarrollador: "seeddev.ads") ----------
     Maquetas locales con las medidas de los bloques de Google, para ver cómo quedaría la app. No cargan nada de Google.
     Qué formato va en cada lugar: docs/anuncios.md. */
  const dev=k=>{try{return localStorage.getItem("seeddev.on")==="1"&&localStorage.getItem("seeddev."+k)==="1"}catch(e){return false}};
  const movil=()=>innerWidth<640;
  /* formato por lugar: [clave, ancho, alto] (0 = ancho completo / alto según contenido) */
  function formato(tipo){
    if(tipo==="inicio"||tipo==="noticias"||tipo==="feed")return["infeed",0,0];
    if(tipo==="lateral")return innerHeight>=900?["sky",160,600]:["sq",200,200];
    if(tipo==="ancla")return movil()?["banner",320,50]:["leader",728,90];
    return movil()?["adapt",0,0]:["rect",300,250]}
  const NOMBRE={infeed:"dv.fInfeed",adapt:"dv.fAdapt",rect:"dv.fRect",sky:"dv.fSky",sq:"dv.fSq",banner:"dv.fBanner",leader:"dv.fLeader"};
  function maqueta(tipo){const [f,w,h]=formato(tipo),m=el("div",{class:"ad-mock adm-"+f,"data-adm":tipo||"normal"});
    if(w){m.style.width=w+"px";m.style.height=h+"px"}
    const med=w?w+" × "+h:t(f==="infeed"?"dv.sFluid":"dv.sFull");
    m.append(el("small",{class:"ad-lab"},t("dv.adLab")),el("span",{class:"adm-ch","aria-hidden":"true"},"i ✕"));
    const cu=el("span",{class:"adm-body"});cu.append(el("span",{class:"adm-img","aria-hidden":"true"}));
    const tx=el("span",{class:"adm-tx"});tx.append(el("b",{},t("dv.adT")),el("span",{},t("dv.adS")));cu.append(tx,el("span",{class:"adm-cta"},t("dv.adB")));
    m.append(cu,el("span",{class:"adm-size"},med+" · "+t(NOMBRE[f])));
    /* El feed de Comunidad usa "normal": ahí va in-feed nativo */
    if(tipo==="normal")requestAnimationFrame(()=>{if(m.closest("#v-social"))m.replaceWith(maqueta("feed"))});
    return m}
  /* Anclado inferior (opcional): barra fija abajo con 320×50 en celular o 728×90 en computador */
  function ancla(){document.querySelector(".ad-anchor")?.remove();let on=false;try{on=dev("ads")&&dev("anchor")&&!premium}catch(e){}
    document.documentElement.classList.toggle("has-adanchor",on);if(!on)return;
    const b=el("div",{class:"ad-anchor",role:"complementary","aria-label":t("dv.adLab")}),x=el("button",{type:"button",class:"ad-anchor-x","aria-label":t("ad.close")},"✕");
    x.onclick=()=>{b.remove();document.documentElement.classList.remove("has-adanchor")};b.append(maqueta("ancla"),x);document.body.append(b)}
  /* Un espacio de anuncio: muestra (modo desarrollador), real si hay AdSense, o promo de la casa. */
  function espacio(tipo){return dev("ads")?maqueta(tipo):real()?bloque(tipo):casa(tipo)}
  return{real,bloque,cambio,casa,espacio,maqueta,ancla,formato};
})();
window.PyAnuncios=PyAnuncios; /* visible como window.PyAnuncios para los demás módulos */
