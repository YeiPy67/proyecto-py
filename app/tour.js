/* Proyecto Py — recorrido guiado. Uno solo, en Inicio, cuando ya anotaste algo: fondo borroso, un hueco sobre
   el botón del que se habla, una flechita y un texto corto. 2 pasos; tocar fuera lo cierra. */
"use strict";
Object.assign(TXT,{
"tour.next":["Siguiente","Next","Próximo","Suivant","Weiter"],
"tour.skip":["Saltar","Skip","Pular","Passer","Überspringen"],
"tour.ok":["Entendido","Got it","Entendi","Compris","Verstanden"],
"tour.h1":["Esto es todo tu dinero: lo invertido y lo que tienes guardado. Tócalo para ver el detalle.","This is all your money: invested and saved. Tap it for details.","Este é todo o seu dinheiro: investido e guardado. Toque para ver detalhes.","Voici tout votre argent : investi et épargné. Touchez pour le détail.","Das ist dein ganzes Geld: angelegt und gespart. Antippen für Details."],
"tour.h2":["Cada fila es una empresa que tienes o sigues, con su última noticia. Tócala para ver su precio y sus noticias.","Each row is a company you own or follow, with its latest headline. Tap it for its price and news.","Cada linha é uma empresa que você tem ou segue, com a última notícia. Toque para ver preço e notícias.","Chaque ligne est une entreprise que vous avez ou suivez, avec son dernier titre. Touchez pour son cours et ses actualités.","Jede Zeile ist ein Unternehmen, das du besitzt oder dem du folgst, mit der neuesten Schlagzeile. Antippen für Kurs und News."],
"tour.h3":["Aquí están las noticias, solo de tus empresas.","Here’s the news, only about your companies.","Aqui estão as notícias, só das suas empresas.","Ici, les actualités : seulement celles de vos entreprises.","Hier sind die News, nur zu deinen Firmen."],
"tour.h4":["¿Una palabra que no entiendes? Aquí quedan las que ya salieron, explicadas en simple.","A word you don’t get? The ones you’ve seen are here, explained simply.","Uma palavra que você não entende? As que já apareceram ficam aqui, explicadas.","Un mot incompris ? Ceux déjà vus sont ici, expliqués simplement.","Ein Wort unklar? Die bisher gesehenen stehen hier, einfach erklärt."],
});

const PyTour=(()=>{
  /* Un solo recorrido corto, en Inicio y solo cuando ya hay algo tuyo que mostrar (prueba con 5 personas:
     había un tour en cada pestaña y se sumaban a las demás ventanas antes de ver el primer valor). */
  const STEPS={home:[["#homeMoney","tour.h1"],["#homeOwn .co-row,#homeWatch .co-row","tour.h2"]]};
  const done=()=>store.get("tourDone",{});
  let o=null,steps=[],i=0,view="",retry=0;
  /* Solo se muestran pasos cuyo objetivo se ve de verdad (antes un paso podía apuntar a la esquina 0,0) */
  const vis=e=>{if(!e||!e.isConnected||!e.getClientRects().length)return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(e).visibility!=="hidden"&&!e.closest("[hidden],[inert]")};
  const find=sel=>[...document.querySelectorAll(sel)].find(vis);
  const blocked=()=>[...document.querySelectorAll(".wel,#onb,.sheet-wrap,#inter,.vid-full,#consent,#acctWall,#impModal")].some(e=>e.getClientRects().length&&!e.hidden);
  const tiene=()=>(typeof holdings!=="undefined"&&holdings.length)||(typeof cash!=="undefined"&&cash.length);
  function maybe(v){clearTimeout(retry);if(o||done()[v]||!STEPS[v])return;const Q=new URLSearchParams(location.search);if(Q.has("shot")&&!Q.has("tour"))return;
    if(!Q.has("tour")&&!tiene())return;
    /* En pantallas anchas no se muestra (prueba de usabilidad 2, Ana a 1366 px): ahí la tarjeta ya dice «Ver detalle ›»
       y el globo no aportaba; además se calculaba antes de que terminara el diseño de 2 columnas y quedaba en la esquina. */
    if(!Q.has("tour")&&matchMedia("(min-width:1024px)").matches)return;
    retry=setTimeout(()=>{if(VIEW!==v)return;if(blocked())return maybe(v);quieto(v,()=>start(v))},Q.has("shot")?50:700)}
  /* Espera a que el primer objetivo esté en su sitio dos cuadros seguidos (máximo ~1,5 s) */
  function quieto(v,go){const sel=STEPS[v][0][0];let prev="",n=0;const mira=()=>{if(VIEW!==v||o)return;const e=find(sel),r=e?.getBoundingClientRect(),k=r?[r.left,r.top,r.width,r.height].map(Math.round).join():"";
      if(k&&k===prev||++n>20)return go();prev=k;setTimeout(mira,75)};mira()}
  function start(v){view=v;steps=STEPS[v].map(([s,k])=>({s,e:find(s),k})).filter(x=>x.e);if(!steps.length)return;i=0;
    o=el("div",{class:"tour",role:"dialog","aria-modal":"true","aria-label":t("tour.lbl")});
    o.innerHTML='<div class="tour-blur"></div><div class="tour-ring"></div><div class="tour-pop"><i class="tour-arr"></i><p class="tour-tx"></p><div class="tour-ft"><span class="tour-n"></span><button type="button" class="btn sm tour-skip"></button><button type="button" class="btn sm pri tour-next"></button></div></div>';
    document.body.append(o);o.querySelector(".tour-skip").onclick=e=>{e.stopPropagation();end()};o.querySelector(".tour-next").onclick=e=>{e.stopPropagation();next()};
    /* Tocar fuera de la burbuja cierra el recorrido (en el celular no hay Esc) */
    o.addEventListener("click",e=>{if(!e.target.closest(".tour-pop"))end()});addEventListener("keydown",key);addEventListener("resize",place);addEventListener("scroll",place,{passive:true});
    show();requestAnimationFrame(()=>o?.classList.add("on"))}
  const key=e=>{if(e.key==="Escape")end();else if(e.key==="ArrowRight"){e.preventDefault();next()}};
  function show(){const s=steps[i];if(!vis(s.e))s.e=find(s.s);if(!s.e){steps.splice(i,1);return i<steps.length?show():end()}
    s.e.scrollIntoView({block:"center",behavior:"instant"});
    o.querySelector(".tour-tx").textContent=t(s.k);o.querySelector(".tour-n").textContent=steps.length>1?`${i+1}/${steps.length}`:"";
    const last=i===steps.length-1;o.querySelector(".tour-next").textContent=t(last?"tour.ok":"tour.next");const sk=o.querySelector(".tour-skip");sk.textContent=t("tour.skip");sk.hidden=last;
    const p=o.querySelector(".tour-pop");p.classList.remove("in");void p.offsetWidth;p.classList.add("in");place();[250,600].forEach(ms=>setTimeout(place,ms));setTimeout(()=>o?.querySelector(".tour-next").focus(),50)}
  /* Medidas en px de CSS: con zoom o letra grande, getBoundingClientRect() viene en px de pantalla y left/top en px de CSS.
     Se divide por el zoom real (ancho en pantalla / ancho en CSS) para que la burbuja no se salga de la pantalla. */
  function place(){if(!o)return;const s=steps[i];if(!s)return;if(!vis(s.e))s.e=find(s.s);if(!s.e)return;const O=o.getBoundingClientRect(),W=o.offsetWidth||innerWidth,H=o.offsetHeight||innerHeight,z=O.width/W||1;
    const R=s.e.getBoundingClientRect(),pd=8,m=10;
    const x=Math.max(4,(R.left-O.left)/z-pd),y=Math.max(4,(R.top-O.top)/z-pd),w=Math.max(8,Math.min(W-4-x,R.width/z+pd*2)),h=Math.max(8,Math.min(H-4-y,R.height/z+pd*2)),rad=Math.min(18,h/2);
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><path fill-rule="evenodd" d="M0 0H${W}V${H}H0Z M${x+rad} ${y}H${x+w-rad}A${rad} ${rad} 0 0 1 ${x+w} ${y+rad}V${y+h-rad}A${rad} ${rad} 0 0 1 ${x+w-rad} ${y+h}H${x+rad}A${rad} ${rad} 0 0 1 ${x} ${y+h-rad}V${y+rad}A${rad} ${rad} 0 0 1 ${x+rad} ${y}Z"/></svg>`;
    const b=o.querySelector(".tour-blur"),u=`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;b.style.maskImage=b.style.webkitMaskImage=u;b.style.maskSize=b.style.webkitMaskSize=W+"px "+H+"px";
    Object.assign(o.querySelector(".tour-ring").style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px",borderRadius:rad+"px"});
    const p=o.querySelector(".tour-pop"),pw=Math.min(340,W-2*m);p.style.width=pw+"px";p.style.maxHeight=(H-2*m)+"px";const ph=Math.min(p.offsetHeight,H-2*m);
    /* Debajo si cabe (o si hay más espacio abajo); si no, encima; siempre dentro de la pantalla */
    const sb=H-(y+h)-14-m,sa=y-14-m,below=sb>=ph||sb>=sa;let top=below?y+h+14:y-ph-14;top=Math.max(m,Math.min(H-ph-m,top));
    const px=Math.min(W-pw-m,Math.max(m,x+w/2-pw/2));p.style.left=px+"px";p.style.top=top+"px";p.classList.toggle("up",!below);
    const ar=o.querySelector(".tour-arr");ar.hidden=top<y+h&&top+ph>y;ar.style.left=Math.min(pw-22,Math.max(14,x+w/2-px-8))+"px"}
  function next(){if(!o)return;if(i<steps.length-1){i++;show()}else end()}
  function end(){if(!o)return;PyMedir.ev("recorrido",view+" "+(i+1)+"/"+steps.length);const d=done();d[view]=true;store.set("tourDone",d);const x=o;o=null;x.classList.remove("on");setTimeout(()=>x.remove(),300);
    removeEventListener("keydown",key);removeEventListener("resize",place);removeEventListener("scroll",place)}
  function reset(){store.del("tourDone");if(VIEW==="home")maybe("home")}
  return{maybe,reset,start}})();
window.PyTour=PyTour; /* visible como window.PyTour para los demás módulos */
Object.assign(TXT,{"tour.lbl":["Recorrido rápido","Quick tour","Tour rápido","Visite rapide","Kurze Tour"]});
