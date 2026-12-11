/* Ventanas en el computador (≥901 px): las hojas grandes pasan a un panel ancho con cabecera fija
   y dos columnas. En el celular no se toca nada (sheet() en app.js solo llama a PyVentanas si es computador). */
const PyVentanas=(()=>{const DESK=matchMedia("(min-width: 901px)");
  const E=(tag,attrs,...kids)=>el(tag,attrs||{},...kids);
  /* Qué va arriba (cabecera) y qué va a la columna derecha, según el tipo de hoja */
  const KINDS=[
    {is:s=>s.classList.contains("ns2"),kind:"news",head:[".ss-hd","h2.ss-h"],side:[".ns-imp",".ns-sim",".ns-acts",".ns-more",".ss-more"]},
    {is:s=>s.classList.contains("ins-sheet"),kind:"ins",head:[".ss-hd","h2.ss-h",".an-chips"],side:[".ss-box.you",".ss-act"]},
    {is:s=>s.classList.contains("sim-sheet"),kind:"sim",head:[".ss-hd"],side:[".sx-res",".ss-act",".sm-disc"]},
    {is:s=>s.classList.contains("ev-sheet"),kind:"ev",head:[".tags","h2",".meta"],side:[]},
    {is:s=>s.classList.contains("hold-sheet"),kind:"mid"},
    {is:s=>s.querySelector(".pick-grid"),kind:"mid"},
  ];
  function lay(s){if(!DESK.matches)return;const k=KINDS.find(x=>x.is(s));if(!k)return;s.classList.add("vt","vt-"+k.kind);if(k.kind==="mid")return;
    const x=s.querySelector(":scope>.x"),top=E("div",{class:"vt-top"}),ttl=E("div",{class:"vt-ttl"}),body=E("div",{class:"vt-body"}),main=E("div",{class:"vt-main"}),side=E("div",{class:"vt-side"});
    k.head.forEach(q=>{const n=s.querySelector(":scope>"+q);if(n)ttl.append(n)});
    const sideSet=new Set(k.side.map(q=>s.querySelector(":scope>"+q)).filter(Boolean));
    [...s.children].forEach(n=>{if(n===x||n.classList.contains("grab"))return;(sideSet.has(n)?side:main).append(n)});
    k.side.forEach(q=>{const n=[...sideSet].find(z=>z.matches(q));if(n)side.append(n)});// orden fijo en la derecha
    top.append(ttl);if(x)top.append(x);body.append(main,side);s.append(top,body);
    if(k.kind==="news")news(s,side);if(k.kind==="ins")ins(s,side);if(k.kind==="ev")ev(s,side,main);if(k.kind==="sim")side.classList.add("vt-stick")}
  /* Noticia: las relacionadas salen del desplegable y quedan a la vista, a la derecha */
  function news(s,side){const d=side.querySelector(".ss-more"),rel=d?.querySelector(".related");
    if(rel){const box=E("div",{class:"ss-box vt-rel"});rel.querySelector(".lbl")?.classList.add("ss-lbl");box.append(...rel.childNodes);rel.remove();side.insertBefore(box,d)}
    if(d)d.open=true}
  /* Análisis: gráfico de los últimos 3 meses junto a la explicación */
  function ins(s,side){const sym=s.dataset.sym;if(!sym||!D.precios[sym])return;
    const sr=(serie(sym)||[]).slice(-66);if(sr.length<5)return;const id="vt"+Date.now().toString(36);
    const c=E("div",{class:"ss-box vt-chart"}),box=E("div",{class:"chartbox",id:id+"B"}),svg=sv("svg",{class:"big",id:id+"S",role:"img","aria-label":t("vt.chart3m")+" · "+nm(sym)}),tip=E("div",{class:"tip",id:id+"T",hidden:""});
    const first=sr[0][1],last=sr.at(-1)[1],per=(last-first)/first*100;
    const hd=E("div",{class:"vt-ch-hd"});hd.append(E("span",{class:"ss-lbl"},t("vt.chart3m")),E("b",{class:"num "+(per>=0?"up":"dn")},pctf(per)));
    box.append(svg,tip);c.append(hd,box);side.prepend(c);
    const pts=sr.map(q=>[T(q[0]),q[1]]),draw=()=>{if(!box.isConnected)return;chart(id+"S",id+"B",id+"T",{h:190,anim:!RM.matches,lines:[{pts,c:per>=0?"var(--up)":"var(--down)",area:true}],yfmt:v=>fmtPx(sym,v),xfmt:timeFmt,tipx:timeTip,tipy:(l,q)=>`${fmtPx(sym,q[1])} ${unitOf(sym)}  ${pctf((q[1]-first)/first*100)}`})};
    requestAnimationFrame(()=>requestAnimationFrame(draw))}
  /* Fecha: detalle a la izquierda; a la derecha, el mes en calendario y las otras fechas de ese mes */
  function ev(s,side,main){const e=s._ev;if(!e||!Array.isArray(EV)){s.classList.replace("vt-ev","vt-evs");return}
    const d0=new Date(e.f+"T12:00:00"),y=d0.getFullYear(),m=d0.getMonth(),ym=e.f.slice(0,7),today=new Date(new Date().toDateString());
    const inMonth=EV.filter(o=>o.f.slice(0,7)===ym),byDay={};inMonth.forEach(o=>(byDay[+o.f.slice(8,10)]=byDay[+o.f.slice(8,10)]||[]).push(o));
    const c=E("div",{class:"ss-box vt-cal"});c.append(E("span",{class:"ss-lbl"},new Date(y,m,1).toLocaleDateString(loc(),{month:"long",year:"numeric"})));
    const g=E("div",{class:"vt-grid",role:"grid","aria-label":new Date(y,m,1).toLocaleDateString(loc(),{month:"long",year:"numeric"})});
    const mon=new Date(2024,0,1);for(let i=0;i<7;i++){const d=new Date(mon);d.setDate(1+i);g.append(E("span",{class:"vt-wd","aria-hidden":"true"},d.toLocaleDateString(loc(),{weekday:"narrow"})))}
    const lead=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();for(let i=0;i<lead;i++)g.append(E("span",{class:"vt-d vt-empty","aria-hidden":"true"}));
    for(let d=1;d<=days;d++){const evs=byDay[d]||[],dt=new Date(y,m,d),cls="vt-d"+(d===d0.getDate()?" vt-on":"")+(evs.length?" vt-has":"")+(+dt===+today?" vt-today":"")+(evs.some(o=>o.imp)?" vt-imp":"");
      const lbl=dt.toLocaleDateString(loc(),{weekday:"long",day:"numeric",month:"long"})+(evs.length?" · "+evs.map(o=>o.t[LANG]).join(", "):"");
      if(evs.length&&d!==d0.getDate()){const b=E("button",{type:"button",class:cls,"aria-label":lbl},String(d));b.onclick=()=>reopen(s,evs[0],today);g.append(b)}
      else g.append(E("span",{class:cls,"aria-label":lbl,...(d===d0.getDate()?{"aria-current":"date"}:{})},String(d)))}
    c.append(g);side.append(c);
    const others=inMonth.filter(o=>o!==e).slice(0,6);
    if(others.length){const l=E("div",{class:"ss-box vt-evl"});l.append(E("span",{class:"ss-lbl"},t("vt.month")));
      others.forEach(o=>{const b=E("button",{type:"button",class:"vt-evi"+(o.f<e.f?" past":"")});b.append(E("b",{class:"num"},o.f.slice(8)),E("span",{},o.t[LANG]),o.imp?E("span",{class:"tag w"},t("dt.imp")):"");b.onclick=()=>reopen(s,o,today);l.append(b)});main.append(l)}}
  function reopen(s,o,today){const n=Math.floor((new Date(o.f+"T12:00")-today)/864e5);s.closest(".sheet-wrap")?.querySelector(".x")?.click();setTimeout(()=>eventSheet(o,n),220)}
  return {lay}})();
Object.assign(TXT,{
"vt.chart3m":["Últimos 3 meses","Last 3 months","Últimos 3 meses","3 derniers mois","Letzte 3 Monate"],
"vt.month":["Otras fechas de ese mes","Other dates that month","Outras datas desse mês","Autres dates ce mois-là","Weitere Termine in dem Monat"]
});
