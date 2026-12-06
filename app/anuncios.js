"use strict";
/* Proyecto Py — anuncios reales (Google AdSense) listos para encender.
   Mientras PY_CONFIG.adsense.client esté vacío, la app muestra los marcadores "67".
   Para encender: crear cuenta en AdSense (necesita dominio propio), poner el id "ca-pub-..." en config.js
   y los ids de los bloques en adsense.slots. ads.txt va en la raíz del dominio (plantilla en app/ads.txt.ejemplo).
   Reglas de Google que se respetan aquí:
   - Nada de anuncios dentro de ventanas emergentes propias: con anuncios reales se apaga el intersticial "67".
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
  return{real,bloque,cambio};
})();
window.PyAnuncios=PyAnuncios; /* visible como window.PyAnuncios para los demás módulos */
