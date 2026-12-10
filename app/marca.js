"use strict";
/* Seed: detalles de marca que se aplican en toda la app (ver docs/marca.md).
   Candado de Premium: algunas pantallas todavía escriben el emoji 🔒 al inicio del título del bloqueo
   (analisis.js, semanal.js, ia.js). Aquí se quita el emoji y se pone la clase .lk, que dibuja el candado
   lineal propio de marca.css. Cuando esas pantallas usen .lk directamente, esto deja de hacer falta. */
(()=>{
  const SEL=".an-gate>b,a.over>b,.m-lock>b",EMO=/^\u{1F512}\uFE0F?\s*/u;
  const una=b=>{const n=b.firstChild;if(n&&n.nodeType===3&&EMO.test(n.data)){n.data=n.data.replace(EMO,"");b.classList.add("lk")}};
  const revisar=r=>{if(r.nodeType!==1)return;if(r.matches(SEL))una(r);else if(r.firstElementChild)r.querySelectorAll(SEL).forEach(una)};
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)revisar(n)}).observe(document.body,{childList:true,subtree:true});
  revisar(document.body);
})();
