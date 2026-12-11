"use strict";
/* Proyecto Py — "Tu análisis": análisis automático y personal (lo que tienes y lo que sigues), en el Inicio.
   Se calcula en el aparato con precios, noticias y fechas; no es consejo: describe datos y propone cosas
   para PROBAR en el simulador o revisar en el calendario. El plan de la persona ("sigo aportando" /
   "no voy a meter más" / "aún no sé") cambia las ideas. */
const PLANES=["more","hold","unsure"];
function anPlan(){return store.get("plan",null)}
/* Aporte del plan "more": {f:"week"|"2w"|"month", a: monto en la moneda de la app} */
const PLAN_F={week:52/12,"2w":26/12,month:1};
function planAmt(){return store.get("planC",null)}
function planMonthly(){const p=planAmt();return anPlan()==="more"&&p?.a?p.a*(PLAN_F[p.f]||1):0}
function planForm(after){const p=planAmt()||{f:"month",a:null},box=el("div",{class:"an-plan"});
  box.append(el("b",{},t("an.howOften")));const sf=el("div",{class:"seg wrap"});
  [["week","an.f.week"],["2w","an.f.2w"],["month","an.f.month"]].forEach(([k,l])=>{const b=el("button",{type:"button","aria-pressed":String(p.f===k)},t(l));b.onclick=()=>{p.f=k;store.set("planC",p);sf.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)))};sf.append(b)});
  box.append(sf,el("b",{},t("an.howMuch")));const fx=fxNow(),nice=v=>{const x=v*fx;return fx===1?v:+Number(x).toPrecision(2)},m0=v=>new Intl.NumberFormat(loc(),{style:"currency",currency:CUR,maximumFractionDigits:0}).format(v);
  const ch=el("div",{class:"chips"}),inp=el("input",{type:"text",inputmode:"decimal",placeholder:t("an.other"),class:"an-amt"});
  [20,50,100,250].map(nice).forEach(v=>{const b=el("button",{type:"button",class:"chip","aria-pressed":String(p.a===v)},m0(v));b.onclick=()=>{p.a=v;store.set("planC",p);PyMedir.ev("plan_monto",String(v));after()};ch.append(b)});
  inp.onchange=()=>{const v=PyParse?.num?PyParse.num(inp.value):+inp.value.replace(/[^\d.,]/g,"").replace(",",".");if(v>0){p.a=v;store.set("planC",p);after()}};
  ch.append(inp);box.append(ch,el("p",{class:"note"},t("an.planNote")));return box}
/* cambio por FECHAS (7/30/365 días), así sirve igual para acciones y cripto (que cotiza los 7 días) */
const pctChg=(sr,n)=>{if(!sr||sr.length<2)return null;const days={5:7,21:30,250:365}[n]||Math.round(n*7/5),lim=T(sr.at(-1)[0])-days*864e5;
  let i=sr.length-1;while(i>0&&T(sr[i][0])>lim)i--;if(T(sr[i][0])>lim)return null;const a=sr[i][1],b=sr.at(-1)[1];return a?(b/a-1)*100:null};
function anSym(s){const p=D.precios[s];if(!p)return null;const sr=serie(s);
  const w=pctChg(sr,5),m=pctChg(sr,21),y=pctChg(sr,250);
  const rng=p.max52&&p.min52&&p.max52>p.min52?(p.precio-p.min52)/(p.max52-p.min52):null;
  const last=sr.slice(-61),r=[];for(let i=1;i<last.length;i++)r.push(Math.log(last[i][1]/last[i-1][1]));
  const vol=r.length>10?Math.sqrt(r.reduce((a,x)=>a+x*x,0)/r.length)*Math.sqrt(252)*100:null;
  const ma50=sr.length>50?sr.slice(-50).reduce((a,x)=>a+x[1],0)/50:null;
  const ns=(typeof newsOf==="function"?newsOf(s):[]).filter(n=>Date.now()-nDate(n)<3*864e5);
  let pos=0,neg=0;ns.forEach(n=>{const k=typeof toneOf==="function"?toneOf(n.t):0;if(k>0)pos++;else if(k<0)neg++});
  const today=new Date(new Date().toDateString());
  const ev=(EV||[]).filter(e=>e.sym===s&&new Date(e.f+"T12:00")>=today).sort((a,b)=>a.f.localeCompare(b.f))[0]||null;
  const evIn=ev?Math.floor((new Date(ev.f+"T12:00")-today)/864e5):null;
  const dy=p.div12&&p.precio?p.div12/p.precio*100:0;
  return{s,p,day:p.cambio,w,m,y,rng,vol,trend:ma50?(p.precio/ma50-1)*100:null,news:ns.length,pos,neg,ev,evIn,dy,own:ownQty(s)>0}}

/* Frases destacadas (de más a menos llamativas) para el Inicio. */
function anInsights(){const out=[],syms=mySyms(),A=syms.map(anSym).filter(Boolean),tt=totals();
  // cartera: concentración y día
  if(holdings.length&&tt.investUSD>0){const by={};holdings.forEach(h=>{const p=D.precios[h.s];if(p)by[h.s]=(by[h.s]||0)+h.q*p.precio});
    const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0],sh=top[1]/(tt.totalUSD||tt.investUSD)*100;
    if(sh>=50)out.push({w:60+sh/5,ic:"%",k:"an.conc",v:{s:lab(top[0]),x:fix(sh,0)},go:"#what?"+top[0],s:top[0]});
    {const te=Object.entries(by).filter(([s])=>["tech","ai"].includes(INFO[s]?.[1])),ts=te.reduce((a,x)=>a+x[1],0)/(tt.totalUSD||1)*100;
      if(te.length>=2&&ts>=60)out.push({w:50+ts/5,ic:"%",k:"an.tech",v:{x:fix(ts,0)},go:"#portfolio"})}
    const cr=Object.entries(by).filter(([s])=>/-USD$/.test(s)).reduce((a,x)=>a+x[1],0)/(tt.totalUSD||1)*100;
    if(cr>=25)out.push({w:45,ic:"₿",k:"an.crypto",v:{x:fix(cr,0)}});
    if(tt.cashUSD>0&&tt.cashUSD/tt.totalUSD>.4)out.push({w:40,ic:"0",k:"an.cash",v:{x:fix(tt.cashUSD/tt.totalUSD*100,0)}})}
  A.forEach(a=>{const L=lab(a.s),base=a.own?8:0;
    if(Math.abs(a.day)>=3)out.push({w:50+Math.abs(a.day)*3+base,ic:a.day>0?"▲":"▼",cls:a.day>0?"up":"dn",k:a.day>0?"an.bigUp":"an.bigDn",v:{s:L,x:fix(Math.abs(a.day),1)},go:"#market?"+a.s,s:a.s,mv:a.day/100});
    if(a.w!=null&&Math.abs(a.w)>=7)out.push({w:38+Math.abs(a.w)+base,ic:a.w>0?"▲":"▼",cls:a.w>0?"up":"dn",k:a.w>0?"an.wUp":"an.wDn",v:{s:L,x:fix(Math.abs(a.w),1)},go:"#market?"+a.s,s:a.s,mv:a.w/100,wk:1});
    if(a.rng!=null&&a.rng>=.95)out.push({w:36+base,ic:"⌃",k:"an.high",v:{s:L},go:"#market?"+a.s,s:a.s});
    if(a.rng!=null&&a.rng<=.05)out.push({w:36+base,ic:"⌄",k:"an.low",v:{s:L},go:"#market?"+a.s,s:a.s});
    if(a.ev&&a.evIn<=14)out.push({w:52-a.evIn+base+(a.ev.imp?6:0),ic:"◷",k:"an.ev",v:{s:L,e:a.ev.t[LANG],d:inDays(a.evIn)},go:"#dates",s:a.s});
    if(a.news>=3&&(a.pos>=2*a.neg+2||a.neg>=2*a.pos+2))out.push({w:30+a.news+base,ic:"•",cls:a.pos>a.neg?"up":"dn",k:a.pos>a.neg?"an.nPos":"an.nNeg",v:{s:L,n:a.news},go:"#news?"+a.s,s:a.s})});
  out.sort((a,b)=>b.w-a.w);const seen=new Set();return out.filter(i=>!i.s||(seen.has(i.s)?false:(seen.add(i.s),true)))}

/* Ideas para probar según el plan (nunca "compra/vende"). */
function anIdeas(){const plan=anPlan(),own=ownSyms(),first=own[0]||mySyms()[0]||"VOO",ideas=[],tt=totals();
  const A=mySyms().map(anSym).filter(Boolean);
  const volat=A.filter(a=>a.vol).sort((a,b)=>b.vol-a.vol)[0];
  const nextEv=A.filter(a=>a.ev).sort((a,b)=>a.evIn-b.evIn)[0];
  if(plan==="more"){const pa=planAmt();
    if(pa?.a){const y=planMonthly()*12;ideas.push({k:"an.i.dcaAmt",v:{a:money(pa.a),f:t("an.f."+pa.f).toLowerCase(),s:lab(first),y:money(y)},go:"#what?"+first,btn:"an.b.sim",pre:()=>{if(SM){SM.c=planMonthly();SM.h=12}else store.set("sm",Object.assign(store.get("sm",{}),{c:planMonthly(),h:12}))}})}
    else ideas.push({k:"an.i.dca",v:{s:lab(first)},go:"#what?"+first,btn:"an.b.sim"});
    if(nextEv)ideas.push({k:"an.i.evMore",v:{s:lab(nextEv.s),d:fD(nextEv.ev.f,{day:"numeric",month:"long"})},go:"#dates",btn:"an.b.dates"});
    if(own.length===1)ideas.push({k:"an.i.compare",v:{s:lab(first)},go:"#search",btn:"an.b.search"});
    ideas.push({k:"an.i.long",go:"#sim",btn:"an.b.long"})}
  else if(plan==="hold"){
    if(volat)ideas.push({k:"an.i.drop",v:{s:lab(volat.s)},go:"#what?"+volat.s,btn:"an.b.sim"});
    if(holdings.length&&tt.investUSD)ideas.push({k:"an.i.weights",go:"#portfolio",btn:"an.b.port"});
    if(nextEv)ideas.push({k:"an.i.evHold",v:{s:lab(nextEv.s),d:fD(nextEv.ev.f,{day:"numeric",month:"long"})},go:"#dates",btn:"an.b.dates"});
    const dv=A.filter(a=>a.own&&a.dy>=1).sort((a,b)=>b.dy-a.dy)[0];if(dv)ideas.push({k:"an.i.div",v:{s:lab(dv.s),x:fix(dv.dy,1)},go:"#market?"+dv.s,btn:"an.b.see"})}
  else{ideas.push({k:"an.i.unsure",go:"#what?"+first,btn:"an.b.sim"});if(nextEv)ideas.push({k:"an.i.evHold",v:{s:lab(nextEv.s),d:fD(nextEv.ev.f,{day:"numeric",month:"long"})},go:"#dates",btn:"an.b.dates"})}
  return ideas.slice(0,3)}

const goTo=h=>{document.querySelector(".sheet-wrap .sheet-x, .sheet-wrap [data-close]")?.click();setTimeout(()=>location.hash=h,180)};

/* Tarjeta del Inicio */
function homeAnalysis(){if(!mySyms().length)return null;const ins=anInsights().slice(0,4);const c=el("section",{class:"card an-home an-v2",id:"homeAn"});
  const hd=el("div",{class:"an-h"}),ht=el("div",{class:"stack0"});ht.append(el("h2",{},t("an.title")),el("span",{class:"note"},t("an.homeSub")));hd.append(ht,el("span",{class:"pill-pr"},"★ Premium"));c.append(hd);
  if(!ins.length){c.append(el("p",{class:"an-calm"},t("an.calm")));return c}
  /* Sin Premium (v77): todo el análisis es Premium. Se ve de qué trata cada punto y a quién toca, sin el punto */
  if(!premium)return anAdelanto(ins,{mini:1})
  const grid=el("div",{class:"an-tiles"});
  /* Sin Premium: el primer punto completo y los demás borrosos, con la caja de "N puntos más" (pedido del dueño, 11 dic) */
  ins.forEach((i,k)=>{const lock=!premium&&k>0,b=el("button",{type:"button",class:"an-tile "+(i.cls||"")+(lock?" locked":""),...(lock?{tabindex:"-1","aria-hidden":"true"}:{})});
    b.append(el("span",{class:"an-tic"},i.ic||"•"),el("span",{class:"an-ttx"},t(i.k,i.v)));if(!lock){b.append(el("span",{class:"an-go","aria-hidden":"true"},"›"));b.onclick=()=>insightSheet(i)}grid.append(b)});
  c.append(grid);
  if(!premium&&ins.length>1){const g=el("a",{class:"an-gate",href:"#premium"}),bt=el("b",{});bt.append(el("span",{class:"lk","aria-hidden":"true"}),document.createTextNode(t("an.gateT",{n:ins.length-1})));g.append(bt,el("span",{class:"note"},t("an.gateS")),el("span",{class:"btn pri sm"},t("an.gateBtn")));c.append(g)}
  else{const f=el("div",{class:"an-foot"}),all=el("button",{class:"btn pri sm",type:"button"},t("an.open"));all.onclick=()=>openAnalysis();f.append(all,el("span",{class:"note"},t("an.notAdvice")));c.append(f)}
  return c}

/* Adelanto del análisis (adelanto.js): el tema de cada punto y su activo, nunca el texto del punto */
const AN_TEMA={"an.conc":"conc","an.tech":"tech","an.crypto":"crypto","an.cash":"cash","an.bigUp":"move","an.bigDn":"move","an.wUp":"move","an.wDn":"move","an.high":"range","an.low":"range","an.ev":"ev","an.nPos":"news","an.nNeg":"news"};
function anAdelanto(ins,o){o=o||{};/* puntos del mismo tema juntos: "Un movimiento fuerte · BTC, NVDA y GOOGL" */
  const tm=new Map();ins.forEach(i=>{const k=AN_TEMA[i.k]||"move";if(!tm.has(k))tm.set(k,{n:0,s:[]});const x=tm.get(k);x.n++;if(i.s)x.s.push(i.s)});
  const partes=[...tm].map(([k,x])=>({l:t("an.tm."+k)+(x.s.length?" · "+PyAdelanto.activos(x.s,3):""),n:x.n>1?x.n:null}));
  if(o.page){const evs=(EV||[]).filter(e=>new Date(e.f+"T12:00")>=new Date(new Date().toDateString())).length,cos=mySyms().length;
    partes.push({l:t("st.byCo")},{l:t("an.dates"),r:evs?PyAdelanto.n("adl.nDates",evs):""},{l:t("an.planT")},{l:t("an.each"),r:cos?PyAdelanto.n("adl.nAssets",cos):""},{l:t("sem.title")},{l:t("inf.title")});if(AN?.secciones?.length)partes.push({l:t("an.wkT"),r:PyAdelanto.n("adl.nSecs",AN.secciones.length)})}
  const syms=[...new Set([...ins.map(i=>i.s),...(o.page?ownSyms():[])].filter(Boolean))];
  return PyAdelanto.caja({id:o.page?"analisis":"homeAn",cls:"an-adl",mini:o.mini,t:ins.length?t("an.teT",{n:ins.length}):t("an.teT0"),s:t("an.gateS"),partes,syms})}

/* "Ver análisis completo" lleva a la página (antes era una ventana). */
function openAnalysis(focus){PyMedir.ev("analisis",focus||"");const go=()=>{if(focus==="plan")$("anPlanBlk")?.scrollIntoView({behavior:"smooth",block:"start"});else scrollTo({top:0,behavior:"smooth"})};
  if(VIEW!=="analysis"){location.hash="#analysis";setTimeout(go,450)}else go()}

/* Explicación de un punto: qué pasó, por qué pudo pasar (mercado + noticias + fechas), cómo te afecta y simular. */
function insightSheet(i){if(!i.s||!D.precios[i.s]){if(i.go)location.hash=i.go;return}
  const s=i.s,p=D.precios[s],a=anSym(s);PyMedir.ev("insight",i.k);
  sheet((sh,close)=>{sh.classList.add("story-sheet","ins-sheet");sh.dataset.sym=s;
    const hd=el("div",{class:"ss-hd"});hd.append(el("span",{class:"st-tile "+(p.cambio>=0?"up":"dn")},lab(s).slice(0,5)));
    const who=el("div",{class:"stack0"});who.append(el("b",{},nm(s)),el("span",{class:"note"},t("an.title")));hd.append(who,el("span",{class:"ss-chg "+(p.cambio>=0?"up":"dn")},(p.cambio>=0?"▲ ":"▼ ")+fix(Math.abs(p.cambio),1)+" %"));
    sh.append(hd,el("h2",{class:"ss-h"},t(i.k,i.v)));
    const ch=el("div",{class:"an-chips"}),chip=(x,cls)=>ch.append(el("span",{class:"an-chip "+(cls||"")},x));
    chip(t("in.d",{x:pctf(a.day)}),a.day>=0?"up":"dn");if(a.w!=null)chip(t("an.f.w",{x:pctf(a.w)}),a.w>=0?"up":"dn");if(a.m!=null)chip(t("an.f.m",{x:pctf(a.m)}),a.m>=0?"up":"dn");if(a.y!=null)chip(t("an.f.y",{x:pctf(a.y)}),a.y>=0?"up":"dn");sh.append(ch);
    // ¿Por qué pudo pasar?
    {const c=el("div",{class:"ss-box why"});c.append(el("span",{class:"ss-lbl"},t("in.why")));
      if(s!=="VOO"&&D.precios.VOO){const wk=!!i.wk,x=wk?a.w:a.day,m=wk?pctChg(serie("VOO"),5):D.precios.VOO.cambio;
        if(x!=null&&m!=null){const same=Math.sign(x)===Math.sign(m)&&Math.abs(m)>=Math.abs(x)*.45;c.append(el("p",{class:"ss-big"},t(same?"in.mkt":"in.own",{s:nm(s),m:pctf(m),p:t(wk?"in.pW":"in.pD")})))}}
      const ns=newsOf(s).filter(n=>Date.now()-nDate(n)<4*864e5);
      if(ns.length){const pos=ns.filter(n=>toneOf(n.t)>0).length,neg=ns.filter(n=>toneOf(n.t)<0).length;
        c.append(el("p",{},t(pos>=neg+2?"in.nPos":neg>=pos+2?"in.nNeg":"in.nMix",{n:ns.length,p:pos,q:neg,s:nm(s)})));
        const g=el("div",{class:"ins-news"});ns.slice(0,3).forEach(n=>g.append(storyCard(n,false)));c.append(g)}
      else c.append(el("p",{},t("in.noNews",{s:nm(s)})));
      if(a.ev)c.append(el("p",{class:"note"},t("an.f.ev",{e:a.ev.t[LANG],d:inDays(a.evIn)})));
      c.append(el("small",{class:"note"},t("st.maybe")));sh.append(c)}
    sh.append(youBox(s));
    {const r=el("div",{class:"ss-act"}),sim=el("button",{class:"btn pri",type:"button"},t("in.sim"));sim.onclick=()=>simSheet(s,{move:i.mv!=null?i.mv:null});
      const co=el("button",{class:"btn",type:"button"},t("st.company"));co.onclick=()=>{close();setTimeout(()=>location.hash="#market?"+encodeURIComponent(s),220)};r.append(sim,co);
      /* Solo Premium puede enviarlo; va sin montos, solo porcentajes (adjunto "ins", ver dev.js) */
      if(premium&&window.PyMsg&&window.PyDev){const sf=el("button",{class:"btn",type:"button"},"➤ "+t("m.sendFriend"));sf.onclick=()=>PyDev.sendInsight(i,a);r.append(sf)}sh.append(r)}
    sh.append(el("p",{class:"sm-disc"},t("st.disc")))})}

/* Bloque del plan (se vuelve a dibujar en su sitio) */
function anPlanBlock(redo){const c=el("section",{class:"card pad an-block",id:"anPlanBlk"});c.append(el("h3",{},t("an.planT")));const r=el("div",{class:"seg wrap"});const plan=anPlan();
  PLANES.forEach(k=>{const b=el("button",{type:"button","aria-pressed":String(plan===k)},t("an.plan."+k));if(plan===k)b.classList.add("on");b.onclick=()=>{store.set("plan",k);redo()};r.append(b)});c.append(r);
  if(plan==="more"){const pa=planAmt();if(pa?.a){const r2=el("p",{class:"small"});r2.append(t("an.planIs",{a:money(pa.a),f:t("an.f."+pa.f).toLowerCase()})+" ");const ch=el("button",{class:"btn sm",type:"button"},t("an.change"));ch.onclick=()=>{store.set("planC",{f:pa.f,a:null});redo()};r2.append(ch);c.append(r2)}else c.append(planForm(redo))}
  if(plan)anIdeas().forEach(id=>{const box=el("div",{class:"an-idea"});box.append(el("p",{},t(id.k,id.v||{})));const b=el("button",{class:"btn sm",type:"button"},t(id.btn)+" ›");b.onclick=()=>{id.pre?.();location.hash=id.go};box.append(b);c.append(box)});
  else c.append(el("p",{class:"note"},t("an.planHint")));return c}

/* Página "Tu análisis": islas de lo más importante, noticias por empresa, fechas, plan y empresa por empresa. */
function anPage(){const box=$("anLive");if(!box)return;box.innerHTML="";const redo=()=>{const y=scrollY;anPage();scrollTo(0,y)};
  if(!mySyms().length){const c=el("section",{class:"card pad"});c.append(el("p",{},t("an.empty")));const b=el("a",{class:"btn pri",href:"#search"},t("home.addMore"));c.append(b);box.append(c);return}
  /* Sin Premium: un solo adelanto con todo lo que trae la página (y sin el resumen semanal del mercado) */
  {const wk=$("anWk");if(wk)wk.hidden=!premium}
  if(!premium){box.append(anAdelanto(anInsights().slice(0,6),{page:1}));return}
  // 0) Tu semana (semanal.js)
  {const ws=window.PySemana?.entry();if(ws)box.append(ws)}
  {const ie=window.PyInforme?.entry();if(ie)box.append(ie)}
  // 1) Lo más importante: islas
  {let ins=anInsights().slice(0,6);const cols=Math.max(1,Math.floor(((box.clientWidth||360)+10)/250));if(cols>1)for(let n=ins.length;n>=3;n--){if((n+1)%cols===0){ins=ins.slice(0,n);break}}const sec=el("section",{class:"an-sec"});sec.append(el("h2",{class:"an-h2"},t("an.top")));
    if(!ins.length)sec.append(el("p",{class:"card pad"},t("an.calm")));
    const g=el("div",{class:"an-islas"});ins.forEach((i,n)=>{const b=el("button",{type:"button",class:"an-isla "+(i.cls||"")+(n===0?" first":"")});
      const top=el("span",{class:"ai-top"});top.append(el("span",{class:"an-ic "+(i.cls||"")},i.ic));if(i.s)top.append(el("span",{class:"ai-sym"},nm(i.s)));
      b.append(top,el("span",{class:"ai-t"},t(i.k,i.v)),el("span",{class:"ai-go"},t(i.s?"in.tap":"an.b.see")+" ›"));b.onclick=()=>insightSheet(i);g.append(b)});
    sec.append(g);box.append(sec)}
  // 2) Noticias de tus empresas
  {const own=ownSyms(),mine=[...new Set([...own,...mySyms()])],items=mine.map(s=>coNewsIsla(s,3)).filter(Boolean);
    if(items.length){const sec=el("section",{class:"an-sec"}),hd=el("div",{class:"st-hd"});hd.append(el("h2",{class:"an-h2"},t("st.byCo")),el("a",{class:"more-link",href:"#news"},t("st.all")+" ›"));
      const g=el("div",{class:"cn-grid"});items.forEach(x=>g.append(x));sec.append(hd,g);box.append(sec)}}
  // 3) Fechas y plan, lado a lado
  {const row=el("div",{class:"an-2col"}),today=new Date(new Date().toDateString()),evs=(EV||[]).filter(e=>new Date(e.f+"T12:00")>=today).slice(0,5);
    const c=el("section",{class:"card pad an-block"});c.append(el("h3",{},t("an.dates")));
    if(!evs.length)c.append(el("p",{class:"note"},"—"));
    evs.forEach(e=>{const n=Math.floor((new Date(e.f+"T12:00")-today)/864e5),b=el("a",{class:"an-ev",href:"#dates"});b.append(el("span",{class:"an-ic"},"◷"),el("span",{},e.t[LANG]),el("small",{class:"note"},inDays(n)));c.append(b)});
    row.append(c,anPlanBlock(redo));box.append(row)}
  // 4) Empresa por empresa
  {const sec=el("section",{class:"an-sec"});sec.append(el("h2",{class:"an-h2"},t("an.each")));const g=el("div",{class:"an-cos"});
    mySyms().map(anSym).filter(Boolean).sort((a,b)=>(b.own-a.own)||Math.abs(b.day)-Math.abs(a.day)).forEach(a=>{
      /* Toda la tarjeta se toca (botón que la cubre), pero la jerga de abajo abre el glosario: dentro de un <button> no se podía */
      const row=el("div",{class:"an-co card"}),hit=el("button",{type:"button",class:"an-co-hit","aria-label":nm(a.s)});row.append(hit);const top=el("span",{class:"an-co-top"});
      top.append(el("span",{class:"st-tile "+(a.day>=0?"up":"dn")},lab(a.s).slice(0,5)),el("b",{},nm(a.s)),el("span",{class:"chg "+(a.day>=0?"up":"dn")},pctf(a.day)));row.append(top);
      const chips=el("span",{class:"an-chips"});const chip=(txt,cls)=>chips.append(el("span",{class:"an-chip "+(cls||"")},txt));
      if(a.w!=null)chip(t("an.f.w",{x:pctf(a.w)}),a.w>=0?"up":"dn");if(a.m!=null)chip(t("an.f.m",{x:pctf(a.m)}),a.m>=0?"up":"dn");if(a.y!=null)chip(t("an.f.y",{x:pctf(a.y)}),a.y>=0?"up":"dn");if(a.vol)chip(t(a.vol>60?"an.f.vHi":a.vol>30?"an.f.vMid":"an.f.vLo"));row.append(chips);
      const facts=[];if(a.rng!=null)facts.push(t("an.f.rng",{x:fix(a.rng*100,0)}));if(a.trend!=null)facts.push(t(a.trend>3?"an.f.tUp":a.trend<-3?"an.f.tDn":"an.f.tFlat"));if(a.news)facts.push(t("an.f.news",{n:a.news,p:a.pos,q:a.neg}));if(a.dy>=.5)facts.push(t("an.f.div",{x:fix(a.dy,1)}));
      if(facts.length)row.append(el("span",{class:"note an-co-f"},facts.join(" · ")));
      hit.onclick=()=>insightSheet({s:a.s,k:"in.co",v:{s:nm(a.s)},mv:a.day/100});g.append(row)});
    sec.append(g);box.append(sec)}}

Object.assign(TXT,{
"in.d":["Hoy {x}","Today {x}","Hoje {x}","Aujourd'hui {x}","Heute {x}"],
"in.why":["¿Por qué pudo pasar?","Why might it have happened?","Por que pode ter acontecido?","Pourquoi ?","Warum könnte das passiert sein?"],
"in.pD":["hoy","today","hoje","aujourd'hui","heute"],"in.pW":["esta semana","this week","esta semana","cette semaine","diese Woche"],
"in.mkt":["Todo el mercado se movió parecido {p} (S&P 500: {m}). No es solo {s}: es el ánimo general.","The whole market moved similarly {p} (S&P 500: {m}). It's not just {s}: it's the general mood.","Todo o mercado se moveu parecido {p} (S&P 500: {m}). Não é só {s}: é o clima geral.","Tout le marché a bougé pareil {p} (S&P 500 : {m}). Ce n'est pas que {s}.","Der ganze Markt bewegte sich {p} ähnlich (S&P 500: {m}). Nicht nur {s}: die allgemeine Stimmung."],
"in.own":["El mercado en general hizo {m} {p}. El movimiento es sobre todo de {s}: algo propio de la empresa.","The overall market did {m} {p}. The move is mostly {s}'s own.","O mercado em geral fez {m} {p}. O movimento é sobretudo de {s}.","Le marché a fait {m} {p}. Le mouvement est surtout propre à {s}.","Der Gesamtmarkt: {m} {p}. Die Bewegung kommt vor allem von {s} selbst."],
"in.nPos":["De {s} hay {n} noticias de estos días. Buenas: {p}; malas: {q}. Pesan más las buenas.","{n} recent news items on {s}. Good: {p}; bad: {q}. The good ones weigh more.","Há {n} notícias de {s}. Boas: {p}; ruins: {q}. Pesam mais as boas.","{n} actualités sur {s} : bonnes {p}, mauvaises {q}. Les bonnes dominent.","{n} aktuelle News zu {s}. Gut: {p}; schlecht: {q}. Die guten überwiegen."],
"in.nNeg":["De {s} hay {n} noticias de estos días. Buenas: {p}; malas: {q}. Pesan más las malas.","{n} recent news items on {s}. Good: {p}; bad: {q}. The bad ones weigh more.","Há {n} notícias de {s}. Boas: {p}; ruins: {q}. Pesam mais as ruins.","{n} actualités sur {s} : bonnes {p}, mauvaises {q}. Les mauvaises dominent.","{n} aktuelle News zu {s}. Gut: {p}; schlecht: {q}. Die schlechten überwiegen."],
"in.nMix":["De {s} hay {n} noticias de estos días, sin un tono claro. Tócalas para ver de qué tratan.","{n} recent news items on {s}, with no clear tone. Tap them to see what they're about.","Há {n} notícias de {s}, sem tom claro. Toque para ver.","{n} actualités sur {s}, sans ton net. Touchez pour lire.","{n} aktuelle News zu {s}, ohne klare Richtung. Antippen zum Lesen."],
"in.noNews":["No hay noticias recientes de {s}: puede ser el ánimo del mercado o algo que aún no sale en noticias.","No recent news on {s}: it may be the market mood or something not yet reported.","Sem notícias recentes de {s}: pode ser o clima do mercado.","Pas d'actualité récente sur {s} : peut-être l'humeur du marché.","Keine aktuellen News zu {s}: vielleicht die Marktstimmung."],
"in.sim":["Simular esto","Simulate this","Simular isto","Simuler ceci","Simulieren"],
"in.tap":["¿Por qué?","Why?","Por quê?","Pourquoi ?","Warum?"],
"in.co":["Así va {s}","How {s} is doing","Como vai {s}","Où en est {s}","So läuft {s}"],
"an.wkT":["El mercado, en resumen semanal","The market, weekly recap","O mercado, resumo semanal","Le marché, bilan de la semaine","Der Markt im Wochenrückblick"],
"an.empty":["Anota lo que tienes o sigue empresas y aquí verás tu análisis.","Log what you own or follow companies to see your analysis here.","Anote o que tem ou siga empresas para ver sua análise aqui.","Notez vos avoirs ou suivez des entreprises pour voir votre analyse.","Erfasse Bestände oder folge Unternehmen, um hier deine Analyse zu sehen."],
"an.title":["Tu análisis","Your analysis","Sua análise","Votre analyse","Deine Analyse"],
"an.auto":["automático · hoy","automatic · today","automática · hoje","automatique · aujourd'hui","automatisch · heute"],
"an.calm":["Día tranquilo para lo tuyo: nada fuera de lo normal en tus empresas.","A quiet day for you: nothing unusual in your companies.","Dia tranquilo: nada fora do normal nas suas empresas.","Journée calme : rien d'inhabituel pour vos entreprises.","Ruhiger Tag: nichts Ungewöhnliches bei deinen Unternehmen."],
"an.open":["Ver análisis completo","See full analysis","Ver análise completa","Voir l'analyse complète","Ganze Analyse"],
"an.notAdvice":["Datos, no consejos.","Data, not advice.","Dados, não conselhos.","Des données, pas des conseils.","Daten, keine Beratung."],
"an.disc":["Automático, con precios, noticias y fechas. Datos, no consejos.", "Automatic, from prices, news and dates. Data, not advice.", "Automática, com preços, notícias e datas. Dados, não conselhos.", "Automatique : cours, actualités, dates. Des données, pas des conseils.", "Automatisch aus Kursen, News und Terminen. Daten, keine Beratung."],
"an.disc2":["Las ideas son cosas para probar en el simulador o revisar, no recomendaciones. Invertir tiene riesgos.","Ideas are things to try in the simulator or check, not recommendations. Investing involves risk.","As ideias são coisas para testar no simulador ou revisar, não recomendações. Investir tem riscos.","Les idées sont à tester dans le simulateur ou à vérifier, pas des recommandations. Investir comporte des risques.","Die Ideen sind zum Ausprobieren im Simulator oder Nachsehen gedacht, keine Empfehlungen. Geldanlage ist riskant."],
"an.top":["Lo más importante","What matters most","O mais importante","L'essentiel","Das Wichtigste"],
"an.planT":["Tu plan","Your plan","Seu plano","Votre plan","Dein Plan"],
"an.planQ":["¿Vas a seguir metiendo dinero?","Will you keep adding money?","Vai continuar colocando dinheiro?","Allez-vous continuer à investir ?","Willst du weiter Geld einzahlen?"],
"an.planHint":["Elige tu plan y verás escenarios para probar en el simulador.", "Pick your plan to see scenarios to try in the simulator.", "Escolha seu plano para ver cenários no simulador.", "Choisissez votre plan pour voir des scénarios dans le simulateur.", "Wähle deinen Plan und sieh Szenarien für den Simulator."],
"an.plan.more":["Sí, cada tanto","Yes, from time to time","Sim, de vez em quando","Oui, de temps en temps","Ja, ab und zu"],
"an.plan.hold":["No, solo seguir lo que tengo","No, just follow what I have","Não, só acompanhar","Non, juste suivre","Nein, nur verfolgen"],
"an.plan.unsure":["Aún no sé","Not sure yet","Ainda não sei","Je ne sais pas encore","Weiß ich noch nicht"],
"an.try":["Escenarios para el simulador", "Scenarios for the simulator", "Cenários para o simulador", "Scénarios pour le simulateur", "Szenarien für den Simulator"],
"an.each":["Empresa por empresa","Company by company","Empresa por empresa","Entreprise par entreprise","Unternehmen für Unternehmen"],
"an.week":["El mercado esta semana","The market this week","O mercado nesta semana","Le marché cette semaine","Der Markt diese Woche"],
"an.readWeek":["Leer el análisis de la semana","Read this week's analysis","Ler a análise da semana","Lire l'analyse de la semaine","Wochenanalyse lesen"],
"an.tech":["El {x} % de tu dinero está en tecnología: si al sector le va mal, te afecta casi todo junto.", "{x}% of your money is in tech: if the sector has a bad time, almost everything drops together.", "{x} % do seu dinheiro está em tecnologia: se o setor for mal, quase tudo cai junto.", "{x} % de votre argent est dans la tech : si le secteur va mal, presque tout baisse ensemble.", "{x} % deines Geldes stecken in Technologie: Läuft es für die Branche schlecht, fällt fast alles zusammen."],
"an.conc":["{s} es el {x} % de tu dinero: lo que le pase a esa empresa mueve casi todo.", "{s} is {x}% of your money: whatever happens to it moves almost everything.", "{s} é {x} % do seu dinheiro: o que acontecer com ela move quase tudo.", "{s} représente {x} % de votre argent : ce qui lui arrive fait bouger presque tout.", "{s} macht {x} % deines Geldes aus: Was dort passiert, bewegt fast alles."],
"an.crypto":["El {x} % de lo tuyo está en cripto, que suele moverse mucho más que las acciones.", "{x}% of your money is in crypto, which usually moves much more than stocks.", "{x} % do seu dinheiro está em cripto, que costuma oscilar muito mais.", "{x} % de votre argent est en crypto, bien plus volatile que les actions.", "{x} % deines Geldes liegt in Krypto, das meist viel stärker schwankt."],
"an.cash":["El {x} % de lo tuyo está en efectivo, sin invertir.", "{x}% of your money is cash, not invested.", "{x} % do seu dinheiro está em caixa, sem investir.", "{x} % de votre argent est en liquidités, non investi.", "{x} % deines Geldes ist nicht investiert."],
"an.bigUp":["{s} sube {x} % hoy, un movimiento grande.", "{s} is up {x}% today, a big move.", "{s} sobe {x} % hoje, um movimento grande.", "{s} monte de {x} % aujourd'hui, un gros mouvement.", "{s} steigt heute um {x} %, eine große Bewegung."],
"an.bigDn":["{s} baja {x} % hoy, un movimiento grande.", "{s} is down {x}% today, a big move.", "{s} cai {x} % hoje, um movimento grande.", "{s} baisse de {x} % aujourd'hui, un gros mouvement.", "{s} fällt heute um {x} %, eine große Bewegung."],
"an.wUp":["{s} lleva +{x} % en una semana.", "{s} is up {x}% in a week.", "{s} subiu {x} % em uma semana.", "{s} a pris {x} % en une semaine.", "{s} liegt in einer Woche {x} % im Plus."],
"an.wDn":["{s} lleva −{x} % en una semana.", "{s} is down {x}% in a week.", "{s} caiu {x} % em uma semana.", "{s} a perdu {x} % en une semaine.", "{s} liegt in einer Woche {x} % im Minus."],
"an.high":["{s} está cerca de su precio más alto del último año.","{s} is near its highest price of the past year.","{s} está perto do maior preço do último ano.","{s} est proche de son plus haut sur un an.","{s} ist nahe dem höchsten Kurs des letzten Jahres."],
"an.low":["{s} está cerca de su precio más bajo del último año.","{s} is near its lowest price of the past year.","{s} está perto do menor preço do último ano.","{s} est proche de son plus bas sur un an.","{s} ist nahe dem tiefsten Kurs des letzten Jahres."],
"an.ev":["{s}: {e} {d}. Ese día suele moverse más.","{s}: {e} {d}. It usually moves more that day.","{s}: {e} {d}. Nesse dia costuma oscilar mais.","{s} : {e} {d}. Elle bouge souvent plus ce jour-là.","{s}: {e} {d}. An dem Tag schwankt sie meist stärker."],
"an.nPos":["Las {n} noticias recientes de {s} suenan más bien buenas.","The {n} recent news items on {s} sound mostly good.","As {n} notícias recentes de {s} soam mais boas.","Les {n} actualités récentes sur {s} semblent plutôt bonnes.","Die {n} aktuellen News zu {s} klingen eher gut."],
"an.nNeg":["Las {n} noticias recientes de {s} suenan más bien malas.","The {n} recent news items on {s} sound mostly bad.","As {n} notícias recentes de {s} soam mais ruins.","Les {n} actualités récentes sur {s} semblent plutôt mauvaises.","Die {n} aktuellen News zu {s} klingen eher schlecht."],
"an.i.dca":["Simula meter lo mismo cada mes en {s}: así ves cómo cambia el resultado si no adivinas el mejor momento.","Simulate adding the same amount to {s} every month to see how results change without timing the market.","Simule colocar o mesmo valor todo mês em {s} para ver o resultado sem tentar acertar o momento.","Simulez le même montant chaque mois sur {s} pour voir le résultat sans chercher le bon moment.","Simuliere monatlich denselben Betrag in {s}, um zu sehen, wie es ohne Market-Timing aussieht."],
"an.i.evMore":["Antes de tu próximo aporte, ten presente: {s} tiene una fecha importante el {d}.","Before your next deposit, keep in mind: {s} has a key date on {d}.","Antes do próximo aporte, lembre: {s} tem uma data importante em {d}.","Avant votre prochain versement : {s} a une date clé le {d}.","Vor deiner nächsten Einzahlung: {s} hat am {d} einen wichtigen Termin."],
"an.i.compare":["Todo tu dinero está en {s}. Compara en Buscar cómo se movieron otras empresas o fondos.","All your money is in {s}. Compare in Search how other companies or funds moved.","Todo seu dinheiro está em {s}. Compare em Buscar como outras empresas ou fundos se moveram.","Tout votre argent est sur {s}. Comparez dans Rechercher d'autres entreprises ou fonds.","Dein ganzes Geld steckt in {s}. Vergleiche unter Suchen andere Unternehmen oder Fonds."],
"an.i.long":["Mira cuánto podría crecer un aporte mensual en 10 o 20 años con la historia real.","See how a monthly deposit could grow over 10 or 20 years with real history.","Veja quanto um aporte mensal poderia crescer em 10 ou 20 anos com a história real.","Voyez combien un versement mensuel pourrait croître sur 10 ou 20 ans avec l'historique réel.","Sieh, wie eine monatliche Einzahlung in 10 oder 20 Jahren mit echter Historie wachsen könnte."],
"an.i.drop":["Prueba qué le pasaría a tu dinero si {s} cayera un 20 %: es la que más se mueve de las tuyas.","Try what would happen to your money if {s} fell 20%: it's your most volatile one.","Teste o que aconteceria se {s} caísse 20%: é a que mais oscila das suas.","Testez l'effet d'une baisse de 20 % de {s} : c'est la plus volatile des vôtres.","Teste, was passiert, wenn {s} um 20 % fällt: sie schwankt bei dir am stärksten."],
"an.i.weights":["Revisa cuánto pesa cada inversión en tu cartera.","Check how much each investment weighs in your portfolio.","Veja quanto cada investimento pesa na carteira.","Vérifiez le poids de chaque placement dans votre portefeuille.","Prüfe, wie viel jede Anlage in deinem Depot ausmacht."],
"an.i.evHold":["Pon en tu calendario: {s} tiene una fecha importante el {d}.","Add to your calendar: {s} has a key date on {d}.","Coloque no calendário: {s} tem uma data importante em {d}.","À noter : {s} a une date clé le {d}.","Merk dir: {s} hat am {d} einen wichtigen Termin."],
"an.i.div":["{s} reparte dividendos (cerca de {x} % al año): mira cuándo.", "{s} pays dividends (about {x}% a year): see when.", "{s} paga dividendos (cerca de {x} % ao ano): veja quando.", "{s} verse des dividendes (environ {x} % par an) : voyez quand.", "{s} zahlt Dividenden (etwa {x} % pro Jahr): sieh nach, wann."],
"an.i.unsure":["Prueba en el simulador las dos opciones, seguir aportando o no, y compara.","Try both options in the simulator, keep adding or not, and compare.","Teste no simulador as duas opções, continuar aportando ou não, e compare.","Testez les deux options dans le simulateur (continuer ou non) et comparez.","Probiere beide Varianten im Simulator aus (weiter einzahlen oder nicht) und vergleiche."],
"an.b.sim":["Simular","Simulate","Simular","Simuler","Simulieren"],
"an.b.dates":["Ver fechas","See dates","Ver datas","Voir les dates","Termine ansehen"],
"an.b.search":["Comparar","Compare","Comparar","Comparer","Vergleichen"],
"an.b.long":["Ahorro a largo plazo","Long-term savings","Poupança de longo prazo","Épargne long terme","Langfristig sparen"],
"an.b.port":["Ver cartera","See portfolio","Ver carteira","Voir le portefeuille","Depot ansehen"],
"an.b.see":["Ver","See","Ver","Voir","Ansehen"],
"an.f.w":["semana {x}","week {x}","semana {x}","semaine {x}","Woche {x}"],
"an.f.m":["mes {x}","month {x}","mês {x}","mois {x}","Monat {x}"],
"an.f.y":["año {x}","year {x}","ano {x}","an {x}","Jahr {x}"],
"an.f.rng":["en el {x} % de su rango del año", "at {x}% of its 1-year range", "em {x} % da faixa do ano", "à {x} % de sa fourchette annuelle", "bei {x} % der Jahresspanne"],
"an.f.vHi":["se mueve muchísimo","moves a lot","oscila muito","très volatile","sehr schwankungsreich"],
"an.f.vMid":["se mueve bastante","moves quite a bit","oscila bastante","assez volatile","recht schwankend"],
"an.f.vLo":["se mueve poco","moves little","oscila pouco","peu volatile","wenig schwankend"],
"an.f.tUp":["por encima de su promedio de 50 días","above its 50-day average","acima da média de 50 dias","au-dessus de sa moyenne 50 jours","über dem 50-Tage-Schnitt"],
"an.f.tDn":["por debajo de su promedio de 50 días","below its 50-day average","abaixo da média de 50 dias","sous sa moyenne 50 jours","unter dem 50-Tage-Schnitt"],
"an.f.tFlat":["cerca de su promedio de 50 días","near its 50-day average","perto da média de 50 dias","proche de sa moyenne 50 jours","nahe am 50-Tage-Schnitt"],
"an.f.news":["noticias en 3 días: {n} (buenas: {p}, malas: {q})","news in 3 days: {n} (good: {p}, bad: {q})","notícias em 3 dias: {n} (boas: {p}, ruins: {q})","actualités en 3 jours : {n} (bonnes : {p}, mauvaises : {q})","News in 3 Tagen: {n} (gut: {p}, schlecht: {q})"],
"an.f.ev":["{e} {d}","{e} {d}","{e} {d}","{e} {d}","{e} {d}"],
"an.f.div":["dividendo ~{x} % al año", "dividend ~{x}% a year", "dividendo ~{x} % ao ano", "dividende ~{x} %/an", "Dividende ~{x} % p. a."]
});

Object.assign(TXT,{
"more.glosS":["Las palabras que viste, explicadas","Words you have seen, explained","As palavras que você viu, explicadas","Les mots rencontrés, expliqués","Gesehene Begriffe, erklärt"],
"dt.other":["Otras apps de calendario","Other calendar apps","Outros apps de calendário","Autres agendas","Andere Kalender-Apps"],
"an.goAuto":["Ver tu análisis de hoy","See today's analysis","Ver sua análise de hoje","Voir l'analyse du jour","Heutige Analyse ansehen"],
"an.teT":["Tu análisis: {n} puntos sobre tu cartera","Your analysis: {n} points on your portfolio","Sua análise: {n} pontos sobre sua carteira","Votre analyse : {n} points sur votre portefeuille","Deine Analyse: {n} Punkte zu deinem Depot"],
"an.teT0":["Tu análisis de cartera","Your portfolio analysis","Sua análise de carteira","L’analyse de votre portefeuille","Deine Depot-Analyse"],
"an.tm.conc":["Cuánto pesa una sola inversión","How much one holding weighs","Quanto pesa um só investimento","Le poids d’un seul placement","Wie viel eine einzelne Position wiegt"],
"an.tm.tech":["Tu peso en tecnología","Your weight in tech","Seu peso em tecnologia","Votre poids en tech","Dein Tech-Anteil"],
"an.tm.crypto":["Tu peso en cripto","Your weight in crypto","Seu peso em cripto","Votre poids en crypto","Dein Krypto-Anteil"],
"an.tm.cash":["Tu efectivo sin invertir","Your uninvested cash","Seu dinheiro parado","Vos liquidités non investies","Dein nicht investiertes Geld"],
"an.tm.move":["Un movimiento fuerte","A big move","Um movimento forte","Un mouvement marqué","Eine starke Bewegung"],
"an.tm.range":["Precio en un extremo del año","Price at a yearly extreme","Preço num extremo do ano","Cours à un extrême annuel","Kurs am Jahresextrem"],
"an.tm.ev":["Una fecha que se acerca","A date coming up","Uma data que se aproxima","Une date qui approche","Ein Termin rückt näher"],
"an.tm.news":["El tono de sus noticias","The tone of its news","O tom das notícias","Le ton de ses actualités","Der Ton der Nachrichten"],
"an.dates":["Fechas que vienen","Coming dates","Próximas datas","Dates à venir","Kommende Termine"],
"an.more":["Más datos","More data","Mais dados","Plus de données","Mehr Daten"],
"an.howOften":["¿Cada cuánto?","How often?","Com que frequência?","À quelle fréquence ?","Wie oft?"],
"an.howMuch":["¿Cuánto cada vez?","How much each time?","Quanto cada vez?","Combien à chaque fois ?","Wie viel jedes Mal?"],
"an.f.week":["Cada semana","Every week","Toda semana","Chaque semaine","Jede Woche"],
"an.f.2w":["Cada 15 días","Every 2 weeks","A cada 15 dias","Toutes les 2 semaines","Alle 2 Wochen"],
"an.f.month":["Cada mes","Every month","Todo mês","Chaque mois","Jeden Monat"],
"an.other":["Otro monto","Other amount","Outro valor","Autre montant","Anderer Betrag"],
"an.planNote":["Es solo para simular y darte ideas; no movemos dinero.","Only used to simulate and give ideas; we never move money.","Só para simular e dar ideias; não movemos dinheiro.","Uniquement pour simuler ; nous ne déplaçons jamais d'argent.","Nur zum Simulieren; wir bewegen kein Geld."],
"an.planIs":["Tu plan: {a} {f}.","Your plan: {a} {f}.","Seu plano: {a} {f}.","Votre plan : {a} {f}.","Dein Plan: {a} {f}."],
"an.change":["Cambiar","Change","Mudar","Modifier","Ändern"],
"an.i.dcaAmt":["Si metes {a} {f} en {s}, en un año habrás puesto {y}. Mira qué podría pasar si va mal, normal o bien.","If you add {a} {f} to {s}, in a year you'll have put in {y}. See what could happen if it goes badly, normally or well.","Se colocar {a} {f} em {s}, em um ano terá colocado {y}. Veja o que poderia acontecer.","Si vous versez {a} {f} sur {s}, en un an vous aurez mis {y}. Voyez ce qui pourrait arriver.","Wenn du {a} {f} in {s} steckst, hast du in einem Jahr {y} eingezahlt. Sieh, was passieren könnte."]
});
