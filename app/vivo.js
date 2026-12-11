"use strict";
/* Proyecto Py — precios en vivo, gratis.
   Cripto: canal público de Coinbase (sin clave). Acciones: Finnhub si config.js trae finnhubKey (clave gratis).
   Sin eso, los precios vienen de la última actualización (cada 5 minutos en horario extendido; PyMkt.refrescar los vuelve a pedir). */
const PyVivo=(()=>{
  const CRYPTO={"BTC-USD":"BTC-USD","ETH-USD":"ETH-USD","SOL-USD":"SOL-USD"};
  let timer=null,lastFull=0;const pend={};
  /* Una sola foto de precios en pantalla: el precio en vivo se guarda aparte (pend) y solo entra a D.precios cuando
     se puede actualizar TODO lo visible a la vez. Si cambia algún % que se muestra (a 1 decimal), se vuelve a dibujar
     la pantalla entera (como hace PyMkt.refrescar); si solo cambian centavos, se actualizan los números marcados.
     Así nunca hay en pantalla "BTC −4,7 %" en una frase y "▼ 6,0 %" en la tarjeta de al lado. */
  const touch=(s,px)=>{if(D?.precios?.[s]&&px>0)pend[s]=px};
  const ocupado=()=>{const a=document.activeElement;return document.querySelector(".sheet-wrap")||!$("impModal").hidden||(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))};
  const r1=v=>fix(Math.abs(v),1)+(v<0?"-":"");
  function refresh(){const ks=Object.keys(pend);if(!ks.length||document.hidden||ocupado())return;
    const pctDe=s=>{const p=D.precios[s];return(pend[s]/(p.prev||pend[s])-1)*100};
    const cambiaPct=ks.some(s=>r1(pctDe(s))!==r1(D.precios[s].cambio));
    if(cambiaPct&&Date.now()-lastFull<120000)return;/* como mucho un redibujo cada 2 min (cada 20 s se sentía como si la página se recargara); mientras tanto sigue la foto anterior */
    let n=0;ks.forEach(s=>{if(PyMkt.vivo(s,pend[s]))n++;delete pend[s]});if(!n)return;
    if(cambiaPct&&typeof render==="function"){lastFull=Date.now();window.LIVE_TICK=true;const y=scrollY;document.documentElement.classList.add("live-tick");try{render()}finally{scrollTo(0,y);setTimeout(()=>{window.LIVE_TICK=false;document.documentElement.classList.remove("live-tick")},400)}return}
    // Solo se actualizan los números que cambian, sin volver a dibujar la pantalla (eso causaba el parpadeo)
    document.querySelectorAll("[data-live]").forEach(n=>{const sym=n.dataset.live,p=D.precios[sym];if(!p)return;
      const k=n.dataset.kind,txt=k==="chg"?pctf(p.cambio):k==="arrow"?(p.cambio>=0?"▲ ":"▼ ")+fix(Math.abs(p.cambio),1)+" %":k==="usd"?usd(p.precio):fmtPx(sym,p.precio);
      if(n.textContent!==txt){n.textContent=txt;if(k==="chg")n.className="chg "+(p.cambio>=0?"up":"dn");if(k==="arrow"){n.classList.toggle("up",p.cambio>=0);n.classList.toggle("dn",p.cambio<0)}}});
    if(VIEW==="home"&&window.homeLive)window.homeLive()}
  function crypto(){try{const ws=new WebSocket("wss://ws-feed.exchange.coinbase.com");
      ws.onopen=()=>ws.send(JSON.stringify({type:"subscribe",product_ids:Object.values(CRYPTO),channels:["ticker"]}));
      ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type!=="ticker")return;const px=+m.price;touch(m.product_id,px)};
      ws.onclose=()=>setTimeout(crypto,15000)}catch(e){}}
  function stocks(key){const syms=[...new Set([...mySyms(),...psyms()])].filter(s=>!CRYPTO[s]&&!/[=^]/.test(s));if(!syms.length)return;
    try{const ws=new WebSocket("wss://ws.finnhub.io?token="+encodeURIComponent(key));
      ws.onopen=()=>syms.slice(0,50).forEach(s=>ws.send(JSON.stringify({type:"subscribe",symbol:s})));
      ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type!=="trade")return;m.data.forEach(d=>touch(d.s,d.p))};
      ws.onclose=()=>setTimeout(()=>stocks(key),30000)}catch(e){}}
  function init(){if(!("WebSocket" in window))return;crypto();const k=(window.PY_CONFIG||{}).finnhubKey;if(k)stocks(k);timer=setInterval(refresh,3000)}
  return{init};
})();
window.PyVivo=PyVivo; /* visible como window.PyVivo para los demás módulos */
