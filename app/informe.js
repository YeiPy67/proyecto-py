"use strict";
/* Seed — "Tu informe" (Premium): un informe tipo ensayo sobre TU cartera, en la página #informe.
   Dos capas:
   (a) BASE, sin IA y siempre disponible: se calcula en el teléfono con reglas y datos que ya tiene la app
       (precios e historia de cada inversión, noticias y su análisis de data/ia.json, fechas de data/eventos.json, crisis
       reales de estres.js). Da párrafos con tus números: estado general, cómo te tocaron las noticias, concentración y
       riesgos (sector, país, moneda, correlación, mayor posición), escenarios, fechas importantes para ti y una sección
       por cada inversión.
   (b) TEXTO CON IA, opcional y por persona Premium: lo escribe la función de servidor supabase/functions/informe
       (ver docs/informe-ia.md) con entrada() —solo porcentajes, nunca montos—. Apagado mientras PY_CONFIG.informeIA no
       sea true. Con "IA de ejemplo" del modo desarrollador (o ?iaejemplo) se ve data/informe-ejemplo.json.
   También arma las secciones extra de "Tu semana" (día a día y cada inversión en la semana) y su entrada para la IA.
   Nada aquí es consejo: describe datos, escenarios, riesgos y qué vigilar. */
const PyInforme=(()=>{
  const E=(tag,at,...k)=>{const x=el(tag,at||{});k.forEach(y=>{if(y!=null&&y!=="")x.append(y)});return x};
  const DIA=864e5,r1=v=>v==null||!isFinite(v)?null:Math.round(v*10)/10;
  const pc=v=>fix(Math.abs(v),0)+" %",pc1=v=>fix(Math.abs(v),1)+" %";
  const ejemplo=()=>!!window.PyIA?.ejemplo?.();
  const lista=a=>{a=a.filter(Boolean);if(a.length<2)return a[0]||"";return a.slice(0,-1).join(", ")+" "+t("inf.and")+" "+a.at(-1)};

  /* ---------- Qué es cada cosa (grupo, país) ---------- */
  const TEC_FONDO={VOO:.34,SPY:.34,IVV:.34,VTI:.31,QQQ:.58,QQQM:.58,VT:.26,ACWI:.26,DIA:.2,IWM:.14,VEA:.1,VWO:.2,EEM:.2,SCHD:.08,ARKK:.5,VUG:.5,XLK:1,SMH:1,SOXX:1};
  const ORO=new Set(["GLD","IAU","GLDM","SGOL","PHYS"]);
  /* Peso aproximado (%) de las empresas más grandes dentro de cada fondo amplio (fin de 2026, redondeado). Sirve para
     ver el solapamiento: un fondo que ya contiene acciones que la persona también tiene sueltas. Es aproximado. */
  const SP5={NVDA:7.5,AAPL:6.5,MSFT:6,AMZN:3.9,GOOGL:2.2,GOOG:1.8,META:2.8,AVGO:2.6,TSLA:2.1,"BRK-B":1.6,JPM:1.5,LLY:1.4,V:1,NFLX:.8,XOM:.8,COST:.8,WMT:.8,ORCL:.8,AMD:.6,PLTR:.7};
  const NDQ={NVDA:9.5,AAPL:8.5,MSFT:8,AMZN:5.5,AVGO:5,META:3.6,GOOGL:3,GOOG:2.8,TSLA:3.2,NFLX:2,COST:2.2,AMD:1.6,PLTR:1.8,CSCO:1.3,ASML:1};
  const escala=(o,k)=>Object.fromEntries(Object.entries(o).map(([s,v])=>[s,Math.round(v*k*10)/10]));
  const FONDO_TOP={VOO:SP5,SPY:SP5,IVV:SP5,SPLG:SP5,VTI:escala(SP5,.86),ITOT:escala(SP5,.86),QQQ:NDQ,QQQM:NDQ,VT:escala(SP5,.55),ACWI:escala(SP5,.58),VUG:escala(NDQ,1.2),SCHG:escala(NDQ,1.2)};
  const PAIS_X={TSM:"asia",BABA:"asia",SONY:"asia",TM:"asia",PDD:"asia",JD:"asia",BIDU:"asia",ASML:"eu",SAP:"eu",NVO:"eu",SHOP:"na",VT:"mundo",ACWI:"mundo",VEA:"mundo",VWO:"mundo",EEM:"mundo",EFA:"mundo"};
  function grupo(s){if(ORO.has(s))return"oro";const c=INFO[s]?.[1]||"";if(c==="crypto"||/-USD$/.test(s))return"cripto";if(c==="ai"||c==="tech")return"tec";
    if(c==="funds")return TEC_FONDO[s]!=null?"amplio":"fondos";return c||"otros"}
  const pais=s=>ORO.has(s)||/-USD$/.test(s)?"ninguno":PAIS_X[s]||(INFO[s]?.[1]==="latam"?"latam":"us");
  const gNom=k=>TXT["inf.g."+k]?t("inf.g."+k):TXT["cat."+k]?t("cat."+k):k;
  const qEs=s=>TXT["inf.q."+s]?t("inf.q."+s):t("inf.q.g."+(TXT["inf.q.g."+grupo(s)]?grupo(s):"otros"),{s:nm(s),c:gNom(grupo(s))});

  /* ---------- Cálculo de la base ---------- */
  const precioEn=(s,d)=>{const sr=serie(s);return sr&&sr.length?valAt(sr,d):null};
  const haceDias=(hoy,n)=>new Date(T(hoy)-n*DIA).toISOString().slice(0,10);
  const media=a=>a.reduce((x,y)=>x+y,0)/(a.length||1);
  const cov=(a,b)=>{const ma=media(a),mb=media(b);let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-ma)*(b[i]-mb);return s/(a.length||1)};
  const corr=(a,b)=>{const v=Math.sqrt(cov(a,a)*cov(b,b));return v?cov(a,b)/v:0};
  const pctl=(a,q)=>{const s=[...a].sort((x,y)=>x-y);if(!s.length)return null;const i=(s.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};

  function calc(){const Pp=D.precios,hoy=todayISO(),tt=totals();
    const by={},cost={},sinCosto=new Set(),desde={};
    holdings.forEach(h=>{const p=Pp[h.s];if(!p)return;by[h.s]=(by[h.s]||0)+h.q*p.precio;
      const px=h.px||(h.d?precioEn(h.s,h.d):null);if(px)cost[h.s]=(cost[h.s]||0)+h.q*px;else sinCosto.add(h.s);
      if(h.d&&(!desde[h.s]||h.d<desde[h.s]))desde[h.s]=h.d});
    const inv=Object.values(by).reduce((a,b)=>a+b,0);if(!inv)return null;
    const cashU=tt.cashUSD||0,tot=inv+cashU,usdCash=(typeof cash!=="undefined"?cash:[]).filter(c=>(c.cur||CUR)==="USD").reduce((a,c)=>a+cashUSD(c),0);
    const pos=Object.keys(by).map(s=>{const c=sinCosto.has(s)?null:cost[s];
      return{s,v:by[s],w:by[s]/tot*100,wi:by[s]/inv,g:c?(by[s]/c-1)*100:null,gv:c?by[s]-c:null,a:anSym(s)||{},gr:grupo(s),pa:pais(s),desde:desde[s]||null}}).sort((x,y)=>y.v-x.v);
    const costoTot=pos.every(p=>p.gv!=null)?pos.reduce((a,p)=>a+p.v-p.gv,0):null;
    /* grupos, tecnología contando lo que hay dentro de los fondos, países y moneda */
    const grupos={};pos.forEach(p=>grupos[p.gr]=(grupos[p.gr]||0)+p.w);if(cashU)grupos.efectivo=cashU/tot*100;
    const tecDir=grupos.tec||0,tecFondos=pos.reduce((a,p)=>a+(p.gr==="amplio"?p.w*(TEC_FONDO[p.s]||0):0),0),tecTot=tecDir+tecFondos;
    const paises={};pos.forEach(p=>{if(p.pa==="mundo"){paises.us=(paises.us||0)+p.w*.62;paises.mundo=(paises.mundo||0)+p.w*.38}else paises[p.pa]=(paises[p.pa]||0)+p.w});
    const usd=(inv+usdCash)/tot*100;let fx30=null,fx365=null;
    if(CUR!=="USD"&&D.fx?.[CUR]?.serie){const f0=fxAt(haceDias(hoy,30)),f1=fxAt(haceDias(hoy,365)),fn=fxNow();if(f0)fx30=(fn/f0-1)*100;if(f1)fx365=(fn/f1-1)*100}
    /* historia diaria alineada con las fechas de VOO (último año): cartera con las cantidades de hoy */
    const ref=dailyOf("VOO").slice(-253).map(x=>x[0]),px={},fuera=[];
    pos.forEach(p=>{const sr=dailyOf(p.s);if(sr.length<40){fuera.push(p.s);return}const m=new Map(sr.map(x=>[x[0],x[1]]));let last=null;px[p.s]=ref.map(d=>{const v=m.get(d);if(v!=null)last=v;return last})});
    const ss=Object.keys(px);let i0=0;while(i0<ref.length&&ss.some(s=>px[s][i0]==null))i0++;
    let H=null;if(ss.length&&ref.length-i0>=40){const n=ref.length-i0,voo=dailyOf("VOO").slice(-253).map(x=>x[1]).slice(i0);
      const q=s=>by[s]/Pp[s].precio,val=[];for(let i=0;i<n;i++)val.push(ss.reduce((a,s)=>a+q(s)*px[s][i0+i],0));
      const ret=a=>a.slice(1).map((x,i)=>x/a[i]-1),R={};ss.forEach(s=>R[s]=ret(px[s].slice(i0)));const rp=ret(val),rv=ret(voo);
      const sd=a=>Math.sqrt(cov(a,a));const vp=cov(rp,rp)||1e-12;
      const sem=[];for(let i=0;i+5<val.length;i++)sem.push(val[i+5]/val[i]-1);
      const mx=Math.max(...val),k21=Math.max(0,val.length-22);
      /* aporte al riesgo: peso (dentro de lo que tiene historia) × covarianza con la cartera, repartido para que sume 100 % */
      const invH=ss.reduce((a,s)=>a+by[s],0)||1;
      const filas=ss.map(s=>({s,vol:sd(R[s])*Math.sqrt(252)*100,beta:cov(R[s],rv)/(cov(rv,rv)||1e-12),cp:corr(R[s],rp),
        rc:(by[s]/invH)*cov(R[s],rp)/vp}));
      {const tot=filas.reduce((a,f)=>a+f.rc,0);if(tot>0)filas.forEach(f=>f.rc/=tot)}
      const pares=[];for(let i=0;i<ss.length;i++)for(let j=i+1;j<ss.length;j++)pares.push({a:ss[i],b:ss[j],c:corr(R[ss[i]],R[ss[j]]),w:by[ss[i]]*by[ss[j]]});
      const wsum=pares.reduce((a,x)=>a+x.w,0);
      H={dias:n,desde:ref[i0],vol:sd(rp)*Math.sqrt(252)*100,volV:sd(rv)*Math.sqrt(252)*100,semMala:pctl(sem,.05)*100*inv/tot,semBuena:pctl(sem,.95)*100*inv/tot,
        bajoMax:(val.at(-1)/mx-1)*100,anio:(val.at(-1)/val[0]-1)*100,anioV:(voo.at(-1)/voo[0]-1)*100,mes:(val.at(-1)/val[k21]-1)*100,mesV:(voo.at(-1)/voo[k21]-1)*100,
        filas,pares:pares.sort((x,y)=>y.c-x.c),corrMedia:wsum?pares.reduce((a,x)=>a+x.c*x.w,0)/wsum:null}}
    const efectivas=1/pos.reduce((a,p)=>a+p.wi*p.wi,0);
    const beta=s=>H?.filas.find(f=>f.s===s)?.beta??({cripto:1.6,oro:.1,amplio:1,tec:1.3}[grupo(s)]??1);
    /* escenarios: golpes hipotéticos (en % de tu total) y crisis reales con lo que tienes hoy */
    const top=pos[0],esc=[];
    esc.push({k:"inf.sc.mkt",d:-pos.reduce((a,p)=>a+p.w*.15*Math.max(0,beta(p.s)),0)});
    if(tecTot>=5)esc.push({k:"inf.sc.tec",d:-tecTot*.2});
    esc.push({k:"inf.sc.top",v:{s:lab(top.s)},d:-top.w*.3});
    if(grupos.cripto)esc.push({k:"inf.sc.btc",d:-grupos.cripto*.5});
    if(CUR!=="USD")esc.push({k:"inf.sc.fx",v:{c:CUR},d:-usd*.1});
    if(grupos.oro)esc.push({k:"inf.sc.gold",d:-(grupos.oro||0)*.15});
    let crisis=[];try{if(typeof PyEstres!=="undefined"&&PyEstres.crisis)crisis=PyEstres.CR.map(x=>PyEstres.crisis(by,cashU,x)).filter(Boolean)}catch(e){}
    /* fechas que te tocan (próximos 75 días) */
    const hoyD=new Date(hoy+"T12:00"),sens=(grupos.tec||0)+(grupos.cripto||0)+(grupos.oro||0)+tecFondos;
    const evs=[];(Array.isArray(EV)?EV:[]).forEach(e=>{const n=Math.round((new Date(e.f+"T12:00")-hoyD)/DIA);if(n<0||n>75)return;const en=(e.t?.en||"")+" "+(e.d?.en||"");
      let k=null,v={},imp=!!e.imp,s=null;
      if(e.tipo==="co"&&e.sym&&by[e.sym]){s=e.sym;k="inf.ev.co";v={s:nm(s),w:pc(pos.find(p=>p.s===s).w)};imp=true}
      else if(e.tipo==="co"){const m=pos.find(p=>new RegExp("\\b"+nm(p.s).split(/[ (]/)[0].replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b","i").test(en));if(m){s=m.s;k="inf.ev.men";v={s:nm(m.s),w:pc(m.w)}}}
      else if(/\bFed\b|interest rate/i.test(en)){k="inf.ev.fed";v={w:pc(sens)};imp=true}
      else if(/inflation|CPI/i.test(en)){k="inf.ev.cpi";v={w:pc(sens)}}
      else if(/jobs report|employment/i.test(en)){k="inf.ev.jobs"}
      else if(/closed/i.test(en)&&n<=14){k="inf.ev.closed"}
      if(k)evs.push({e,n,k,v,imp,s})});
    const divs=pos.filter(p=>p.a.dy>=.3).map(p=>({s:p.s,x:p.a.dy}));
    const c={hoy,pos,inv,cashU,tot,costoTot,ganTot:costoTot?inv-costoTot:null,grupos,tecDir,tecTot,paises,usd,fx30,fx365,H,fuera,efectivas,esc,crisis,evs:evs.slice(0,8),divs};
    c.hall=hallazgos(c);return c}

  /* ---------- Hallazgos que la pantalla no muestra (cálculos en el teléfono, sin IA) ----------
     1) peso frente a aporte al riesgo; 2) fondo que ya contiene tus acciones sueltas (solapamiento);
     3) cuánto debe subir una posición en pérdida para volver a su precio de compra; 4) cada crisis real frente al S&P 500,
     marcando qué parte de la cartera no está modelada. Devuelve datos; el texto lo arma hallazgosTexto(). */
  function hallazgos(c){const pos=c.pos,w=s=>pos.find(p=>p.s===s)?.w||0,out={riesgo:[],solap:[],recup:[],crisis:[]};
    if(c.H&&c.H.filas.length>=2){c.H.filas.forEach(f=>{const p=w(f.s),r=f.rc*100;
        if(r-p>=4&&r>p*1.3)out.riesgo.push({s:f.s,peso:p,rc:r,k:"mas"});else if(p-r>=5&&r<p*.65)out.riesgo.push({s:f.s,peso:p,rc:r,k:"menos"})});
      out.riesgo.sort((a,b)=>Math.abs(b.rc-b.peso)-Math.abs(a.rc-a.peso))}
    pos.filter(p=>FONDO_TOP[p.s]).forEach(f=>{const tp=FONDO_TOP[f.s];pos.forEach(p=>{if(p.s===f.s||!tp[p.s])return;const dentro=f.w*tp[p.s]/100;
      const ya=out.solap.find(x=>x.s===p.s);if(ya){ya.dentro+=dentro;ya.fondos.push(f.s)}else out.solap.push({s:p.s,directa:p.w,dentro,fondos:[f.s]})})});
    out.solap.forEach(x=>x.total=x.directa+x.dentro);out.solap.sort((a,b)=>b.total-a.total);
    pos.filter(p=>p.g!=null&&p.g<=-10).sort((a,b)=>a.g-b.g).forEach(p=>out.recup.push({s:p.s,g:p.g,sube:(1/(1+p.g/100)-1)*100,peso:p.w}));
    c.crisis.forEach(r=>{if(r.voo==null)return;const sin=r.miss.reduce((a,s)=>a+w(s),0);
      out.crisis.push({key:r.key,y:r.yr||r.d0.slice(0,4),dd:r.dd*100,sp:r.voo*100,dif:(r.dd-r.voo)*100,miss:r.miss,sin,parcial:r.miss.length>0})});
    return out}
  function hallazgosTexto(c){const h=c.hall,a=[];if(!h)return a;
    if(h.riesgo.length){const mas=h.riesgo.filter(x=>x.k==="mas").slice(0,2),menos=h.riesgo.filter(x=>x.k==="menos").slice(0,1);let x="";
      if(mas.length)x=t("inf.h.rcMas",{l:lista(mas.map(m=>t("inf.h.rcI",{s:nm(m.s),w:pc1(m.peso),r:pc1(m.rc)})))});
      if(menos.length)x+=(x?" ":"")+t("inf.h.rcMenos",{s:nm(menos[0].s),w:pc1(menos[0].peso),r:pc1(menos[0].rc)});
      if(x)a.push({k:"rc",x:x+" "+t("inf.h.rcN")})}
    if(h.solap.length){const fs=[...new Set(h.solap.flatMap(x=>x.fondos))].map(lab);
      a.push({k:"solap",x:t("inf.h.solap",{f:lista(fs),l:lista(h.solap.slice(0,4).map(x=>nm(x.s))),x:lista(h.solap.slice(0,4).map(x=>t("inf.h.solapI",{s:nm(x.s),t:pc1(x.total),d:pc1(x.directa),i:pc1(x.dentro)})))})})}
    if(h.recup.length)a.push({k:"recup",x:t("inf.h.recup",{l:lista(h.recup.slice(0,3).map(x=>t("inf.h.recupI",{s:nm(x.s),g:pctf(x.g),x:pc1(x.sube)})))})});
    if(h.crisis.length){const items=h.crisis.map(r=>t("inf.h.crI",{c:t(r.key),x:pc1(r.dd),m:pc1(r.sp)})+(r.parcial?" "+t("inf.h.crP",{p:pc(100-r.sin),s:lista(r.miss.map(lab))}):""));
      const comp=h.crisis.filter(r=>!r.parcial),peor=comp.filter(r=>r.dif<=-3);let fin="";
      if(comp.length)fin=peor.length?t("inf.h.crMas",{n:peor.length,k:comp.length,c:lista(peor.map(r=>r.y)),d:fix(Math.abs(Math.min(...peor.map(r=>r.dif))),1)}):t("inf.h.crMenos",{k:comp.length});
      if(h.crisis.some(r=>r.parcial))fin+=(fin?" ":"")+t("inf.h.crPN");a.push({k:"cr",x:t("inf.h.cr"),items,fin})}
    return a}
  /* Un hallazgo como bloque con título corto, su texto y (en crisis) una lista */
  function hallazgoBloque(h){const d=E("div",{class:"inf-hz"});d.append(E("span",{class:"lbl"},t("inf.hk."+h.k)),E("p",{class:"inf-p"},h.x));
    if(h.items?.length){const ul=E("ul",{class:"inf-hzl"});h.items.forEach(x=>ul.append(E("li",{},x)));d.append(ul)}
    if(h.fin)d.append(E("p",{class:"inf-p"},h.fin));return d}

  /* ---------- Noticias analizadas de cada posición (data/ia.json) ---------- */
  function noticiasDe(s,dias){const A=window.PyIA?.datos?.()?.n||{},herm=window.PyIA?.hermanos?PyIA.hermanos(s):[s],out=[],vistas=new Set(),lim=Date.now()-(dias||10)*DIA;
    Object.entries(NEWS?.temas||{}).forEach(([k,v])=>v.forEach(n=>{const a=A[n.u];if(!a||!a.rel||vistas.has(n.u))return;
      const e=(a.e||[]).find(x=>herm.includes(x.s)&&!(x.c?.[0]==="0"&&(x.q||1)<2)),af=(a.d?.af||[]).find(x=>herm.includes(x.s)&&(x.i||1)>=2&&x.x!=="0");if(!e&&!af)return;if(nDate(n)<lim&&!a.ej)return;
      vistas.add(n.u);out.push({n:{...n,k},a,e,af})}));
    return out.sort((x,y)=>nDate(y.n)-nDate(x.n)).slice(0,4)}
  const fechaN=n=>{const d=nDate(n);return d&&isFinite(d)?new Date(d).toISOString().slice(0,10):null};
  const tonoDe=x=>x.e?x.e.c[0]:{u:"p",d:"n",m:"m","0":"0"}[x.af?.x]||"0";
  const porqueDe=x=>{const L=window.PyIA?.L||(o=>o?.[LANG]||o?.en||"");return x.e?L(x.e.c[1]):x.af?L(x.af.y):""};
  const ARW={p:["up","↑"],n:["dn","↓"],m:["mx","↔"],"0":["ne","•"]};

  /* ---------- Párrafos de la base (reglas) ---------- */
  function parrafos(c){const P={},pos=c.pos,top=pos[0],H=c.H,fx=fxNow(),M=v=>money(v*fx);
    // Estado general
    {const a=[];/* N9: "tus 5 inversiones suman" es solo lo invertido; el ahorro va aparte y al final el total (el de arriba) */
      let x=t("inf.p.est1",{n:pos.length,v:M(c.inv)});
      if(c.ganTot!=null)x+=" "+t(c.ganTot>=0?"inf.p.gan":"inf.p.pier",{x:pc1(c.ganTot/(c.costoTot||1)*100),v:M(Math.abs(c.ganTot))});
      if(c.cashU)x+=" "+t("inf.p.cash2",{c:M(c.cashU),x:pc(c.cashU/c.tot*100),v:M(c.tot)});a.push(x);
      if(H){let y=t("inf.p.vsMkt",{a:pctf(H.anio),b:pctf(H.anioV),c:pctf(H.mes),d:pctf(H.mesV)});
        y+=" "+(H.bajoMax<-3?t("inf.p.bajoMax",{x:pc1(H.bajoMax)}):t("inf.p.cercaMax"));a.push(y)}
      const bien=[],mal=[];
      const amp=pos.filter(p=>p.gr==="amplio").sort((x,y)=>y.w-x.w)[0];if(amp&&amp.w>=10)bien.push(t("inf.b.amplio",{s:lab(amp.s),x:pc(amp.w)}));
      if(c.grupos.oro&&H){const f=H.filas.find(f=>ORO.has(f.s));if(f&&f.cp<.35)bien.push(t("inf.b.oro",{x:fix(f.cp,2)}))}
      const gan=pos.filter(p=>p.g!=null&&p.g>0);if(gan.length&&gan.length>=pos.length/2)bien.push(t("inf.b.gan",{n:gan.length,m:pos.length}));
      if(c.efectivas>=4)bien.push(t("inf.b.rep",{n:fix(c.efectivas,1)}));
      if(top.w>=25)mal.push(t("inf.m.top",{s:nm(top.s),x:pc(top.w)}));
      if(c.tecTot>=45)mal.push(t("inf.m.tec",{x:pc(c.tecTot)}));
      if((c.grupos.cripto||0)>=12)mal.push(t("inf.m.cripto",{x:pc(c.grupos.cripto)}));
      if(H&&H.vol>H.volV*1.4)mal.push(t("inf.m.vol",{v:pc(H.vol),m:pc(H.volV)}));
      const hundida=pos.filter(p=>p.g!=null&&p.g<=-20).sort((x,y)=>x.g-y.g)[0];if(hundida)mal.push(t("inf.m.hund",{s:nm(hundida.s),x:pc(hundida.g)}));
      if(bien.length)a.push(t("inf.p.bien")+" "+bien.join(" "));if(mal.length)a.push(t("inf.p.mal")+" "+mal.join(" "));
      P.estado=a}
    // Noticias
    {const a=[];pos.forEach(p=>{const ns=noticiasDe(p.s);if(ns.length){const x=ns[0],tn=tonoDe(x);
        let s=t("inf.p.nIA",{s:nm(p.s),w:pc(p.w),n:ns.length,h:nT(x.n),e:t("inf.tono."+tn)});const pq=porqueDe(x);if(pq)s+=" "+pq;
        if(p.a.w!=null&&D.precios.VOO){const m=pctChg(serie("VOO"),5),mismo=m!=null&&Math.sign(p.a.w)===Math.sign(m)&&Math.abs(m)>=Math.abs(p.a.w)*.45;s+=" "+t(mismo?"inf.p.nMkt":"inf.p.nOwn",{x:pctf(p.a.w),m:pctf(m||0)})}a.push(s)}
      else if(p.a.news){a.push(t("inf.p.nTono",{s:nm(p.s),n:p.a.news,p:p.a.pos,q:p.a.neg}))}});
      if(!a.length)a.push(t("inf.p.nNada"));P.noticias=a.slice(0,5)}
    // Riesgos
    {const a=[],k=Math.min(3,pos.length),topK=pos.slice(0,k).reduce((x,p)=>x+p.w,0);
      a.push(t("inf.p.r1",{s:nm(top.s),x:pc(top.w),k,y:pc(topK),n:fix(c.efectivas,1)}));
      const gs=Object.entries(c.grupos).sort((x,y)=>y[1]-x[1]).map(([g,w])=>gNom(g).toLowerCase()+" "+pc(w));
      a.push(t("inf.p.r2",{l:lista(gs)})+(c.tecTot>c.tecDir+3?" "+t("inf.p.r2b",{x:pc(c.tecTot),d:pc(c.tecDir)}):""));
      const ps=Object.entries(c.paises).sort((x,y)=>y[1]-x[1]).map(([g,w])=>t("inf.pais."+g)+" "+pc(w));
      let r3=t("inf.p.r3",{l:lista(ps)})+" "+t("inf.p.usd",{x:pc(c.usd)});
      if(c.fx30!=null)r3+=" "+t(c.fx30>=0?"inf.p.fxUp":"inf.p.fxDn",{c:CUR,x:pc1(c.fx30)});a.push(r3);
      if(H){let r4=t("inf.p.corr",{c:fix(H.corrMedia??0,2)});const pr=H.pares[0],lo=[...H.filas].sort((x,y)=>x.cp-y.cp)[0];
        if(pr)r4+=" "+t("inf.p.corrHi",{a:lab(pr.a),b:lab(pr.b),x:fix(pr.c,2)});if(lo&&H.filas.length>2)r4+=" "+t("inf.p.corrLo",{s:lab(lo.s),x:fix(lo.cp,2)});a.push(r4);
        let r5=t("inf.p.vol",{v:pc(H.vol),m:pc(H.volV),s:pc(H.semMala),a:M(Math.abs(H.semMala)/100*c.tot)});
        const rc=[...H.filas].sort((x,y)=>y.rc-x.rc)[0],pw=pos.find(p=>p.s===rc.s);if(rc&&pw&&rc.rc*100>pw.w*1.2)r5+=" "+t("inf.p.rc",{s:nm(rc.s),w:pc(pw.w),r:pc(rc.rc*100)});a.push(r5)}
      if(c.fuera.length)a.push(t("inf.p.fuera",{s:lista(c.fuera.map(lab))}));P.riesgos=a}
    // Escenarios
    {const a=[];const crs=c.crisis.filter(r=>r.dd<-.02),cr=crs.length?(PyEstres.peor?PyEstres.peor(crs):crs.sort((x,y)=>x.dd-y.dd)[0]):null;/* la peor con toda la cartera, como en Crisis reales */
      if(cr)a.push(t("inf.p.cr",{c:t(cr.key),x:pc(cr.dd*100),m:cr.voo!=null?pc(cr.voo*100):"—"})+" "+(cr.months?t("inf.p.crBack",{n:cr.months}):t("inf.p.crNo"))+(cr.miss.length?" "+t("inf.p.crMiss",{s:lista(cr.miss.map(lab)),x:pc(cr.miss.reduce((a,s)=>a+(pos.find(p=>p.s===s)?.w||0),0))}):""));
      const peor=[...c.esc].sort((x,y)=>x.d-y.d)[0];if(peor)a.push(t("inf.p.esc",{e:t(peor.k,peor.v||{}),x:pc1(peor.d),v:M(Math.abs(peor.d)/100*c.tot)}));
      a.push(t("inf.p.escNota"));P.escenarios=a}
    // Cierre y qué vigilar
    {const v=[];c.evs.filter(e=>e.imp).slice(0,2).forEach(e=>v.push(t("inf.v.ev",{e:Lx(e.e.t),d:fD(e.e.f,{day:"numeric",month:"long"})})));
      v.push(t("inf.v.top",{s:nm(top.s)}));if(c.tecTot>=45)v.push(t("inf.v.tec"));if(c.grupos.cripto)v.push(t("inf.v.btc"));if(c.fx30!=null&&Math.abs(c.fx30)>=2)v.push(t("inf.v.fx",{c:CUR}));
      P.vigilar=v.slice(0,5);P.cierre=t(anPlan()==="more"?"inf.p.finMore":"inf.p.fin")}
    return P}
  const Lx=o=>o?(o[LANG]||o.en||o.es||""):"";

  /* Párrafos de una posición */
  function parrafosActivo(c,p){const a=p.a,out=[],fx=fxNow();
    out.push(qEs(p.s));
    let x=p.desde?t("inf.a.desde",{d:fD(p.desde,{day:"numeric",month:"short",year:"numeric"})})+" ":"";
    if(p.g!=null)x+=t(p.g>=0?"inf.a.gan":"inf.a.pier",{x:pc1(p.g),v:money(Math.abs(p.gv)*fx)})+" ";
    const per=[];if(a.m!=null)per.push(t("inf.a.mes",{x:pctf(a.m)}));if(a.y!=null)per.push(t("inf.a.anio",{x:pctf(a.y)}));if(per.length)x+=t("inf.a.per",{l:lista(per)})+" ";
    if(a.rng!=null)x+=t("inf.a.rng",{x:fix(a.rng*100,0)})+" ";if(a.vol)x+=t("inf.a.vol",{x:pc(a.vol)});out.push(x.trim());
    const ns=noticiasDe(p.s);if(ns.length)out.push(t("inf.a.news",{n:ns.length,h:nT(ns[0].n)})+" "+porqueDe(ns[0]));
    const ev=c.evs.find(e=>e.s===p.s);const vg=ns.map(x=>Lx(x.a.w)).find(Boolean);
    if(ev)out.push(t("inf.a.ev",{e:Lx(ev.e.t),d:fD(ev.e.f,{day:"numeric",month:"long"})})+(Lx(ev.e.d)?" "+Lx(ev.e.d):""));else if(vg)out.push(t("inf.a.vg")+" "+vg);
    return{out,ns}}

  /* ---------- Entrada para la IA (solo porcentajes, nunca montos ni nombres) ---------- */
  /* Redondea a 1 decimal manteniendo la suma (resto mayor): así los aportes al riesgo suman exactamente 100,0 */
  function redondeoSuma(vals,total){const k=vals.map(v=>Math.floor(v*10)),falta=Math.round(total*10)-k.reduce((a,b)=>a+b,0);
    vals.map((v,i)=>[v*10-k[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,Math.max(0,falta)).forEach(([,i])=>k[i]++);return k.map(x=>x/10)}
  function entrada(c){c=c||calc();if(!c)return null;const H=c.H;
    const rcR=H?redondeoSuma(H.filas.map(f=>f.rc*100),100):[],rcDe=s=>{const i=H?H.filas.findIndex(f=>f.s===s):-1;return i<0?null:rcR[i]};
    const fila=s=>H?.filas.find(f=>f.s===s),pesoDe=s=>c.pos.find(p=>p.s===s)?.w||0,unAnio=haceDias(c.hoy,365),h=c.hall||{};
    return{idioma:LANG,fecha:c.hoy,moneda_usuario:CUR,plan:anPlan()||null,
      cartera:{posiciones:c.pos.map(p=>({s:p.s,nombre:nm(p.s),grupo:p.gr,pais:p.pa,peso:r1(p.w),ganancia_pct:r1(p.g),dia:r1(p.a.day),semana:r1(p.a.w),mes:r1(p.a.m),anio:r1(p.a.y),
        vol_anual:r1(p.a.vol),rango_52s:p.a.rng!=null?Math.round(p.a.rng*100):null,dividendo_pct:r1(p.a.dy),beta:r1(fila(p.s)?.beta),aporte_riesgo_pct:rcDe(p.s),desde:p.desde})),
        efectivo_pct:r1(c.cashU/c.tot*100)},
      metricas:{mayor:{s:c.pos[0].s,peso:r1(c.pos[0].w)},grupos:Object.fromEntries(Object.entries(c.grupos).map(([k,v])=>[k,r1(v)])),tecnologia_directa:r1(c.tecDir),tecnologia_con_fondos:r1(c.tecTot),
        paises:Object.fromEntries(Object.entries(c.paises).map(([k,v])=>[k,r1(v)])),en_dolares_pct:r1(c.usd),dolar_vs_tu_moneda_30d:r1(c.fx30),dolar_vs_tu_moneda_1a:r1(c.fx365),
        apuestas_efectivas:r1(c.efectivas),ganancia_total_pct:c.costoTot?r1(c.ganTot/c.costoTot*100):null,
        ...(H?{vol_anual:r1(H.vol),vol_sp500:r1(H.volV),semana_mala_pct:r1(H.semMala),semana_buena_pct:r1(H.semBuena),bajo_maximo_anio_pct:r1(H.bajoMax),
          anio_pct:r1(H.anio),anio_sp500:r1(H.anioV),anio_es_con_la_cartera_de_hoy:true,
          compradas_dentro_del_anio:c.pos.filter(p=>p.desde&&p.desde>unAnio).map(p=>p.s),
          aporte_riesgo_suma_100:true,mes_pct:r1(H.mes),mes_sp500:r1(H.mesV),correlacion_media:r1(H.corrMedia*100)/100,
          pares_mas_correlacionados:H.pares.slice(0,3).map(x=>[x.a,x.b,Math.round(x.c*100)/100])}:{})},
      escenarios:[...c.esc.map(e=>({nombre:t(e.k,e.v||{}),efecto_pct:r1(e.d)})),...c.crisis.map(r=>{const sin=r.miss.reduce((a,s)=>a+pesoDe(s),0);return{nombre:t(r.key)+" — "+t("inf.sc.real"),caida_pct:r1(r.dd*100),sp500_pct:r.voo!=null?r1(r.voo*100):null,
        meses_para_volver:r.months,sin_datos:r.miss,cifra_parcial:r.miss.length>0,modelado_pct:r1(100-sin),peso_sin_datos_pct:r1(sin)}})],
      hallazgos:{
        riesgo_vs_peso:(h.riesgo||[]).map(x=>({s:x.s,peso:r1(x.peso),aporte_riesgo_pct:rcDe(x.s),lado:x.k==="mas"?"riesgo_mayor_que_peso":"riesgo_menor_que_peso"})),
        solapamiento:(h.solap||[]).slice(0,5).map(x=>({s:x.s,fondos:x.fondos,suelta_pct:r1(x.directa),dentro_de_fondos_pct:r1(x.dentro),total_pct:r1(x.total)})),
        para_volver_al_precio_de_compra:(h.recup||[]).map(x=>({s:x.s,ganancia_pct:r1(x.g),debe_subir_pct:r1(x.sube)})),
        crisis_vs_sp500:(h.crisis||[]).map(x=>({crisis:x.y,tu_caida_pct:r1(x.dd),sp500_pct:r1(x.sp),diferencia_pp:r1(x.dif),cifra_parcial:x.parcial,peso_sin_datos_pct:r1(x.sin)}))},
      noticias:c.pos.flatMap(p=>noticiasDe(p.s).slice(0,2).map(x=>({s:p.s,url:x.n.u,f:fechaN(x.n),medio:String(x.n.f||"").slice(0,40)}))).slice(0,10),
      fechas:c.evs.map(e=>({f:e.e.f,que:Lx(e.e.t),detalle:Lx(e.e.d),tipo:e.k.replace("inf.ev.",""),s:e.s})),
      dividendos:c.divs.map(d=>({s:d.s,pct_anual:r1(d.x)}))}}

  /* ---------- Texto con IA (ejemplo, guardado o pedido a la función de servidor) ---------- */
  let ejP=null;
  async function iaTexto(tipo){try{
      if(ejemplo()){ejP=ejP||fetch("data/informe-ejemplo.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).catch(()=>null);const d=await ejP;const x=d?.[tipo]?.[LANG]||d?.[tipo]?.en;return x?{...x,ej:1}:null}
      const g=store.get("inf."+tipo,null);if(g&&g.lang===LANG&&g.r)return g.r}catch(e){}return null}
  const iaActiva=()=>!!window.PY_CONFIG?.informeIA&&premium&&!!window.PyCuenta?.hay?.();
  async function pedir(tipo,datos){const {sb}=PyCuenta.cliente();const r=await sb.functions.invoke("informe",{body:{tipo,idioma:LANG,datos}});
    if(r.error)throw r.error;if(!r.data?.texto)throw new Error(r.data?.error||"sin texto");store.set("inf."+tipo,{lang:LANG,d:todayISO(),r:r.data.texto});return r.data.texto}
  function botonIA(tipo,datos,alListo){if(!iaActiva())return null;const g=store.get("inf."+tipo,null);if(g&&g.d===todayISO()&&g.lang===LANG)return null;
    const b=E("button",{class:"btn pri sm inf-iab",type:"button"},"✦ "+t("inf.iaPedir"));
    b.onclick=async()=>{b.disabled=true;b.textContent=t("inf.iaEspera");try{await pedir(tipo,datos);alListo()}catch(e){b.disabled=false;b.textContent="✦ "+t("inf.iaPedir");toast(t("inf.iaError"))}};return b}

  /* ---------- Página #informe ---------- */
  function sec(id,ic,tit){const s=E("section",{class:"card pad inf-sec",id:"inf-"+id});s.append(E("h2",{class:"inf-h2"},E("span",{class:"inf-ic","aria-hidden":"true"},ic),tit));return s}
  function textos(s,ia,base,iaEj){if(ia&&ia.length){const b=E("div",{class:"inf-ia"});b.append(E("span",{class:"inf-iak"},"✦ "+t(iaEj?"inf.iaEj":"inf.iaK")));ia.forEach(p=>b.append(E("p",{},p)));s.append(b);
      if(base?.length){const d=E("details",{class:"inf-base"});d.append(E("summary",{},t("inf.baseK")));base.forEach(p=>d.append(E("p",{},p)));s.append(d)}}
    else base.forEach(p=>s.append(E("p",{class:"inf-p"},p)))}
  function barra(items,cls){const b=E("div",{class:"inf-bars "+(cls||"")});const mx=Math.max(1,...items.map(x=>Math.abs(x.v)));
    items.forEach(x=>{const r=E("div",{class:"inf-br"}),tr=E("span",{class:"inf-tr"}),i=E("i",{class:x.c||""});i.style.width=Math.max(2,Math.abs(x.v)/mx*100)+"%";tr.append(i);
      r.append(E("span",{class:"inf-bl"},x.l),tr,E("b",{class:"num "+(x.c||"")},x.t));b.append(r)});return b}
  function kpi(l,v,cls,n){return E("div",{class:"inf-k"},E("span",{class:"lbl"},l),E("b",{class:"num "+(cls||"")},v),n?E("small",{class:"note"},n):null)}
  function noticiaFila(x){const tn=tonoDe(x),[c,ic]=ARW[tn]||ARW["0"],b=E("button",{type:"button",class:"inf-nw"});
    b.append(E("span",{class:"ia-arw "+c,"aria-hidden":"true"},ic),E("span",{class:"stack0"},E("b",{},nT(x.n)),E("small",{class:"note"},(x.n.f||"")+" · "+ago(x.n)+(tn&&tn!=="0"?" · "+t("inf.tono."+tn):""))));b.onclick=()=>newsSheet(x.n);return b}

  async function page(){const box=$("infBody");if(!box)return;box.innerHTML="";document.querySelectorAll("#v-informe [data-t]").forEach(e=>e.textContent=t(e.dataset.t));
    if(!holdings.length||!D?.precios?.VOO){box.append(E("section",{class:"card pad"},E("p",{},t("inf.empty")),E("a",{class:"btn pri",href:"#portfolio"},t("home.addMore"))));return}
    if(typeof HIST!=="undefined"&&!HIST&&typeof loadHist==="function"&&!page.h){page.h=1;loadHist()?.then(h=>{if(h&&VIEW==="informe"){if(typeof PyEstres!=="undefined")PyEstres.limpiar?.();page()}})}
    await window.PyIA?.cargar?.();if(VIEW!=="informe")return;
    /* crisis reales con cierres diarios de cada inversión (data/largo): se bajan antes de calcular */
    if(typeof PyEstres!=="undefined"&&PyEstres.cargar){const ss=[...new Set(holdings.map(h=>h.s)),"VOO"];if(!PyEstres.listo(ss)){await PyEstres.cargar(ss);if(VIEW!=="informe")return}}
    const c=calc();if(!c){box.append(E("p",{class:"card pad"},t("inf.empty")));return}
    const P=parrafos(c),ia=premium?await iaTexto("informe"):null,iaEj=!!ia?.ej,fx=fxNow(),M=v=>money(v*fx);
    if(VIEW!=="informe")return;box.innerHTML="";
    $("infSub").textContent=fD(new Date().toLocaleDateString("sv-SE"),{day:"numeric",month:"long",year:"numeric"});/* el día en que se calcula (en ?shot=1 todayISO() es la fecha de los datos) */
    /* Portada */
    {const h=E("section",{class:"card pad inf-hero"});h.append(E("h2",{class:"inf-tit"},ia?.titulo||t(c.ganTot!=null&&c.ganTot<0?"inf.titDn":"inf.titUp",{n:c.pos.length})));if(iaEj)h.append(E("span",{class:"tag soft"},t("inf.iaEjS")));
      const k=E("div",{class:"inf-kpis"});k.append(kpi(t("inf.k.tot"),M(c.tot)));
      if(c.ganTot!=null)k.append(kpi(t("inf.k.gan"),(c.ganTot>=0?"+":"−")+M(Math.abs(c.ganTot)),c.ganTot>=0?"up":"dn",pctf(c.ganTot/c.costoTot*100)));
      if(c.H)k.append(kpi(t("inf.k.anio"),pctf(c.H.anio),c.H.anio>=0?"up":"dn","S&P 500 "+pctf(c.H.anioV)));
      k.append(kpi(t("inf.k.top"),pc(c.pos[0].w),"",lab(c.pos[0].s)));h.append(k);
      const nav=E("nav",{class:"inf-idx","aria-label":t("inf.idx")});[["estado","inf.s.estado"],["claves","inf.s.claves"],["noticias","inf.s.noticias"],["riesgos","inf.s.riesgos"],["escenarios","inf.s.esc"],["fechas","inf.s.fechas"],["activos","inf.s.activos"]].forEach(([id,k2])=>{
        const a=E("button",{type:"button",class:"chip"},t(k2));a.onclick=()=>$("inf-"+id)?.scrollIntoView({behavior:"smooth",block:"start"});nav.append(a)});if(premium)h.append(nav);
      const bt=botonIA("informe",entrada(c),()=>page());if(bt)h.append(bt);box.append(h)}
    /* Sin Premium (v77): el informe completo es Premium. Un solo adelanto: sus secciones, los hallazgos por título y tus activos */
    if(!premium){const hz=hallazgosTexto(c),nN=c.pos.reduce((a,p)=>a+Math.min(2,noticiasDe(p.s).length),0);
      const partes=[{l:t("inf.s.estado")},...hz.map(h=>({l:t("inf.hk."+h.k)})),{l:t("inf.s.noticias"),r:nN?PyAdelanto.n("adl.nNews",nN):""},{l:t("inf.s.riesgos")},{l:t("inf.s.esc"),r:c.esc?.length?PyAdelanto.n("adl.nScen",c.esc.length):""},{l:t("inf.s.fechas")},{l:t("inf.s.activos"),r:PyAdelanto.n("adl.nAssets",c.pos.length)}];
      box.append(PyAdelanto.caja({id:"informe",cls:"inf-adl",t:t("inf.lockT"),s:t("an.gateS"),partes,syms:c.pos.slice(0,5).map(p=>p.s)}));return}
    /* 1) Estado general */
    {const s=sec("estado","◎",t("inf.s.estado"));textos(s,premium?ia?.estado_general:null,premium?P.estado:P.estado.slice(0,1),iaEj);
      if(c.H)s.append(barra([{l:t("inf.k.you"),v:c.H.anio,t:pctf(c.H.anio),c:c.H.anio>=0?"up":"dn"},{l:"S&P 500",v:c.H.anioV,t:pctf(c.H.anioV),c:c.H.anioV>=0?"up":"dn"}],"inf-vs"),E("small",{class:"note"},t("inf.vsNote")));
      box.append(s)}
    /* 1b) Lo que la pantalla no muestra (sin IA; con IA de ejemplo o real, el texto de la IA va primero y esto queda en "base") */
    {const hz=hallazgosTexto(c);if(hz.length){const s=sec("claves","✶",t("inf.s.claves"));
      if(premium)hz.forEach(h=>s.append(hallazgoBloque(h)));else{s.append(hallazgoBloque(hz[0]));if(hz.length>1){/* sin Premium: los títulos reales de lo que falta, no un texto borroso */
        const ul=E("ul",{class:"inf-hzlock"});hz.slice(1).forEach(h=>ul.append(E("li",{},E("span",{class:"lk","aria-hidden":"true"}),t("inf.hk."+h.k))));
        s.append(E("p",{class:"note"},t("inf.h.mas",{n:hz.length-1})),ul)}}
      s.append(E("small",{class:"note"},t("inf.h.nota")));box.append(s)}}
    if(!premium){/* lo que trae el resto del informe, contado con su propia cartera */
      const nN=c.pos.reduce((a,p)=>a+Math.min(2,noticiasDe(p.s).length),0),ul=E("ul",{class:"inf-glist"});
      if(nN)ul.append(E("li",{},t(nN===1?"inf.g.nw1":"inf.g.nw",{n:nN})));
      ul.append(E("li",{},t("inf.g.risk")));if(c.esc?.length)ul.append(E("li",{},t("inf.g.esc",{n:c.esc.length})));
      ul.append(E("li",{},t(c.pos.length===1?"inf.g.pos1":"inf.g.pos",{n:c.pos.length})));
      box.append(E("a",{class:"card pad an-gate inf-gate",href:"#premium"},E("b",{class:"lk"},t("inf.lockT")),ul,E("span",{class:"btn pri sm"},t("an.gateBtn"))));return}
    /* 2) Noticias */
    {const s=sec("noticias","📰",t("inf.s.noticias"));textos(s,ia?.noticias,P.noticias,iaEj);
      const g=E("div",{class:"inf-nws"});c.pos.forEach(p=>{const ns=noticiasDe(p.s);if(!ns.length)return;const blk=E("div",{class:"inf-nwb"});blk.append(E("span",{class:"lbl"},lab(p.s)+" · "+pc(p.w)));ns.slice(0,2).forEach(x=>blk.append(noticiaFila(x)));g.append(blk)});
      if(g.childElementCount)s.append(g);box.append(s)}
    /* 3) Concentración y riesgos */
    {const s=sec("riesgos","⚖",t("inf.s.riesgos"));textos(s,ia?.riesgos,P.riesgos,iaEj);
      const gr=E("div",{class:"inf-grid"});
      const g1=E("div",{class:"inf-blk"});g1.append(E("span",{class:"lbl"},t("inf.b.sect")),barra(Object.entries(c.grupos).sort((x,y)=>y[1]-x[1]).map(([g,w])=>({l:gNom(g),v:w,t:pc(w)}))));
      if(c.tecTot>c.tecDir+3)g1.append(E("small",{class:"note"},t("inf.b.sectN",{x:pc(c.tecTot)})));gr.append(g1);
      const g2=E("div",{class:"inf-blk"});g2.append(E("span",{class:"lbl"},t("inf.b.pais")),barra(Object.entries(c.paises).sort((x,y)=>y[1]-x[1]).map(([g,w])=>({l:t("inf.pais."+g),v:w,t:pc(w)}))));
      g2.append(E("small",{class:"note"},t("inf.b.usd",{x:pc(c.usd)})+(c.fx30!=null?" · "+t("inf.b.fx",{c:CUR,x:pctf(c.fx30)}):"")));gr.append(g2);
      if(c.H){const g3=E("div",{class:"inf-blk"});g3.append(E("span",{class:"lbl"},t("inf.b.risk")),barra([...c.H.filas].sort((x,y)=>y.rc-x.rc).map(f=>{const p=c.pos.find(q=>q.s===f.s);return{l:lab(f.s),v:f.rc*100,t:pc(f.rc*100)+" · "+t("inf.b.peso",{x:pc(p.w)}),c:f.rc*100>p.w*1.2?"dn":""}})));
        g3.append(E("small",{class:"note"},t("inf.b.riskN")));gr.append(g3);
        const g4=E("div",{class:"inf-blk"});g4.append(E("span",{class:"lbl"},t("inf.b.corr")),matriz(c));g4.append(E("small",{class:"note"},t("inf.b.corrN")));gr.append(g4)}
      s.append(gr);box.append(s)}
    /* 4) Escenarios */
    {const s=sec("escenarios","⛅",t("inf.s.esc"));textos(s,ia?.escenarios,P.escenarios,iaEj);
      const tb=E("div",{class:"inf-esc"});c.esc.sort((x,y)=>x.d-y.d).forEach(e=>tb.append(E("div",{class:"inf-er"},E("span",{},t(e.k,e.v||{})),E("b",{class:"num dn"},"−"+pc1(e.d)),E("small",{class:"note num"},"−"+M(Math.abs(e.d)/100*c.tot)))));
      c.crisis.forEach(r=>tb.append(E("div",{class:"inf-er real"},E("span",{},t(r.key)+" · "+t("inf.sc.real")),E("b",{class:"num dn"},r.dd<0?"−"+pc(r.dd*100):"0 %"),E("small",{class:"note"},(r.months?t("inf.sc.back",{n:r.months}):r.dd<-.02?t("inf.sc.noBack"):"—")+(r.miss.length?" · "+t("inf.sc.parcial",{p:pc(100-r.miss.reduce((a,s)=>a+(c.pos.find(p=>p.s===s)?.w||0),0))}):"")))));
      s.append(tb);const sim=E("a",{class:"btn sm",href:"#sim"},t("inf.simular")+" ›");s.append(E("div",{class:"row"},sim));box.append(s)}
    /* 5) Fechas importantes para ti */
    {const s=sec("fechas","◷",t("inf.s.fechas"));const iaF=new Map((ia?.fechas||[]).map(x=>[x.f,x.texto]));
      if(!c.evs.length)s.append(E("p",{class:"note"},t("inf.fNada")));
      const g=E("div",{class:"inf-fechas"});c.evs.forEach(x=>{const d=new Date(x.e.f+"T12:00"),cd=E("button",{type:"button",class:"inf-fc"+(x.imp?" imp":"")+(x.s?" mia":"")});
        cd.append(E("span",{class:"inf-fd"},E("b",{},String(d.getDate())),E("small",{},fD(x.e.f,{month:"short"}).replace(".",""))),
          E("span",{class:"stack0"},E("b",{},Lx(x.e.t)+(x.s?" · "+lab(x.s):"")),E("span",{class:"inf-fwhy"},iaF.get(x.e.f)||t(x.k,x.v)),E("small",{class:"note"},x.n===0?t("wk.today"):x.n===1?t("wk.tomorrow"):inDays(x.n))));
        cd.onclick=()=>{typeof eventSheet==="function"?eventSheet(x.e,x.n):location.hash="#dates"};g.append(cd)});s.append(g);
      if(c.divs.length)s.append(E("p",{class:"note"},t("inf.divs",{l:lista(c.divs.map(d=>lab(d.s)+" ~"+fix(d.x,1)+" %"))})));box.append(s)}
    /* 6) Cada inversión */
    {const s=sec("activos","◆",t("inf.s.activos"));const iaA=new Map((ia?.activos||[]).map(x=>[x.s,x.parrafos]));
      c.pos.forEach((p,i)=>{const d=E("details",{class:"inf-act"});if(i===0)d.open=true;const pr=D.precios[p.s];
        const sm=E("summary",{});sm.append(E("span",{class:"st-tile "+(pr.cambio>=0?"up":"dn")},lab(p.s).slice(0,5)),E("span",{class:"stack0"},E("b",{},nm(p.s)),E("small",{class:"note"},pc(p.w)+" "+t("inf.deTu"))),
          p.g!=null?E("b",{class:"num "+(p.g>=0?"up":"dn")},pctf(p.g)):E("span",{}));d.append(sm);
        const {out,ns}=parrafosActivo(c,p),pi=iaA.get(p.s);textos(d,pi,out,iaEj);
        ns.slice(0,2).forEach(x=>d.append(noticiaFila(x)));
        const r=E("div",{class:"row"}),fi=E("a",{class:"btn sm",href:"#market?"+encodeURIComponent(p.s)},t("st.company")+" ›"),si=E("button",{class:"btn sm",type:"button"},t("in.sim"));si.onclick=()=>simSheet(p.s,{});r.append(fi,si);d.append(r);s.append(d)});
      box.append(s)}
    /* 7) Qué vigilar y cierre */
    {const s=sec("vigilar","👁",t("inf.s.vigilar"));const ul=E("ul",{class:"inf-vg"});(ia?.vigilar?.length?ia.vigilar:P.vigilar).forEach(x=>ul.append(E("li",{},x)));s.append(ul);
      s.append(E("p",{class:"inf-fin"},ia?.cierre||P.cierre));box.append(s)}
    box.append(E("p",{class:"sm-disc"},t("inf.disc")))}

  /* Mapa de correlaciones (hasta 6 posiciones) */
  function matriz(c){const ss=c.H.filas.map(f=>f.s).filter(s=>c.pos.slice(0,6).some(p=>p.s===s)),g=E("div",{class:"inf-mx",role:"img","aria-label":t("inf.b.corr")});
    g.style.gridTemplateColumns="auto repeat("+ss.length+",1fr)";g.append(E("span",{}));ss.forEach(s=>g.append(E("span",{class:"inf-mxh"},lab(s).slice(0,4))));
    const cc=(a,b)=>a===b?1:(c.H.pares.find(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a))?.c??0);
    ss.forEach(a=>{g.append(E("span",{class:"inf-mxh"},lab(a).slice(0,4)));ss.forEach(b=>{const v=cc(a,b),q=E("span",{class:"inf-mxc",title:lab(a)+" · "+lab(b)+": "+fix(v,2)},a===b?"":fix(v,1));
      q.style.setProperty("--a",String(Math.max(0,Math.min(1,v))));if(v<0)q.classList.add("neg");g.append(q)})});return g}

  /* ---------- Entrada en Análisis ---------- */
  function entry(){if(!mySyms().length||!holdings.length)return null;const a=E("a",{class:"card inf-entry",href:"#informe"});
    a.append(E("span",{class:"sem-eic","aria-hidden":"true"},"✦"),E("span",{class:"stack0"},E("b",{},t("inf.title")),E("span",{class:"note"},t("inf.entryS"))),E("span",{class:"pill-pr"},"★ Premium"),E("span",{class:"chev","aria-hidden":"true"},"›"));return a}

  /* ---------- "Tu semana": día a día y cada inversión en la semana ---------- */
  /* La semana encadenada día a día. Cada día usa las cantidades que tenías al empezar ese día (una compra no cuenta
     como subida) y el último punto es el precio de ahora. Así: (1) el cambio de la semana es el producto de los días;
     (2) cada día trae el cambio de CADA posición y su aporte en puntos; (3) los aportes de la semana (en puntos del
     valor inicial) suman exactamente el cambio total. */
  function semanaCadena(){const Pp=D.precios,voo=dailyOf("VOO");if(!voo.length||!Pp.VOO)return null;
    const hoy=[todayISO(),voo.at(-1)[0]].sort().at(-1),ini=haceDias(hoy,7);
    let k=voo.length-1;while(k>0&&voo[k][0]>ini)k--;const ref=voo.slice(k).map(x=>x[0]);
    const syms=[...new Set(holdings.filter(h=>Pp[h.s]).map(h=>h.s))];if(ref.length<2||!syms.length)return null;
    /* Igual que "Tu dinero hoy" (diaCartera): lo anotado un día cuenta desde el cierre anterior a ese día, y el último
       tramo es el cambio del día de PyMkt (cierre oficial anterior → precio de ahora), así el último día cuadra con Inicio. */
    const qEn=(s,d1,ult)=>holdings.reduce((a,h)=>a+(h.s===s&&(ult||!h.d||h.d<=d1)?h.q:0),0);
    const pen=ref.length-2,px=(s,d,i)=>i===ref.length-1?Pp[s].precio:i===pen?(Pp[s].prev||Pp[s].precio):precioEn(s,d);
    let W=1,usd=0,v0=null;const dias=[],ap={},sem={};syms.forEach(s=>ap[s]=0);
    for(let i=1;i<ref.length;i++){const d0=ref[i-1],d1=ref[i],ult=i===ref.length-1;
      const movs=syms.map(s=>{const q=qEn(s,d1,ult),x0=px(s,d0,i-1),x1=px(s,d1,i);return{s,q,x0,c:q&&x0&&x1?q*(x1-x0):0,p:x0&&x1?(x1/x0-1)*100:0}});
      const V0=movs.reduce((a,m)=>a+(m.q&&m.x0?m.q*m.x0:0),0);if(v0==null&&V0)v0=V0;
      movs.forEach(m=>{m.pp=V0?m.c/V0*100:0;ap[m.s]+=W*m.pp});
      const cambio=movs.reduce((a,m)=>a+m.c,0),r=V0?cambio/V0:0;W*=1+r;usd+=cambio;
      const vo0=px("VOO",d0,i-1),vo1=px("VOO",d1,i);
      const ns=[];syms.forEach(s=>(typeof newsOf==="function"?newsOf(s):[]).forEach(n=>{if(n.d&&n.d.slice(0,8)===d1.replace(/-/g,""))ns.push(n)}));
      const orden=[...movs].filter(m=>m.q).sort((x,y)=>Math.abs(y.c)-Math.abs(x.c));
      dias.push({f:d1,pct:r*100,cambio,sp:vo0&&vo1?(vo1/vo0-1)*100:null,top:orden[0],movs:orden,ns:ns.slice(0,2)})}
    syms.forEach(s=>{const a=precioEn(s,ref[0]);sem[s]=a?(Pp[s].precio/a-1)*100:null});
    const vA=precioEn("VOO",ref[0]);
    return{desde:ref[0],dias,total:(W-1)*100,aportes:ap,sem,cambio:usd,v0:v0||0,sp:vA?(Pp.VOO.precio/vA-1)*100:null}}
  function semanaDias(){return semanaCadena()?.dias||[]}
  function semanaSecs(c){if(!premium)return[];const out=[],fx=fxNow(),dias=semanaDias();
    if(dias.length){const s=E("section",{class:"card pad sem-sec inf-semd"});s.append(E("h3",{},"📅 "+t("inf.sd.t")));
      dias.forEach(d=>{const r=E("div",{class:"inf-sd"});const mismo=d.sp!=null&&Math.sign(d.pct)===Math.sign(d.sp)&&Math.abs(d.sp)>=Math.abs(d.pct)*.45;
        let txt=Math.abs(d.pct)<.15?t("inf.sd.calm"):t(mismo?"inf.sd.mkt":"inf.sd.own",{s:nm(d.top.s),x:pctf(d.top.p)});
        if(d.ns.length)txt+=" "+t("inf.sd.news",{h:nT(d.ns[0])});
        r.append(E("span",{class:"inf-sdd"},fD(d.f,{weekday:"short",day:"numeric"})),E("b",{class:"num "+(d.pct>=0?"up":"dn")},pctf(d.pct)),E("span",{class:"note num"},d.sp!=null?"S&P "+pctf(d.sp):""),E("p",{},txt));s.append(r)});
      out.push(s)}
    if(c?.cos?.length){const s=E("section",{class:"card pad sem-sec"});s.append(E("h3",{},"◆ "+t("inf.sw.t")));
      c.cos.forEach(x=>{const ns=noticiasDe(x.s,7),r=E("div",{class:"inf-sw"});r.append(E("div",{class:"inf-swh"},E("b",{},nm(x.s)),E("span",{class:"num "+((x.w||0)>=0?"up":"dn")},x.w==null?"—":pctf(x.w)),E("small",{class:"note num"},t("inf.sw.c",{v:(x.c>=0?"+":"−")+money(Math.abs(x.c))}))));
        if(ns.length){const tn=tonoDe(ns[0]),[cl,ic]=ARW[tn];const b=E("button",{type:"button",class:"inf-nw"});b.append(E("span",{class:"ia-arw "+cl},ic),E("span",{class:"stack0"},E("b",{},nT(ns[0].n)),E("small",{class:"note"},porqueDe(ns[0]))));b.onclick=()=>newsSheet(ns[0].n);r.append(b)}
        else{const n=(typeof newsOf==="function"?newsOf(x.s):[]).filter(n=>Date.now()-nDate(n)<7*DIA);r.append(E("p",{class:"note"},n.length?t("inf.sw.n",{n:n.length}):t("inf.sw.none")))}
        s.append(r)});out.push(s)}
    return out}
  /* Entrada de "Tu semana" para la IA (solo porcentajes) */
  function semanaEntrada(c){const k=calc(),z=semanaCadena(),r2=v=>v==null||!isFinite(v)?null:Math.round(v*100)/100;
    const cos=c.cos||[],tot=z?z.total:c.pct,apR=redondeoSuma(cos.map(x=>z?z.aportes[x.s]||0:(c.base?x.c/c.base*100:0)),r1(tot));
    return{idioma:LANG,semana_desde:z?.desde||null,semana_hasta:z?.dias.at(-1)?.f||todayISO(),cambio_pct:r1(tot),sp500_pct:r1(z?.sp??c.sp),plan:anPlan()||null,racha_meses:c.racha,
    cambio_es:"dias_encadenados",
    dias:(z?.dias||[]).map(d=>({f:d.f,cartera_pct:r2(d.pct),sp500_pct:r2(d.sp),
      posiciones:d.movs.map(m=>({s:m.s,cambio_pct:r1(m.p),aporte_pp:r2(m.pp)})),titulares:d.ns.map(n=>n.u)})),
    posiciones:cos.map((x,i)=>({s:x.s,semana_pct:r1(x.w),peso:r1(x.peso),aporte_pp:apR[i]})),
    noticias:cos.flatMap(x=>noticiasDe(x.s,7).slice(0,2).map(y=>({s:x.s,url:y.n.u,f:fechaN(y.n),medio:String(y.n.f||"").slice(0,40)}))).slice(0,8),
    proxima_semana:c.evs.map(({e,n})=>({f:e.f,que:Lx(e.t),detalle:Lx(e.d),s:e.sym||null})),
    contexto:k?{mayor:{s:k.pos[0].s,peso:r1(k.pos[0].w)},tecnologia_con_fondos:r1(k.tecTot)}:null}}

  return{fondoTop:FONDO_TOP,tecFondo:TEC_FONDO,page,entry,calc,nHall:()=>{const c=calc();return c?hallazgosTexto(c).length:0},entrada,semanaSecs,semanaEntrada,semanaDias,semanaCadena,hallazgos:c=>(c||calc())?.hall||null,iaTexto,botonIA,noticiasDe}})();
window.PyInforme=PyInforme;

Object.assign(TXT,{
"inf.title":["Tu informe","Your report","Seu relatório","Votre rapport","Dein Bericht"],
"inf.sub":["Tu cartera explicada como un informe: qué está bien, qué no, riesgos, escenarios y fechas que te tocan.","Your portfolio explained as a report: what's good, what isn't, risks, scenarios and the dates that matter to you.","Sua carteira explicada como um relatório: o que está bem, o que não, riscos, cenários e datas que te afetam.","Votre portefeuille expliqué comme un rapport : ce qui va, ce qui ne va pas, risques, scénarios et dates qui vous concernent.","Dein Depot als Bericht erklärt: was gut ist, was nicht, Risiken, Szenarien und Termine, die dich betreffen."],
"inf.entryS":["Un informe completo de tu cartera, con tus números","A full report on your portfolio, with your numbers","Um relatório completo da sua carteira, com seus números","Un rapport complet de votre portefeuille, avec vos chiffres","Ein vollständiger Bericht zu deinem Depot, mit deinen Zahlen"],
"inf.kick":["Tu informe","Your report","Seu relatório","Votre rapport","Dein Bericht"],
"inf.titUp":["Tus {n} inversiones, explicadas una por una","Your {n} investments, explained one by one","Seus {n} investimentos, explicados um a um","Vos {n} placements, expliqués un par un","Deine {n} Anlagen, einzeln erklärt"],
"inf.titDn":["Tus {n} inversiones: qué pesa, qué duele y qué vigilar","Your {n} investments: what weighs, what hurts and what to watch","Seus {n} investimentos: o que pesa, o que dói e o que acompanhar","Vos {n} placements : ce qui pèse, ce qui fait mal, à surveiller","Deine {n} Anlagen: was wiegt, was schmerzt, worauf achten"],
"inf.empty":["Agrega lo que tienes en Cartera para ver tu informe.","Add what you own in Portfolio to see your report.","Adicione o que você tem em Carteira para ver seu relatório.","Ajoutez vos placements dans Portefeuille pour voir votre rapport.","Trage deine Werte im Depot ein, um deinen Bericht zu sehen."],
"inf.idx":["Secciones","Sections","Seções","Sections","Abschnitte"],
"inf.k.tot":["Tu total","Your total","Seu total","Votre total","Gesamt"],
"inf.k.gan":["Ganas o pierdes","Gain or loss","Ganho ou perda","Gain ou perte","Gewinn/Verlust"],
"inf.k.anio":["Último año","Last year","Último ano","Dernière année","Letztes Jahr"],
"inf.k.top":["Mayor posición","Largest position","Maior posição","Plus grosse ligne","Größte Position"],
"inf.k.you":["Tu mezcla","Your mix","Sua mistura","Votre mélange","Deine Mischung"],
"inf.s.claves":["Lo que la pantalla no muestra","What the screen doesn't show","O que a tela não mostra","Ce que l’écran ne montre pas","Was der Bildschirm nicht zeigt"],
"inf.h.rcI":["{s} ({w} de tu dinero, {r} del riesgo)","{s} ({w} of your money, {r} of the risk)","{s} ({w} do dinheiro, {r} do risco)","{s} ({w} de votre argent, {r} du risque)","{s} ({w} deines Geldes, {r} des Risikos)"],
"inf.h.rcMas":["Peso no es lo mismo que riesgo: {l} mueven tu cartera mucho más de lo que pesan.","Weight isn't the same as risk: {l} move your portfolio far more than their weight.","Peso não é o mesmo que risco: {l} movem a carteira muito mais do que pesam.","Poids et risque ne sont pas la même chose : {l} font bouger le portefeuille bien plus que leur poids.","Gewicht ist nicht gleich Risiko: {l} bewegen dein Depot viel stärker, als ihr Anteil vermuten lässt."],
"inf.h.rcMenos":["Al revés, {s} es {w} de tu dinero y solo explica {r} de los sube y baja: amortigua.","The other way round, {s} is {w} of your money and explains only {r} of the ups and downs: it cushions.","Ao contrário, {s} é {w} do dinheiro e explica só {r} dos sobe e desce: amortece.","À l’inverse, {s} pèse {w} de votre argent et n’explique que {r} des variations : il amortit.","Umgekehrt ist {s} {w} deines Geldes und erklärt nur {r} der Schwankungen: es dämpft."],
"inf.h.rcN":["(El riesgo se reparte entre tus inversiones y suma 100 %: cuenta cuánto se mueve cada una y si se mueve junto con las demás.)","(Risk is split across your investments and adds up to 100%: it counts how much each one moves and whether it moves with the rest.)","(O risco é dividido entre seus investimentos e soma 100 %: conta quanto cada um se move e se se move junto com os outros.)","(Le risque est réparti entre vos placements et totalise 100 % : il tient compte de l’ampleur des variations de chacun et de leur lien avec les autres.)","(Das Risiko verteilt sich auf deine Anlagen und ergibt 100 %: Es zählt, wie stark sich jede bewegt und ob sie sich mit den anderen bewegt.)"],
"inf.h.solap":["{f} ya contiene a {l}, que también tienes sueltas. Sumando las dos cosas, tu exposición real es: {x}. Es decir, tienes más de esas empresas de lo que parece.","{f} already holds {l}, which you also own directly. Adding both, your real exposure is: {x}. In other words, you own more of those companies than it looks.","{f} já contém {l}, que você também tem soltas. Somando as duas coisas, sua exposição real é: {x}. Ou seja, você tem mais dessas empresas do que parece.","{f} contient déjà {l}, que vous détenez aussi en direct. En additionnant les deux, votre exposition réelle est : {x}. Vous en avez donc plus qu’il n’y paraît.","{f} enthält bereits {l}, die du auch einzeln hältst. Zusammengerechnet ist dein echtes Engagement: {x}. Du hast also mehr davon, als es scheint."],
"inf.h.solapI":["{s} {t} ({d} suelta y {i} por el fondo)","{s} {t} ({d} direct and {i} through the fund)","{s} {t} ({d} solta e {i} pelo fundo)","{s} {t} ({d} en direct et {i} via le fonds)","{s} {t} ({d} direkt und {i} über den Fonds)"],
"inf.h.recupI":["{s}, que va {g}, tendría que subir {x}","{s}, now {g}, would have to rise {x}","{s}, que está {g}, teria que subir {x}","{s}, à {g}, devrait monter de {x}","{s}, derzeit {g}, müsste um {x} steigen"],
"inf.h.recup":["Para volver a tu precio de compra hace falta subir más de lo que se cayó: {l}. Pasa con cualquier caída: quien pierde 50 % necesita +100 % para quedar igual.","Getting back to your purchase price takes a bigger rise than the fall: {l}. It's true of any drop: losing 50% needs +100% to break even.","Para voltar ao preço de compra é preciso subir mais do que caiu: {l}. Vale para qualquer queda: quem perde 50 % precisa de +100 % para empatar.","Pour revenir à votre prix d’achat, il faut monter plus que la baisse : {l}. C’est vrai de toute baisse : perdre 50 % demande +100 % pour revenir à zéro.","Um wieder auf deinen Kaufpreis zu kommen, muss es stärker steigen, als es gefallen ist: {l}. Das gilt für jeden Rückgang: Wer 50 % verliert, braucht +100 %."],
"inf.h.crI":["{c}: −{x} (S&P 500 −{m})","{c}: −{x} (S&P 500 −{m})","{c}: −{x} (S&P 500 −{m})","{c} : −{x} (S&P 500 −{m})","{c}: −{x} (S&P 500 −{m})"],
"inf.h.crP":["· parcial: solo cuenta {p} de tu cartera (faltan {s})","· partial: covers only {p} of your portfolio (missing {s})","· parcial: só conta {p} da carteira (faltam {s})","· partiel : ne couvre que {p} du portefeuille (manquent {s})","· Teilwert: nur {p} deines Depots (es fehlen {s})"],
"inf.h.cr":["Lo que tienes hoy en cada crisis real, en su peor momento, frente al S&P 500:","What you own today in each real crisis, at its worst point, versus the S&P 500:","O que você tem hoje em cada crise real, no pior momento, frente ao S&P 500:","Vos placements actuels dans chaque crise réelle, au pire moment, face au S&P 500 :","Dein heutiges Depot in jeder echten Krise, im Tiefpunkt, verglichen mit dem S&P 500:"],
"inf.hk.rc":["Peso frente a riesgo","Weight versus risk","Peso versus risco","Poids face au risque","Gewicht und Risiko"],
"inf.hk.solap":["Empresas que tienes dos veces","Companies you own twice","Empresas que você tem duas vezes","Entreprises détenues deux fois","Firmen, die du doppelt hast"],
"inf.hk.recup":["Cuánto falta para volver","How far to get back","Quanto falta para voltar","Ce qu’il faut pour revenir","Was bis zum Kaufpreis fehlt"],
"inf.hk.cr":["Crisis reales frente al S&P 500","Real crises versus the S&P 500","Crises reais frente ao S&P 500","Crises réelles face au S&P 500","Echte Krisen und der S&P 500"],
"inf.h.crMas":["Entre las crisis con todos tus datos, caes bastante más que el S&P 500 en {n} de {k} ({c}), hasta {d} puntos más.","Among the crises with all your data, you fall clearly more than the S&P 500 in {n} of {k} ({c}), up to {d} points more.","Entre as crises com todos os dados, você cai bem mais que o S&P 500 em {n} de {k} ({c}), até {d} pontos a mais.","Parmi les crises avec toutes vos données, vous baissez nettement plus que le S&P 500 dans {n} sur {k} ({c}), jusqu’à {d} points de plus.","Bei den Krisen mit allen Daten fällst du in {n} von {k} ({c}) deutlich stärker als der S&P 500, bis zu {d} Punkte mehr."],
"inf.h.crMenos":["En las {k} crisis con todos tus datos no caes bastante más que el S&P 500.","In the {k} crises with all your data you don't fall clearly more than the S&P 500.","Nas {k} crises com todos os dados você não cai bem mais que o S&P 500.","Dans les {k} crises avec toutes vos données, vous ne baissez pas nettement plus que le S&P 500.","In den {k} Krisen mit allen Daten fällst du nicht deutlich stärker als der S&P 500."],
"inf.h.crPN":["Las parciales no son la cifra de toda tu cartera: lo que no tiene datos de esa época queda fuera.", "Partial ones aren't the figure for your whole portfolio: what has no data from back then is left out.", "As parciais não são o número da carteira toda: o que não tem dados dessa época fica de fora.", "Les partiels ne valent pas pour tout le portefeuille : ce qui n’a pas de données de l’époque est exclu.", "Teilwerte gelten nicht für dein ganzes Depot: Was für damals keine Daten hat, fehlt."],

"inf.g.nw":["{n} noticias que tocaron tus empresas, explicadas","{n} stories that touched your companies, explained","{n} notícias que tocaram suas empresas, explicadas","{n} actualités qui ont touché vos entreprises, expliquées","{n} Meldungen zu deinen Firmen, erklärt"],
"inf.g.nw1":["1 noticia que tocó tus empresas, explicada","1 story that touched your companies, explained","1 notícia que tocou suas empresas, explicada","1 actualité qui a touché vos entreprises, expliquée","1 Meldung zu deinen Firmen, erklärt"],
"inf.g.risk":["Cuánto riesgo aporta cada inversión, con tus números","How much risk each investment adds, with your numbers","Quanto risco cada investimento traz, com seus números","Le risque apporté par chaque placement, chiffré","Wie viel Risiko jede Anlage bringt, mit deinen Zahlen"],
"inf.g.esc":["{n} escenarios: cómo quedaría tu cartera si se repitiera algo que ya pasó","{n} scenarios: where your portfolio would be if past events repeated","{n} cenários: como ficaria sua carteira se algo do passado se repetisse","{n} scénarios : votre portefeuille si un épisode passé se répétait","{n} Szenarien: dein Depot, falls sich Vergangenes wiederholt"],
"inf.g.pos":["Tus {n} inversiones, una por una","Your {n} investments, one by one","Seus {n} investimentos, um a um","Vos {n} placements, un par un","Deine {n} Anlagen, einzeln erklärt"],
"inf.g.pos1":["Tu inversión, explicada","Your investment, explained","Seu investimento, explicado","Votre placement, expliqué","Deine Anlage, erklärt"],
"inf.h.mas":["Hay {n} hallazgos más en Premium.","There are {n} more findings in Premium.","Há mais {n} descobertas no Premium.","{n} autres constats avec Premium.","{n} weitere Erkenntnisse mit Premium."],
"inf.h.nota":["Cálculos aproximados con tus datos y el peso de cada empresa en los fondos; no son predicciones ni consejos.","Approximate calculations with your data and each company's weight in the funds; not predictions or advice.","Cálculos aproximados com seus dados e o peso de cada empresa nos fundos; não são previsões nem conselhos.","Calculs approximatifs avec vos données et le poids de chaque entreprise dans les fonds ; ni prévisions ni conseils.","Ungefähre Rechnungen mit deinen Daten und dem Gewicht jeder Firma in den Fonds; keine Prognosen oder Ratschläge."],
"inf.sc.parcial":["parcial: {p} de tu cartera","partial: {p} of your portfolio","parcial: {p} da carteira","partiel : {p} du portefeuille","Teilwert: {p} des Depots"],
"inf.s.estado":["Estado general","Overall picture","Visão geral","Vue d’ensemble","Gesamtbild"],
"inf.s.noticias":["Cómo te tocaron las noticias","How the news affected you","Como as notícias te afetaram","Ce que l’actualité a changé pour vous","Wie dich die Nachrichten betroffen haben"],
"inf.s.riesgos":["Concentración y riesgos","Concentration and risks","Concentração e riscos","Concentration et risques","Konzentration und Risiken"],
"inf.s.esc":["Qué pasaría si…","What would happen if…","O que aconteceria se…","Que se passerait-il si…","Was wäre, wenn …"],
"inf.s.fechas":["Fechas importantes para ti","Key dates for you","Datas importantes para você","Dates importantes pour vous","Wichtige Termine für dich"],
"inf.s.activos":["Cada inversión","Each investment","Cada investimento","Chaque placement","Jede Anlage"],
"inf.s.vigilar":["Qué vigilar","What to watch","O que acompanhar","À surveiller","Worauf achten"],
"inf.vsNote":["Lo que habría hecho en un año la mezcla que tienes hoy, frente al S&P 500.","What today's mix would have done over a year, versus the S&P 500.","O que a mistura de hoje teria feito em um ano, frente ao S&P 500.","Ce qu’aurait fait votre mélange actuel sur un an, face au S&P 500.","Was deine heutige Mischung in einem Jahr gemacht hätte, verglichen mit dem S&P 500."],
"inf.lockT":["Lee tu informe completo","Read your full report","Leia seu relatório completo","Lisez votre rapport complet","Lies deinen ganzen Bericht"],
"inf.lockS":["Noticias que te tocaron, riesgos con tus números, escenarios, fechas para ti y cada inversión explicada.","News that affected you, risks with your numbers, scenarios, dates for you and each investment explained.","Notícias que te afetaram, riscos com seus números, cenários, datas para você e cada investimento explicado.","Actualités qui vous concernent, risques chiffrés, scénarios, dates et chaque placement expliqué.","Nachrichten, Risiken mit deinen Zahlen, Szenarien, Termine und jede Anlage erklärt."],
"inf.iaK":["Escrito con IA a partir de tus datos","Written with AI from your data","Escrito com IA a partir dos seus dados","Rédigé par IA à partir de vos données","Mit KI aus deinen Daten geschrieben"],
"inf.iaEj":["Ejemplo escrito con IA (cartera de muestra)","AI-written example (sample portfolio)","Exemplo escrito com IA (carteira de exemplo)","Exemple rédigé par IA (portefeuille type)","KI-Beispiel (Musterdepot)"],
"inf.iaEjS":["ejemplo con IA","AI example","exemplo com IA","exemple IA","KI-Beispiel"],
"inf.baseK":["Los datos detrás (calculados en tu dispositivo)","The data behind it (calculated on your device)","Os dados por trás (calculados no seu dispositivo)","Les données derrière (calculées sur votre appareil)","Die Daten dahinter (auf deinem Gerät berechnet)"],
"inf.iaPedir":["Escribir mi informe con IA","Write my report with AI","Escrever meu relatório com IA","Rédiger mon rapport avec l’IA","Meinen Bericht mit KI schreiben"],
"inf.iaEspera":["Escribiendo… (unos segundos)","Writing… (a few seconds)","Escrevendo… (alguns segundos)","Rédaction… (quelques secondes)","Wird geschrieben … (ein paar Sekunden)"],
"inf.iaError":["No se pudo escribir ahora. Inténtalo más tarde.","Couldn't write it now. Try again later.","Não foi possível agora. Tente mais tarde.","Impossible pour l’instant. Réessayez plus tard.","Gerade nicht möglich. Versuch es später."],
"inf.and":["y","and","e","et","und"],
"inf.deTu":["de tu dinero","of your money","do seu dinheiro","de votre argent","deines Geldes"],
"inf.g.tec":["Tecnología e IA","Tech & AI","Tecnologia e IA","Tech et IA","Tech & KI"],
"inf.g.amplio":["Fondos amplios","Broad funds","Fundos amplos","Fonds larges","Breite Fonds"],
"inf.g.fondos":["Otros fondos","Other funds","Outros fundos","Autres fonds","Andere Fonds"],
"inf.g.oro":["Oro","Gold","Ouro","Or","Gold"],
"inf.g.cripto":["Cripto","Crypto","Cripto","Crypto","Krypto"],
"inf.g.efectivo":["Efectivo","Cash","Dinheiro","Liquidités","Bargeld"],
"inf.g.otros":["Otros","Other","Outros","Autres","Sonstige"],
"inf.pais.us":["EE. UU.","US","EUA","États-Unis","USA"],
"inf.pais.latam":["Latinoamérica","Latin America","América Latina","Amérique latine","Lateinamerika"],
"inf.pais.eu":["Europa","Europe","Europa","Europe","Europa"],
"inf.pais.asia":["Asia","Asia","Ásia","Asie","Asien"],
"inf.pais.na":["Canadá","Canada","Canadá","Canada","Kanada"],
"inf.pais.mundo":["Resto del mundo","Rest of the world","Resto do mundo","Reste du monde","Rest der Welt"],
"inf.pais.ninguno":["Sin país (cripto y oro)","No country (crypto and gold)","Sem país (cripto e ouro)","Sans pays (crypto et or)","Ohne Land (Krypto und Gold)"],
"inf.q.NVDA":["Nvidia diseña los chips que usan casi todos los centros de datos de inteligencia artificial. Su precio se mueve sobre todo con cuánto gastan las grandes tecnológicas en IA, sus resultados de cada trimestre y las reglas de exportación a China.","Nvidia designs the chips used in almost every AI data center. Its price moves mostly with how much big tech spends on AI, its quarterly results and export rules to China.","A Nvidia projeta os chips usados em quase todos os centros de dados de IA. O preço se move sobretudo com o gasto das grandes empresas de tecnologia em IA, seus resultados trimestrais e as regras de exportação para a China.","Nvidia conçoit les puces de presque tous les centres de données d’IA. Son cours dépend surtout des dépenses des géants de la tech en IA, de ses résultats trimestriels et des règles d’export vers la Chine.","Nvidia entwirft die Chips fast aller KI-Rechenzentren. Der Kurs hängt vor allem von den KI-Ausgaben der großen Tech-Firmen, den Quartalszahlen und Exportregeln nach China ab."],
"inf.q.META":["Meta es la dueña de Facebook, Instagram y WhatsApp; gana casi todo su dinero con publicidad. Su precio suele moverse con la publicidad en internet y con cuánto gasta en inteligencia artificial.","Meta owns Facebook, Instagram and WhatsApp and makes almost all its money from ads. Its price tends to move with online advertising and with how much it spends on AI.","A Meta é dona do Facebook, Instagram e WhatsApp e ganha quase tudo com publicidade. O preço costuma se mover com a publicidade on-line e com o quanto gasta em IA.","Meta possède Facebook, Instagram et WhatsApp et gagne presque tout avec la publicité. Son cours suit la pub en ligne et ses dépenses en IA.","Meta besitzt Facebook, Instagram und WhatsApp und verdient fast alles mit Werbung. Der Kurs folgt dem Online-Werbemarkt und den KI-Ausgaben."],
"inf.q.AAPL":["Apple vende el iPhone, computadores y servicios como la App Store. Su precio suele moverse con las ventas del iPhone, sus servicios y su relación con China, donde fabrica y vende mucho.","Apple sells the iPhone, computers and services like the App Store. Its price tends to move with iPhone sales, services and its ties to China, where it makes and sells a lot.","A Apple vende o iPhone, computadores e serviços como a App Store. O preço se move com as vendas do iPhone, os serviços e sua relação com a China.","Apple vend l’iPhone, des ordinateurs et des services comme l’App Store. Son cours suit les ventes d’iPhone, les services et ses liens avec la Chine.","Apple verkauft das iPhone, Computer und Dienste wie den App Store. Der Kurs folgt iPhone-Verkäufen, Diensten und der Beziehung zu China."],
"inf.q.MSFT":["Microsoft vende Windows, Office y, sobre todo, su nube Azure, donde ofrece la inteligencia artificial de OpenAI. Su precio se mueve con el crecimiento de la nube y de la IA.","Microsoft sells Windows, Office and above all its Azure cloud, where it offers OpenAI's AI. Its price moves with cloud and AI growth.","A Microsoft vende Windows, Office e principalmente sua nuvem Azure, com a IA da OpenAI. O preço se move com o crescimento da nuvem e da IA.","Microsoft vend Windows, Office et surtout son cloud Azure, avec l’IA d’OpenAI. Son cours suit la croissance du cloud et de l’IA.","Microsoft verkauft Windows, Office und vor allem die Azure-Cloud mit der KI von OpenAI. Der Kurs folgt dem Wachstum von Cloud und KI."],
"inf.q.GOOGL":["Alphabet es la dueña de Google, YouTube y Google Cloud; gana sobre todo con publicidad. Su precio se mueve con la publicidad, la nube y la competencia en inteligencia artificial.","Alphabet owns Google, YouTube and Google Cloud and earns mostly from ads. Its price moves with advertising, the cloud and AI competition.","A Alphabet é dona do Google, YouTube e Google Cloud e ganha sobretudo com publicidade. O preço se move com publicidade, nuvem e concorrência em IA.","Alphabet possède Google, YouTube et Google Cloud et vit surtout de la publicité. Son cours suit la pub, le cloud et la concurrence en IA.","Alphabet besitzt Google, YouTube und Google Cloud und verdient vor allem mit Werbung. Der Kurs folgt Werbung, Cloud und KI-Wettbewerb."],
"inf.q.AMZN":["Amazon tiene la tienda en línea más grande y la nube AWS, que deja la mayor parte de sus ganancias. Su precio se mueve con el consumo y con el crecimiento de AWS.","Amazon runs the biggest online store and the AWS cloud, which brings most of its profit. Its price moves with consumer spending and AWS growth.","A Amazon tem a maior loja on-line e a nuvem AWS, que dá a maior parte do lucro. O preço se move com o consumo e com a AWS.","Amazon possède le plus grand magasin en ligne et le cloud AWS, qui fait l’essentiel de ses profits. Son cours suit la consommation et AWS.","Amazon betreibt den größten Online-Shop und die AWS-Cloud, die den Großteil des Gewinns bringt. Der Kurs folgt Konsum und AWS."],
"inf.q.TSLA":["Tesla fabrica autos eléctricos y baterías, y promete autos sin conductor. Su precio se mueve mucho con las entregas de autos, los márgenes y las expectativas sobre la conducción autónoma.","Tesla makes electric cars and batteries and promises self-driving cars. Its price swings with deliveries, margins and expectations about autonomy.","A Tesla fabrica carros elétricos e baterias e promete carros autônomos. O preço oscila com entregas, margens e expectativas sobre autonomia.","Tesla fabrique des voitures électriques et des batteries et promet la conduite autonome. Son cours varie avec les livraisons, les marges et ces attentes.","Tesla baut E-Autos und Batterien und verspricht autonomes Fahren. Der Kurs schwankt mit Auslieferungen, Margen und diesen Erwartungen."],
"inf.q.VOO":["VOO es un fondo que compra las 500 empresas más grandes de EE. UU. (el S&P 500), así que reparte tu dinero entre muchas. Cerca de un tercio es tecnología. Se mueve con la economía de EE. UU., las tasas de interés y las grandes tecnológicas.","VOO is a fund that buys the 500 largest US companies (the S&P 500), so it spreads your money across many. About a third is tech. It moves with the US economy, interest rates and big tech.","O VOO é um fundo que compra as 500 maiores empresas dos EUA (o S&P 500) e espalha seu dinheiro entre muitas. Cerca de um terço é tecnologia. Move-se com a economia dos EUA, os juros e as grandes de tecnologia.","VOO est un fonds qui achète les 500 plus grandes entreprises américaines (le S&P 500) et répartit votre argent. Environ un tiers est de la tech. Il suit l’économie américaine, les taux et les géants de la tech.","VOO ist ein Fonds, der die 500 größten US-Firmen kauft (S&P 500) und dein Geld breit verteilt. Etwa ein Drittel ist Tech. Er folgt US-Wirtschaft, Zinsen und großen Tech-Firmen."],
"inf.q.QQQ":["QQQ es un fondo con las 100 empresas más grandes del Nasdaq; más de la mitad es tecnología. Sube y baja más que el S&P 500.","QQQ is a fund holding the 100 largest Nasdaq companies; more than half is tech. It swings more than the S&P 500.","O QQQ é um fundo com as 100 maiores empresas da Nasdaq; mais da metade é tecnologia. Oscila mais que o S&P 500.","QQQ est un fonds des 100 plus grandes sociétés du Nasdaq ; plus de la moitié est de la tech. Il bouge plus que le S&P 500.","QQQ ist ein Fonds mit den 100 größten Nasdaq-Firmen; über die Hälfte ist Tech. Er schwankt stärker als der S&P 500."],
"inf.q.GLD":["GLD es un fondo que guarda oro físico: su precio sigue al del oro. El oro no paga intereses ni dividendos; suele subir en momentos de miedo o de inflación y sufrir cuando las tasas de interés suben.","GLD is a fund holding physical gold: its price follows gold. Gold pays no interest or dividends; it tends to rise in times of fear or inflation and suffer when interest rates rise.","O GLD é um fundo que guarda ouro físico: segue o preço do ouro. O ouro não paga juros nem dividendos; costuma subir com medo ou inflação e sofrer quando os juros sobem.","GLD est un fonds qui détient de l’or physique : il suit le cours de l’or. L’or ne verse rien ; il monte souvent dans la peur ou l’inflation et souffre quand les taux montent.","GLD ist ein Fonds mit physischem Gold und folgt dem Goldpreis. Gold zahlt keine Zinsen; es steigt oft bei Angst oder Inflation und leidet bei steigenden Zinsen."],
"inf.q.BTC-USD":["Bitcoin es una moneda digital que no depende de ningún gobierno ni empresa. No paga intereses ni dividendos: su precio depende solo de cuánto quieran pagar otros, por eso puede subir o caer 50 % en meses. Le afectan las tasas de interés y el dinero que entra o sale de los fondos de bitcoin.","Bitcoin is a digital currency that doesn't depend on any government or company. It pays no interest or dividends: its price depends only on what others will pay, so it can rise or fall 50% in months. Interest rates and money flowing in or out of bitcoin funds affect it.","O bitcoin é uma moeda digital que não depende de governo nem empresa. Não paga juros nem dividendos: o preço depende só de quanto outros querem pagar, por isso pode subir ou cair 50 % em meses. Afetam-no os juros e o dinheiro dos fundos de bitcoin.","Le bitcoin est une monnaie numérique indépendante de tout État ou entreprise. Il ne verse rien : son prix dépend de ce que d’autres veulent payer, d’où des variations de 50 % en quelques mois. Les taux et les flux des fonds bitcoin le font bouger.","Bitcoin ist eine digitale Währung ohne Staat oder Firma dahinter. Sie zahlt nichts; der Preis hängt nur davon ab, was andere zahlen wollen, daher sind 50 % in Monaten möglich. Zinsen und Fondsflüsse bewegen ihn."],
"inf.q.ETH-USD":["Ethereum es una red y moneda digital sobre la que funcionan muchas aplicaciones cripto. Suele moverse junto con bitcoin, pero aún más fuerte.","Ethereum is a digital network and currency that many crypto apps run on. It tends to move with bitcoin, but even harder.","O Ethereum é uma rede e moeda digital onde funcionam muitos apps cripto. Costuma acompanhar o bitcoin, mas com mais força.","Ethereum est un réseau et une monnaie numérique utilisés par de nombreuses applis crypto. Il suit le bitcoin, en plus fort.","Ethereum ist ein digitales Netz und eine Währung für viele Krypto-Apps. Es folgt Bitcoin, aber noch stärker."],
"inf.q.g.tec":["{s} es una empresa de tecnología. Estas empresas suelen moverse con las tasas de interés, la inteligencia artificial y sus resultados de cada trimestre.","{s} is a tech company. These companies tend to move with interest rates, AI and their quarterly results.","{s} é uma empresa de tecnologia. Essas empresas costumam se mover com os juros, a IA e seus resultados trimestrais.","{s} est une entreprise tech. Ces entreprises suivent les taux, l’IA et leurs résultats trimestriels.","{s} ist ein Tech-Unternehmen. Solche Firmen folgen Zinsen, KI und ihren Quartalszahlen."],
"inf.q.g.amplio":["{s} es un fondo que reparte tu dinero entre muchas empresas a la vez.","{s} is a fund that spreads your money across many companies at once.","{s} é um fundo que espalha seu dinheiro entre muitas empresas.","{s} est un fonds qui répartit votre argent entre de nombreuses entreprises.","{s} ist ein Fonds, der dein Geld auf viele Firmen verteilt."],
"inf.q.g.fondos":["{s} es un fondo cotizado (ETF): una canasta de inversiones que se compra como una sola acción.","{s} is an exchange-traded fund (ETF): a basket of investments bought like a single share.","{s} é um fundo de índice (ETF): uma cesta de investimentos comprada como uma ação.","{s} est un fonds coté (ETF) : un panier de placements acheté comme une seule action.","{s} ist ein börsengehandelter Fonds (ETF): ein Korb von Anlagen, gekauft wie eine Aktie."],
"inf.q.g.oro":["{s} sigue el precio del oro, que no paga intereses y suele moverse distinto a las acciones.","{s} follows the price of gold, which pays no interest and tends to move differently from stocks.","{s} segue o preço do ouro, que não paga juros e se move diferente das ações.","{s} suit le cours de l’or, qui ne verse rien et bouge autrement que les actions.","{s} folgt dem Goldpreis; Gold zahlt nichts und bewegt sich anders als Aktien."],
"inf.q.g.cripto":["{s} es una criptomoneda: no paga intereses y su precio puede moverse muchísimo en poco tiempo.","{s} is a cryptocurrency: it pays no interest and its price can swing hugely in a short time.","{s} é uma criptomoeda: não paga juros e o preço pode oscilar muito em pouco tempo.","{s} est une cryptomonnaie : elle ne verse rien et son prix peut beaucoup varier.","{s} ist eine Kryptowährung: zahlt nichts und kann stark schwanken."],
"inf.q.g.otros":["{s} es una empresa del grupo «{c}».","{s} is a company in the “{c}” group.","{s} é uma empresa do grupo «{c}».","{s} est une entreprise du groupe « {c} ».","{s} ist ein Unternehmen der Gruppe „{c}“."],
"inf.p.est1":["Hoy tienes {n} inversiones que suman {v}.","Today you have {n} investments worth {v}.","Hoje você tem {n} investimentos que somam {v}.","Vous avez aujourd’hui {n} placements pour {v}.","Heute hast du {n} Anlagen im Wert von {v}."],
"inf.p.gan":["Desde que las compraste, en conjunto ganas {x} ({v}).","Since you bought them, overall you're up {x} ({v}).","Desde que comprou, no conjunto você ganha {x} ({v}).","Depuis l’achat, vous gagnez {x} au total ({v}).","Seit dem Kauf liegst du insgesamt {x} im Plus ({v})."],
"inf.p.pier":["Desde que las compraste, en conjunto pierdes {x} ({v}).","Since you bought them, overall you're down {x} ({v}).","Desde que comprou, no conjunto você perde {x} ({v}).","Depuis l’achat, vous perdez {x} au total ({v}).","Seit dem Kauf liegst du insgesamt {x} im Minus ({v})."],
"inf.p.cash2":["Además tienes {c} en efectivo, ahorro o depósitos ({x} de tu dinero): en total, {v}.","You also have {c} in cash, savings or deposits ({x} of your money): {v} in total.","Além disso, você tem {c} em caixa, poupança ou depósitos ({x} do seu dinheiro): no total, {v}.","Vous avez aussi {c} en liquidités, épargne ou dépôts ({x} de votre argent) : {v} au total.","Dazu hast du {c} als Bargeld, Ersparnisse oder Einlagen ({x} deines Geldes): insgesamt {v}."],
"inf.p.cash":["Además, {x} de tu dinero está en efectivo o depósitos.","Also, {x} of your money is in cash or deposits.","Além disso, {x} do seu dinheiro está em caixa ou depósitos.","De plus, {x} de votre argent est en liquidités ou dépôts.","Außerdem liegen {x} deines Geldes als Bargeld oder Einlagen."],
"inf.p.vsMkt":["Si hubieras tenido esta misma mezcla durante el último año, habría hecho {a}; el S&P 500 hizo {b}. En el último mes: {c} frente a {d}.","Had you held this same mix over the last year, it would have done {a}; the S&P 500 did {b}. Over the last month: {c} versus {d}.","Com esta mesma mistura no último ano, teria feito {a}; o S&P 500 fez {b}. No último mês: {c} contra {d}.","Avec ce même mélange sur un an, vous auriez fait {a} ; le S&P 500 a fait {b}. Sur un mois : {c} contre {d}.","Mit dieser Mischung hättest du im letzten Jahr {a} gemacht; der S&P 500 {b}. Im letzten Monat: {c} gegenüber {d}."],
"inf.p.bajoMax":["Hoy estás {x} por debajo del punto más alto que tuvo esta mezcla en el año.","Today you're {x} below this mix's highest point of the year.","Hoje você está {x} abaixo do ponto mais alto desta mistura no ano.","Vous êtes {x} sous le plus haut de l’année de ce mélange.","Du liegst {x} unter dem Jahreshoch dieser Mischung."],
"inf.p.cercaMax":["Hoy estás cerca del punto más alto que tuvo esta mezcla en el año.","Today you're close to this mix's highest point of the year.","Hoje você está perto do ponto mais alto desta mistura no ano.","Vous êtes proche du plus haut de l’année de ce mélange.","Du liegst nahe am Jahreshoch dieser Mischung."],
"inf.p.bien":["Lo que está bien:","What's working:","O que está bem:","Ce qui va bien :","Was gut ist:"],
"inf.p.mal":["Lo que puede preocupar:","What may be a concern:","O que pode preocupar:","Ce qui peut inquiéter :","Was Sorgen machen kann:"],
"inf.b.amplio":["tienes un fondo amplio ({s}, {x} de tu dinero) que reparte el riesgo entre cientos de empresas.","you have a broad fund ({s}, {x} of your money) that spreads risk across hundreds of companies.","você tem um fundo amplo ({s}, {x} do seu dinheiro) que espalha o risco entre centenas de empresas.","vous avez un fonds large ({s}, {x} de votre argent) qui répartit le risque sur des centaines d’entreprises.","du hast einen breiten Fonds ({s}, {x} deines Geldes), der das Risiko auf Hunderte Firmen verteilt."],
"inf.b.oro":["El oro se mueve bastante por su cuenta: su correlación con tu cartera es {x}, así que suele amortiguar los golpes.","Gold moves largely on its own: its correlation with your portfolio is {x}, so it tends to cushion blows.","O ouro se move bastante por conta própria: correlação de {x} com sua carteira, então costuma amortecer os golpes.","L’or bouge assez seul : corrélation de {x} avec votre portefeuille, il amortit souvent les chocs.","Gold bewegt sich recht eigenständig: Korrelation {x} mit deinem Depot, es federt oft Schläge ab."],
"inf.b.gan":["{n} de tus {m} inversiones van ganando desde que las compraste.","{n} of your {m} investments are up since you bought them.","{n} dos seus {m} investimentos estão ganhando desde a compra.","{n} de vos {m} placements sont en hausse depuis l’achat.","{n} deiner {m} Anlagen liegen seit dem Kauf im Plus."],
"inf.b.rep":["Tu dinero se comporta como unas {n} apuestas independientes: está bastante repartido.","Your money behaves like about {n} independent bets: it's fairly spread out.","Seu dinheiro se comporta como umas {n} apostas independentes: bem distribuído.","Votre argent se comporte comme environ {n} paris indépendants : plutôt réparti.","Dein Geld verhält sich wie etwa {n} unabhängige Wetten: recht gut verteilt."],
"inf.m.top":["{s} es {x} de tu dinero: lo que le pase a una sola empresa mueve mucho tu total.","{s} is {x} of your money: what happens to a single company moves your total a lot.","{s} é {x} do seu dinheiro: o que acontecer com uma só empresa mexe muito no seu total.","{s} représente {x} de votre argent : ce qui arrive à une seule entreprise pèse lourd.","{s} macht {x} deines Geldes aus: Was einer Firma passiert, bewegt deinen Gesamtwert stark."],
"inf.m.tec":["Contando lo que hay dentro de tus fondos, {x} de tu dinero depende de la tecnología: una mala racha del sector le pega a casi todo a la vez.","Counting what's inside your funds, {x} of your money depends on tech: a bad stretch for the sector hits almost everything at once.","Contando o que há dentro dos fundos, {x} do seu dinheiro depende de tecnologia: uma fase ruim do setor atinge quase tudo ao mesmo tempo.","En comptant le contenu de vos fonds, {x} de votre argent dépend de la tech : une mauvaise passe du secteur touche presque tout.","Inklusive Fondsinhalten hängen {x} deines Geldes an Tech: Eine schwache Phase trifft fast alles gleichzeitig."],
"inf.m.cripto":["Cripto es {x} de tu dinero y puede caer 50 % en pocos meses.","Crypto is {x} of your money and can fall 50% in a few months.","Cripto é {x} do seu dinheiro e pode cair 50 % em poucos meses.","La crypto fait {x} de votre argent et peut chuter de 50 % en quelques mois.","Krypto macht {x} aus und kann in wenigen Monaten 50 % fallen."],
"inf.m.vol":["Tu cartera se mueve bastante más que el mercado: {v} al año, frente a {m} del S&P 500.","Your portfolio swings much more than the market: {v} a year, versus {m} for the S&P 500.","Sua carteira oscila bem mais que o mercado: {v} ao ano, contra {m} do S&P 500.","Votre portefeuille bouge bien plus que le marché : {v} par an contre {m} pour le S&P 500.","Dein Depot schwankt deutlich stärker als der Markt: {v} pro Jahr gegenüber {m} beim S&P 500."],
"inf.m.hund":["{s} va {x} abajo desde que la compraste.","{s} is {x} down since you bought it.","{s} está {x} abaixo desde a compra.","{s} est en baisse de {x} depuis l’achat.","{s} liegt seit dem Kauf {x} im Minus."],
"inf.tono.p":["positivo","positive","positivo","positif","positiv"],
"inf.tono.n":["negativo","negative","negativo","négatif","negativ"],
"inf.tono.m":["mixto","mixed","misto","mitigé","gemischt"],
"inf.tono.0":["sin efecto claro","no clear effect","sem efeito claro","sans effet clair","ohne klare Wirkung"],
"inf.p.nIA":["Sobre {s} ({w} de tu dinero) hubo {n} noticias analizadas. La más reciente, «{h}», tiene un efecto posible {e} en los próximos días.","On {s} ({w} of your money) there were {n} analyzed stories. The latest, “{h}”, has a possible {e} effect in the coming days.","Sobre {s} ({w} do seu dinheiro) houve {n} notícias analisadas. A mais recente, «{h}», tem efeito possível {e} nos próximos dias.","Sur {s} ({w} de votre argent), {n} actualités analysées. La dernière, « {h} », a un effet possible {e} à court terme.","Zu {s} ({w} deines Geldes) gab es {n} analysierte Nachrichten. Die neueste, „{h}“, hat kurzfristig eine mögliche Wirkung: {e}."],
"inf.p.nMkt":["En la semana se movió {x}, parecido al mercado ({m}): pesa más el ánimo general que la noticia.","This week it moved {x}, similar to the market ({m}): the general mood weighs more than the news.","Na semana se moveu {x}, parecido com o mercado ({m}): pesa mais o clima geral.","Cette semaine : {x}, comme le marché ({m}) : l’humeur générale pèse plus que l’actualité.","Diese Woche {x}, ähnlich wie der Markt ({m}): Die allgemeine Stimmung wiegt mehr."],
"inf.p.nOwn":["En la semana se movió {x} mientras el mercado hizo {m}: el movimiento parece propio de la empresa.","This week it moved {x} while the market did {m}: the move looks company-specific.","Na semana se moveu {x} enquanto o mercado fez {m}: o movimento parece próprio da empresa.","Cette semaine : {x} quand le marché faisait {m} : le mouvement semble propre à l’entreprise.","Diese Woche {x}, der Markt {m}: Die Bewegung wirkt firmenspezifisch."],
"inf.p.nTono":["De {s} hubo {n} noticias estos días: {p} con tono bueno y {q} con tono malo.","There were {n} stories on {s} these days: {p} positive in tone and {q} negative.","Houve {n} notícias de {s}: {p} com tom bom e {q} com tom ruim.","{n} actualités sur {s} : {p} au ton positif, {q} au ton négatif.","Zu {s} gab es {n} Nachrichten: {p} positiv, {q} negativ."],
"inf.p.nNada":["No hubo noticias importantes de lo tuyo en los últimos días: lo que se movió vino sobre todo del mercado en general.","There was no major news on your holdings in recent days: the moves came mostly from the overall market.","Não houve notícias importantes do que é seu nos últimos dias: os movimentos vieram sobretudo do mercado.","Pas d’actualité importante sur vos placements ces derniers jours : les mouvements viennent surtout du marché.","Keine wichtigen Nachrichten zu deinen Werten in den letzten Tagen: Die Bewegungen kamen vor allem vom Markt."],
"inf.p.r1":["Tu mayor posición es {s}, con {x} de tu dinero, y tus {k} más grandes juntas suman {y}. Una forma de medir qué tan repartido está tu dinero es contar a cuántas «apuestas independientes» equivale: en tu caso, unas {n}. Con una sola, todo depende de una empresa; con diez o más, de muchas.","Your largest position is {s}, with {x} of your money, and your {k} largest together add up to {y}. One way to measure how spread out your money is: count how many “independent bets” it equals. In your case, about {n}. With one, everything depends on one company; with ten or more, on many.","Sua maior posição é {s}, com {x} do seu dinheiro, e as {k} maiores juntas somam {y}. Uma forma de medir a distribuição é contar a quantas «apostas independentes» equivale: no seu caso, umas {n}. Com uma, tudo depende de uma empresa; com dez ou mais, de muitas.","Votre plus grosse ligne est {s}, avec {x} de votre argent ; vos {k} plus grosses font {y}. On peut mesurer la répartition en « paris indépendants » : environ {n} chez vous. Avec un seul, tout dépend d’une entreprise ; avec dix ou plus, de beaucoup.","Deine größte Position ist {s} mit {x}, deine {k} größten zusammen {y}. Man kann die Streuung in „unabhängigen Wetten“ messen: bei dir etwa {n}. Mit einer hängt alles an einer Firma, mit zehn oder mehr an vielen."],
"inf.p.r2":["Por grupos, tu dinero está así: {l}.","By group, your money is split like this: {l}.","Por grupos, seu dinheiro está assim: {l}.","Par groupe, votre argent se répartit ainsi : {l}.","Nach Gruppen verteilt sich dein Geld so: {l}."],
"inf.p.r2b":["Pero los fondos amplios también tienen tecnología por dentro (cerca de un tercio del S&P 500): sumando eso, la tecnología pesa {x} de tu dinero, no solo {d}.","But broad funds also hold tech inside (about a third of the S&P 500): adding that, tech weighs {x} of your money, not just {d}.","Mas os fundos amplos também têm tecnologia por dentro (cerca de um terço do S&P 500): somando isso, tecnologia pesa {x}, não só {d}.","Mais les fonds larges contiennent aussi de la tech (environ un tiers du S&P 500) : au total, la tech pèse {x}, pas seulement {d}.","Breite Fonds enthalten aber auch Tech (etwa ein Drittel des S&P 500): Insgesamt wiegt Tech {x}, nicht nur {d}."],
"inf.p.r3":["Por país: {l}.","By country: {l}.","Por país: {l}.","Par pays : {l}.","Nach Land: {l}."],
"inf.p.usd":["{x} de tu dinero está en dólares.","{x} of your money is in dollars.","{x} do seu dinheiro está em dólares.","{x} de votre argent est en dollars.","{x} deines Geldes liegt in Dollar."],
"inf.p.fxUp":["En el último mes el dólar subió {x} frente al {c}: solo por eso, tu total en {c} creció, aunque tus inversiones no se movieran.","Over the last month the dollar rose {x} against the {c}: that alone made your total in {c} grow, even if your investments didn't move.","No último mês o dólar subiu {x} frente ao {c}: só por isso seu total em {c} cresceu.","Sur un mois, le dollar a pris {x} face au {c} : rien que pour cela, votre total en {c} a augmenté.","Im letzten Monat stieg der Dollar um {x} gegenüber dem {c}: Allein dadurch wuchs dein Gesamtwert in {c}."],
"inf.p.fxDn":["En el último mes el dólar bajó {x} frente al {c}: solo por eso, tu total en {c} se achicó, aunque tus inversiones no se movieran.","Over the last month the dollar fell {x} against the {c}: that alone shrank your total in {c}, even if your investments didn't move.","No último mês o dólar caiu {x} frente ao {c}: só por isso seu total em {c} diminuiu.","Sur un mois, le dollar a perdu {x} face au {c} : rien que pour cela, votre total en {c} a baissé.","Im letzten Monat fiel der Dollar um {x} gegenüber dem {c}: Allein dadurch sank dein Gesamtwert in {c}."],
"inf.p.corr":["La correlación mide si dos inversiones suben y bajan a la vez (1 = siempre juntas; 0 = sin relación). En tu cartera, la media es {c}.","Correlation measures whether two investments rise and fall together (1 = always together; 0 = unrelated). In your portfolio, the average is {c}.","A correlação mede se dois investimentos sobem e caem juntos (1 = sempre juntos; 0 = sem relação). Na sua carteira, a média é {c}.","La corrélation mesure si deux placements montent et baissent ensemble (1 = toujours ; 0 = aucun lien). Moyenne chez vous : {c}.","Die Korrelation misst, ob zwei Anlagen gemeinsam steigen und fallen (1 = immer; 0 = unabhängig). Bei dir im Schnitt {c}."],
"inf.p.corrHi":["Las que más se mueven juntas son {a} y {b} ({x}).","The two that move most together are {a} and {b} ({x}).","As que mais se movem juntas são {a} e {b} ({x}).","Les plus liées sont {a} et {b} ({x}).","Am stärksten gemeinsam bewegen sich {a} und {b} ({x})."],
"inf.p.corrLo":["La que más va por su cuenta es {s} ({x} con el resto).","The one that moves most on its own is {s} ({x} with the rest).","A que mais anda sozinha é {s} ({x} com o resto).","La plus indépendante est {s} ({x} avec le reste).","Am eigenständigsten ist {s} ({x} zum Rest)."],
"inf.p.vol":["En conjunto, tu cartera se mueve unos {v} al año (el S&P 500, {m}). En una semana mala, de las que pasan más o menos una vez cada 20, podría bajar cerca de {s} (unos {a}).","Overall your portfolio swings about {v} a year (the S&P 500, {m}). In a bad week, the kind that happens roughly once every 20, it could drop around {s} (about {a}).","No conjunto, sua carteira oscila uns {v} ao ano (o S&P 500, {m}). Numa semana ruim, das que acontecem cerca de uma vez a cada 20, poderia cair perto de {s} (uns {a}).","Globalement, votre portefeuille varie d’environ {v} par an (S&P 500 : {m}). Lors d’une mauvaise semaine, environ une sur 20, il pourrait baisser d’environ {s} (environ {a}).","Insgesamt schwankt dein Depot etwa {v} pro Jahr (S&P 500: {m}). In einer schlechten Woche, etwa einer von 20, könnte es rund {s} fallen (etwa {a})."],
"inf.p.rc":["Ojo: {s} es {w} de tu dinero, pero explica cerca de {r} de los sube y baja de tu cartera.","Note: {s} is {w} of your money but explains about {r} of your portfolio's ups and downs.","Atenção: {s} é {w} do seu dinheiro, mas explica cerca de {r} dos sobe e desce da carteira.","Attention : {s} pèse {w} de votre argent mais explique environ {r} des variations.","Achtung: {s} ist {w} deines Geldes, erklärt aber etwa {r} der Schwankungen."],
"inf.p.fuera":["{s} no tiene suficiente historia para estas cuentas.","{s} doesn't have enough history for these calculations.","{s} não tem histórico suficiente para estas contas.","{s} n’a pas assez d’historique pour ces calculs.","{s} hat nicht genug Historie für diese Rechnungen."],
"inf.p.cr":["Si lo que tienes hoy hubiera pasado por la {c}, habría caído {x} en su peor momento (el S&P 500 cayó {m}).","If what you own today had gone through the {c}, it would have fallen {x} at its worst point (the S&P 500 fell {m}).","Se o que você tem hoje tivesse passado pela {c}, teria caído {x} no pior momento (o S&P 500 caiu {m}).","Si vos placements actuels avaient traversé la {c}, ils auraient chuté de {x} au pire (S&P 500 : {m}).","Hätte dein heutiges Depot die {c} erlebt, wäre es im Tief um {x} gefallen (S&P 500: {m})."],
"inf.p.crBack":["Habría tardado unos {n} meses en volver al punto de partida.","It would have taken about {n} months to get back to where it started.","Teria levado uns {n} meses para voltar ao ponto de partida.","Il aurait fallu environ {n} mois pour revenir au départ.","Die Erholung hätte etwa {n} Monate gedauert."],
"inf.p.crNo":["En el periodo medido no alcanzó a volver al punto de partida.","Within the measured period it didn't get back to where it started.","No período medido não voltou ao ponto de partida.","Sur la période mesurée, il n’est pas revenu au départ.","Im Messzeitraum erholte es sich nicht vollständig."],
"inf.p.crMiss":["Ojo: es una cifra parcial. De {s} ({x} de tu cartera) no hay datos de esa época y queda fuera; la caída de todo junto podría ser otra.", "Note: this is a partial figure. There's no data for {s} ({x} of your portfolio) from back then, so it's left out; the drop for everything together could be different.", "Atenção: é um número parcial. Não há dados de {s} ({x} da carteira) dessa época e fica de fora; a queda de tudo junto poderia ser outra.", "Attention : chiffre partiel. Pas de données pour {s} ({x} du portefeuille) à cette époque, donc exclu ; la baisse de l’ensemble pourrait être différente.", "Achtung: Teilwert. Für {s} ({x} deines Depots) gibt es aus dieser Zeit keine Daten, daher fehlt es; der Rückgang des Ganzen könnte anders sein."],

"inf.p.esc":["De los golpes hipotéticos, el que más te dolería es «{e}»: tu total bajaría cerca de {x} (unos {v}).","Of the hypothetical shocks, the one that would hurt you most is “{e}”: your total would drop about {x} (around {v}).","Dos golpes hipotéticos, o que mais doeria é «{e}»: seu total cairia cerca de {x} (uns {v}).","Parmi les chocs hypothétiques, le plus douloureux serait « {e} » : votre total baisserait d’environ {x} (environ {v}).","Von den hypothetischen Schocks träfe dich „{e}“ am meisten: minus etwa {x} (rund {v})."],
"inf.p.escNota":["Son cuentas simples para entender tu riesgo, no predicciones: el futuro puede ser mejor o peor.","These are simple calculations to understand your risk, not predictions: the future can be better or worse.","São contas simples para entender seu risco, não previsões.","Ce sont des calculs simples pour comprendre votre risque, pas des prévisions.","Einfache Rechnungen zum Verständnis deines Risikos, keine Prognosen."],
"inf.v.ev":["{e} ({d}).","{e} ({d}).","{e} ({d}).","{e} ({d}).","{e} ({d})."],
"inf.v.top":["Las noticias de {s}, tu mayor posición: es lo que más mueve tu total.","News on {s}, your largest position: it's what moves your total most.","As notícias de {s}, sua maior posição: é o que mais mexe no seu total.","L’actualité de {s}, votre plus grosse ligne : c’est ce qui fait le plus bouger votre total.","Nachrichten zu {s}, deiner größten Position: Sie bewegt deinen Gesamtwert am meisten."],
"inf.v.tec":["Lo que digan las grandes tecnológicas sobre su gasto en inteligencia artificial.","What big tech says about its AI spending.","O que as grandes de tecnologia disserem sobre o gasto em IA.","Ce que disent les géants de la tech sur leurs dépenses en IA.","Was große Tech-Firmen über ihre KI-Ausgaben sagen."],
"inf.v.btc":["Si el dinero sigue entrando o saliendo de los fondos de bitcoin.","Whether money keeps flowing into or out of bitcoin funds.","Se o dinheiro continua entrando ou saindo dos fundos de bitcoin.","Si l’argent continue d’entrer ou de sortir des fonds bitcoin.","Ob Geld in Bitcoin-Fonds hinein- oder herausfließt."],
"inf.v.fx":["El dólar frente al {c}: también mueve tu total.","The dollar against the {c}: it moves your total too.","O dólar frente ao {c}: também mexe no seu total.","Le dollar face au {c} : il fait aussi bouger votre total.","Der Dollar gegenüber dem {c}: Er bewegt deinen Gesamtwert mit."],
"inf.p.fin":["Un informe es una foto de hoy: los números cambian cada semana. Lo que suele pesar más con los años es cuánto tiempo dejas invertido tu dinero y qué tan repartido está, no lo que pasa en una semana.","A report is a snapshot of today: the numbers change every week. What tends to matter most over the years is how long you stay invested and how spread out your money is, not what happens in one week.","Um relatório é uma foto de hoje: os números mudam toda semana. O que mais pesa com os anos é quanto tempo você fica investido e quão distribuído está seu dinheiro.","Un rapport est une photo d’aujourd’hui : les chiffres changent chaque semaine. Avec les années, comptent surtout la durée de placement et la répartition, pas une semaine.","Ein Bericht ist eine Momentaufnahme: Die Zahlen ändern sich jede Woche. Über Jahre zählen vor allem Anlagedauer und Streuung, nicht eine einzelne Woche."],
"inf.p.finMore":["Un informe es una foto de hoy: los números cambian cada semana. Como piensas seguir aportando, las caídas también cambian el precio al que compras; con los años suele pesar más la constancia y qué tan repartido está tu dinero que lo que pase en una semana.","A report is a snapshot of today: the numbers change every week. Since you plan to keep adding money, drops also change the price you buy at; over the years, consistency and how spread out your money is tend to matter more than any single week.","Um relatório é uma foto de hoje. Como você pretende continuar aportando, as quedas também mudam o preço de compra; com os anos, pesam mais a constância e a distribuição do que uma semana.","Un rapport est une photo d’aujourd’hui. Comme vous comptez continuer à investir, les baisses changent aussi votre prix d’achat ; avec les années, la régularité et la répartition comptent plus qu’une semaine.","Ein Bericht ist eine Momentaufnahme. Da du weiter einzahlen willst, ändern Rückgänge auch deinen Kaufpreis; über Jahre zählen Beständigkeit und Streuung mehr als eine Woche."],
"inf.a.desde":["La tienes desde el {d}.","You've had it since {d}.","Você tem desde {d}.","Vous l’avez depuis le {d}.","Du hast sie seit {d}."],
"inf.a.gan":["Vas ganando {x} ({v}).","You're up {x} ({v}).","Você ganha {x} ({v}).","Vous gagnez {x} ({v}).","Du liegst {x} im Plus ({v})."],
"inf.a.pier":["Vas perdiendo {x} ({v}).","You're down {x} ({v}).","Você perde {x} ({v}).","Vous perdez {x} ({v}).","Du liegst {x} im Minus ({v})."],
"inf.a.mes":["{x} en un mes","{x} over a month","{x} em um mês","{x} sur un mois","{x} in einem Monat"],
"inf.a.anio":["{x} en un año","{x} over a year","{x} em um ano","{x} sur un an","{x} in einem Jahr"],
"inf.a.per":["Su precio hizo {l}.","Its price did {l}.","O preço fez {l}.","Son cours a fait {l}.","Der Kurs: {l}."],
"inf.a.rng":["Hoy está en el {x} % de su rango del año (0 = el mínimo, 100 = el máximo).","Today it sits at {x}% of its yearly range (0 = the low, 100 = the high).","Hoje está em {x} % da faixa do ano (0 = mínimo, 100 = máximo).","Il est à {x} % de sa fourchette annuelle (0 = plus bas, 100 = plus haut).","Heute bei {x} % der Jahresspanne (0 = Tief, 100 = Hoch)."],
"inf.a.vol":["Suele moverse unos {x} al año.","It typically swings about {x} a year.","Costuma oscilar uns {x} ao ano.","Il varie d’environ {x} par an.","Sie schwankt etwa {x} pro Jahr."],
"inf.a.news":["Hubo {n} noticias analizadas; la más reciente: «{h}».","There were {n} analyzed stories; the latest: “{h}”.","Houve {n} notícias analisadas; a mais recente: «{h}».","{n} actualités analysées ; la dernière : « {h} ».","{n} analysierte Nachrichten; die neueste: „{h}“."],
"inf.a.ev":["Fecha clave: {e}, el {d}.","Key date: {e}, on {d}.","Data-chave: {e}, em {d}.","Date clé : {e}, le {d}.","Wichtiger Termin: {e}, am {d}."],
"inf.a.vg":["Qué vigilar:","What to watch:","O que acompanhar:","À surveiller :","Worauf achten:"],
"inf.sc.mkt":["La bolsa de EE. UU. cae 15 %","The US stock market falls 15%","A bolsa dos EUA cai 15 %","La Bourse américaine chute de 15 %","Die US-Börse fällt um 15 %"],
"inf.sc.tec":["La tecnología cae 20 %","Tech falls 20%","A tecnologia cai 20 %","La tech chute de 20 %","Tech fällt um 20 %"],
"inf.sc.top":["{s} cae 30 %","{s} falls 30%","{s} cai 30 %","{s} chute de 30 %","{s} fällt um 30 %"],
"inf.sc.btc":["Las criptomonedas caen 50 %","Crypto falls 50%","As criptos caem 50 %","Les cryptos chutent de 50 %","Krypto fällt um 50 %"],
"inf.sc.fx":["El dólar baja 10 % frente al {c}","The dollar falls 10% against the {c}","O dólar cai 10 % frente ao {c}","Le dollar perd 10 % face au {c}","Der Dollar fällt 10 % gegenüber dem {c}"],
"inf.sc.gold":["El oro cae 15 %","Gold falls 15%","O ouro cai 15 %","L’or chute de 15 %","Gold fällt um 15 %"],
"inf.sc.real":["con lo que tienes hoy","with what you own today","com o que você tem hoje","avec vos placements actuels","mit deinem heutigen Depot"],
"inf.sc.back":["volvió en ~{n} meses","recovered in ~{n} months","voltou em ~{n} meses","revenu en ~{n} mois","erholt in ~{n} Monaten"],
"inf.sc.noBack":["no volvió en el periodo","didn't recover in the period","não voltou no período","pas revenu sur la période","nicht erholt im Zeitraum"],
"inf.simular":["Probar otros escenarios en el simulador","Try other scenarios in the simulator","Testar outros cenários no simulador","Tester d’autres scénarios","Andere Szenarien im Simulator testen"],
"inf.ev.co":["Es de {s}, que es {w} de tu dinero: estos días suele moverse más de lo normal.","It's about {s}, which is {w} of your money: it usually moves more than normal around these days.","É da {s}, que é {w} do seu dinheiro: nesses dias costuma se mover mais.","Cela concerne {s}, soit {w} de votre argent : elle bouge souvent plus ces jours-là.","Es betrifft {s} ({w} deines Geldes): An solchen Tagen schwankt sie oft stärker."],
"inf.ev.men":["Toca a {s} ({w} de tu dinero): suele haber anuncios que mueven su precio.","It involves {s} ({w} of your money): there are often announcements that move its price.","Envolve {s} ({w} do seu dinheiro): costuma haver anúncios que mexem no preço.","Concerne {s} ({w} de votre argent) : des annonces font souvent bouger son cours.","Betrifft {s} ({w} deines Geldes): Oft gibt es kursbewegende Ankündigungen."],
"inf.ev.fed":["Las tasas de interés mueven sobre todo a la tecnología, la cripto y el oro: eso es cerca de {w} de tu dinero.","Interest rates mostly move tech, crypto and gold: that's about {w} of your money.","Os juros mexem sobretudo com tecnologia, cripto e ouro: cerca de {w} do seu dinheiro.","Les taux font surtout bouger la tech, la crypto et l’or : environ {w} de votre argent.","Zinsen bewegen vor allem Tech, Krypto und Gold: etwa {w} deines Geldes."],
"inf.ev.cpi":["Si la inflación sale alta, se espera que las tasas sigan altas; eso pesa sobre tecnología, cripto y oro (cerca de {w} de tu dinero).","If inflation comes in high, rates are expected to stay high; that weighs on tech, crypto and gold (about {w} of your money).","Se a inflação vier alta, espera-se juros altos por mais tempo; isso pesa sobre tecnologia, cripto e ouro (cerca de {w}).","Une inflation élevée laisse prévoir des taux élevés ; cela pèse sur la tech, la crypto et l’or (environ {w}).","Hohe Inflation spricht für hohe Zinsen; das belastet Tech, Krypto und Gold (etwa {w})."],
"inf.ev.jobs":["Un dato de empleo muy fuerte o muy débil cambia lo que se espera de las tasas de interés.","A very strong or very weak jobs number changes what's expected from interest rates.","Um dado de emprego muito forte ou fraco muda as expectativas de juros.","Un chiffre de l’emploi très fort ou très faible change les attentes sur les taux.","Sehr starke oder schwache Arbeitsmarktdaten ändern die Zinserwartungen."],
"inf.ev.closed":["Ese día no se puede comprar ni vender en la bolsa de EE. UU. (cripto sí opera).","That day you can't buy or sell on the US stock market (crypto still trades).","Nesse dia a bolsa dos EUA não opera (cripto sim).","Ce jour-là, la Bourse américaine est fermée (la crypto, non).","An dem Tag ist die US-Börse geschlossen (Krypto handelt weiter)."],
"inf.fNada":["No hay fechas importantes para lo tuyo en las próximas semanas.","No key dates for your holdings in the coming weeks.","Não há datas importantes para o que é seu nas próximas semanas.","Pas de date clé pour vos placements dans les prochaines semaines.","Keine wichtigen Termine für deine Werte in den nächsten Wochen."],
"inf.divs":["Dividendos (lo que reparten al año, aproximado): {l}.","Dividends (what they pay per year, approx.): {l}.","Dividendos (o que pagam por ano, aprox.): {l}.","Dividendes (versés par an, environ) : {l}.","Dividenden (pro Jahr, ca.): {l}."],
"inf.b.sect":["Por grupo","By group","Por grupo","Par groupe","Nach Gruppe"],
"inf.b.sectN":["Con lo que hay dentro de tus fondos, la tecnología llega a {x}.","Counting what's inside your funds, tech reaches {x}.","Com o que há dentro dos fundos, tecnologia chega a {x}.","Avec le contenu de vos fonds, la tech atteint {x}.","Mit Fondsinhalten erreicht Tech {x}."],
"inf.b.pais":["Por país","By country","Por país","Par pays","Nach Land"],
"inf.b.usd":["En dólares: {x}","In dollars: {x}","Em dólares: {x}","En dollars : {x}","In Dollar: {x}"],
"inf.b.fx":["dólar vs. {c} en un mes: {x}","dollar vs. {c} over a month: {x}","dólar vs. {c} em um mês: {x}","dollar/{c} sur un mois : {x}","Dollar zu {c} in einem Monat: {x}"],
"inf.b.risk":["Quién explica los sube y baja","What drives the ups and downs","Quem explica os sobe e desce","Qui explique les variations","Wer die Schwankungen erklärt"],
"inf.b.peso":["pesa {x}","weighs {x}","pesa {x}","pèse {x}","wiegt {x}"],
"inf.b.riskN":["En rojo: explica más movimiento del que pesa en tu dinero.","In red: it explains more movement than its share of your money.","Em vermelho: explica mais movimento do que pesa no seu dinheiro.","En rouge : explique plus de variations que son poids.","Rot: erklärt mehr Schwankung als ihr Anteil."],
"inf.b.corr":["Quiénes se mueven juntos","Who moves together","Quem se move junto","Qui bouge ensemble","Wer sich gemeinsam bewegt"],
"inf.b.corrN":["Correlación del último año: más oscuro = suben y bajan más a la vez.","Last-year correlation: darker = they rise and fall together more.","Correlação do último ano: mais escuro = sobem e caem mais juntos.","Corrélation sur un an : plus foncé = montent et baissent davantage ensemble.","Korrelation im letzten Jahr: dunkler = gemeinsamer."],
"inf.disc":["Informe calculado con tus datos y precios reales. Describe hechos, riesgos y escenarios; no es consejo de inversión ni dice qué comprar o vender. Tú decides.","Report calculated with your data and real prices. It describes facts, risks and scenarios; it's not investment advice and doesn't say what to buy or sell. You decide.","Relatório calculado com seus dados e preços reais. Descreve fatos, riscos e cenários; não é recomendação de investimento. Você decide.","Rapport calculé avec vos données et des prix réels. Il décrit faits, risques et scénarios ; ce n’est pas un conseil. Vous décidez.","Bericht aus deinen Daten und echten Kursen. Er beschreibt Fakten, Risiken und Szenarien; keine Anlageberatung. Du entscheidest."],
"inf.sd.t":["La semana, día a día","The week, day by day","A semana, dia a dia","La semaine, jour par jour","Die Woche, Tag für Tag"],
"inf.sd.calm":["Un día tranquilo para tu dinero.","A quiet day for your money.","Um dia tranquilo para seu dinheiro.","Une journée calme pour votre argent.","Ein ruhiger Tag für dein Geld."],
"inf.sd.mkt":["Se movió con todo el mercado; lo que más pesó fue {s} ({x}).","It moved with the whole market; {s} weighed most ({x}).","Moveu-se com todo o mercado; o que mais pesou foi {s} ({x}).","Avec tout le marché ; {s} a le plus pesé ({x}).","Mit dem ganzen Markt; am meisten wog {s} ({x})."],
"inf.sd.own":["El mercado fue por otro lado; lo tuyo lo movió sobre todo {s} ({x}).","The market went another way; yours was moved mostly by {s} ({x}).","O mercado foi para outro lado; o seu foi movido sobretudo por {s} ({x}).","Le marché allait ailleurs ; c’est surtout {s} ({x}) qui a bougé.","Der Markt lief anders; dein Depot bewegte vor allem {s} ({x})."],
"inf.sd.news":["Ese día salió: «{h}».","That day: “{h}”.","Nesse dia saiu: «{h}».","Ce jour-là : « {h} ».","An dem Tag: „{h}“."],
"inf.sw.t":["Cada inversión en la semana","Each investment this week","Cada investimento na semana","Chaque placement cette semaine","Jede Anlage diese Woche"],
"inf.sw.c":["{v} en la semana","{v} this week","{v} na semana","{v} cette semaine","{v} diese Woche"],
"inf.sw.n":["{n} noticias esta semana, sin análisis con IA.","{n} stories this week, without AI analysis.","{n} notícias nesta semana, sem análise com IA.","{n} actualités cette semaine, sans analyse IA.","{n} Nachrichten diese Woche, ohne KI-Analyse."],
"inf.sw.none":["Sin noticias esta semana.","No news this week.","Sem notícias nesta semana.","Pas d’actualité cette semaine.","Keine Nachrichten diese Woche."]
});
