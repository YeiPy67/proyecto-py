"use strict";
/* Proyecto Py — video "Cinco amigos" (37 s): Ana, Beto, Caro, Dani y Eli; 20 años, el mismo dinero, cinco formas de invertirlo.
   Se dibuja en un <canvas> a partir de data/cinco.json (S&P 500 real, con dividendos), así sirve en los 5 idiomas.
   draw(ctx,W,H,t,li,D) es puro: el mismo tiempo t da siempre el mismo cuadro (así también se exporta a MP4). */
const PyVideo=(()=>{
  const DUR=65;
  const TX={
    t1:["5 amigos. 20 años.","5 friends. 20 years.","5 amigos. 20 anos.","5 amis. 20 ans.","5 Freunde. 20 Jahre."],
    t2:["El mismo dinero.","The same money.","O mesmo dinheiro.","Le même argent.","Dasselbe Geld."],
    t3:["Cada uno pone {a} al año en las 500 empresas más grandes de EE. UU. (el S&P 500).","Each puts {a} a year into the 500 biggest US companies (the S&P 500).","Cada um coloca {a} por ano nas 500 maiores empresas dos EUA (o S&P 500).","Chacun place {a} par an dans les 500 plus grandes entreprises US (le S&P 500).","Jeder steckt {a} pro Jahr in die 500 größten US-Firmen (den S&P 500)."],
    i_perfect:["ve el futuro: cada año compra en el mes más barato.","sees the future: buys in the cheapest month every year.","vê o futuro: todo ano compra no mês mais barato.","voit l’avenir : achète chaque année au mois le moins cher.","sieht die Zukunft: kauft jedes Jahr im billigsten Monat."],
    i_now:["invierte todo apenas le llega, en enero.","invests it all as soon as it arrives, in January.","investe tudo assim que recebe, em janeiro.","investit tout dès réception, en janvier.","investiert alles sofort, im Januar."],
    i_monthly:["invierte un poco cada mes, sin mirar el precio.","invests a little every month, without looking at the price.","investe um pouco todo mês, sem olhar o preço.","investit un peu chaque mois, sans regarder le prix.","investiert jeden Monat etwas, ohne auf den Preis zu achten."],
    i_worst:["tiene mala suerte: compra siempre en el mes más caro.","is unlucky: always buys in the most expensive month.","tem azar: sempre compra no mês mais caro.","n’a pas de chance : achète toujours au mois le plus cher.","hat Pech: kauft immer im teuersten Monat."],
    i_cash:["espera el momento perfecto… y nunca invierte.","waits for the perfect moment… and never invests.","espera o momento perfeito… e nunca investe.","attend le moment parfait… et n’investit jamais.","wartet auf den perfekten Moment … und investiert nie."],
    c06:["¡Arrancan!","They’re off!","Largaram!","C’est parti !","Los geht’s!"],
    c08:["2008: gran crisis. La bolsa cae a la mitad.","2008: big crisis. The market falls by half.","2008: grande crise. A bolsa cai pela metade.","2008 : grande crise. La Bourse perd la moitié.","2008: große Krise. Die Börse halbiert sich."],
    c09:["Los que siguen comprando, compran barato.","Those who keep buying, buy cheap.","Quem continua comprando, compra barato.","Ceux qui continuent d’acheter achètent bon marché.","Wer weiterkauft, kauft billig."],
    c13:["Años tranquilos: el dinero crece solo.","Calm years: the money grows by itself.","Anos tranquilos: o dinheiro cresce sozinho.","Années calmes : l’argent grandit tout seul.","Ruhige Jahre: das Geld wächst von allein."],
    c20:["2020: covid. Cae fuerte… y vuelve.","2020: covid. A big drop… and back.","2020: covid. Cai forte… e volta.","2020 : covid. Forte chute… puis retour.","2020: Covid. Tiefer Fall … und zurück."],
    c24:["Hoy","Today","Hoje","Aujourd’hui","Heute"],
    r1:["Cada uno puso {a}. Hoy tienen:","Each put in {a}. Today they have:","Cada um colocou {a}. Hoje têm:","Chacun a mis {a}. Aujourd’hui :","Jeder zahlte {a} ein. Heute haben sie:"],
    r2:["Dani, con la peor suerte, tiene 4 veces más que Eli.","Dani, the unluckiest, has 4 times more than Eli.","Dani, com o pior azar, tem 4 vezes mais que Eli.","Dani, le moins chanceux, a 4 fois plus qu’Eli.","Dani, der größte Pechvogel, hat 4-mal mehr als Eli."],
    l1:["Adivinar el momento casi no importa.","Timing the market barely matters.","Acertar o momento quase não importa.","Deviner le bon moment compte à peine.","Den Zeitpunkt zu erraten zählt kaum."],
    l2:["Empezar, sí.","Starting does.","Começar, sim.","Commencer, si.","Anfangen schon."],
    foot:["Datos reales del S&P 500 con dividendos, 2006–2025. El pasado no garantiza el futuro. No es consejo de inversión.","Real S&P 500 data with dividends, 2006–2025. The past doesn’t guarantee the future. Not investment advice.","Dados reais do S&P 500 com dividendos, 2006–2025. O passado não garante o futuro. Não é recomendação.","Données réelles du S&P 500, dividendes inclus, 2006–2025. Le passé ne garantit pas l’avenir. Pas un conseil.","Echte S&P-500-Daten inkl. Dividenden, 2006–2025. Vergangenheit garantiert nichts. Keine Anlageberatung."],
    play:["Reproducir","Play","Reproduzir","Lire","Abspielen"],pause:["Pausa","Pause","Pausar","Pause","Pause"],again:["Ver otra vez","Watch again","Ver de novo","Revoir","Nochmal"],close:["Cerrar","Close","Fechar","Fermer","Schließen"]};
  // Los cinco amigos: clave en los datos, nombre, símbolo en la camiseta, color
  const P=[["perfect","Ana","∞","#30d158"],["now","Beto","1","#ffffff"],["monthly","Caro","∑","#bdbdbd"],["worst","Dani","∂","#ff3b30"],["cash","Eli","0","#6b6b6b"]];
  const LOC=["es-ES","en-US","pt-BR","fr-FR","de-DE"];
  const tx=(k,li,v={})=>TX[k][li].replace(/\{(\w)\}/g,(_,x)=>v[x]??"");
  const usd=(v,li)=>new Intl.NumberFormat(LOC[li],{style:"currency",currency:"USD",maximumFractionDigits:0,useGrouping:"always"}).format(v);
  const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,eo=x=>1-Math.pow(1-x,3);
  const ph=(t,a,b)=>cl((t-a)/(b-a));
  const back=x=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
  const F={d:'"Inter Tight",system-ui,sans-serif',b:'Inter,system-ui,sans-serif',m:'"IBM Plex Mono",ui-monospace,monospace',x:'"STIX Two Text",Georgia,serif'};
  const SY="∑π∞√∫Δφλ≈±∂θ";
  const scr=(s,k,seed)=>{if(k>=1)return s;let n=0,out="";const ch=[...s],dg=ch.filter(c=>/\d/.test(c)).length||1;
    for(const c of ch){if(/\d/.test(c)){n++;out+=k>=n/dg?c:SY[(Math.floor(k*24)+n*7+seed)%SY.length]}else out+=c}return out};
  function wrap(ctx,text,maxW){const words=text.split(" "),lines=[];let cur="";for(const w of words){const tt=cur?cur+" "+w:w;if(ctx.measureText(tt).width>maxW&&cur){lines.push(cur);cur=w}else cur=tt}if(cur)lines.push(cur);return lines}
  function para(ctx,text,x,y,maxW,lh,align="center"){ctx.textAlign=align;const ls=wrap(ctx,text,maxW);ls.forEach((l,i)=>ctx.fillText(l,x,y+i*lh));return ls.length*lh}
  function fade(ctx,a,fn){if(a<=0)return;ctx.save();ctx.globalAlpha*=a;fn();ctx.restore()}
  function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}

  // La carrera va más lenta en las crisis (2008 y 2020) para que se alcance a ver qué pasó
  const CUM=new WeakMap();
  function cum(D){let c=CUM.get(D);if(!c){const w=D.meses.map(m=>(m>="2008-06"&&m<="2009-06")||(m>="2020-01"&&m<="2020-08")?2.6:1);let a=0;c=w.map(v=>a+=v).map(v=>v/a);CUM.set(D,c)}return c}
  function warp(D,x){const c=cum(D);let lo=0,hi=c.length-1;while(lo<hi){const md=(lo+hi)>>1;if(c[md]<x)lo=md+1;else hi=md}return lo}
  const R0=18.5,R1=52; // segundos de la carrera
  // Escala de la pista: el que va primero llega al final de la pista; en las caídas todos retroceden
  const RMX=new WeakMap();
  const scaleAt=(D,mi)=>{let a=RMX.get(D);if(!a){let m=D.anual*D.anios;a=D.meses.map((_,j)=>m=Math.max(m,...P.map(p=>D.p[p[0]][j])));RMX.set(D,a)}return a[mi]};
  const monthAt=(D,t)=>t<=R0?0:t>=R1?D.meses.length-1:warp(D,(t-R0)/(R1-R0));
  const monthF=(D,t)=>{if(t<=R0)return 0;const n=D.meses.length-1;if(t>=R1)return n;const c=cum(D),x=(t-R0)/(R1-R0),i=warp(D,x);if(i<=0)return 0;return i-1+cl((x-c[i-1])/((c[i]-c[i-1])||1))};
  const SMO=new WeakMap();
  const smooth=(D,k)=>{let m=SMO.get(D);if(!m){m={};SMO.set(D,m)}if(!m[k]){const a=D.p[k],n=a.length;m[k]=a.map((_,i)=>{const r=Math.min(2,i,n-1-i);let s2=0;for(let j=i-r;j<=i+r;j++)s2+=a[j];return s2/(2*r+1)})}return m[k]};
  const lerpA=(a,f)=>{const i=Math.floor(f),j=Math.min(a.length-1,i+1);return a[i]+(a[j]-a[i])*(f-i)};
  const wealthF=(D,k,t)=>t<=R0?0:lerpA(smooth(D,k),monthF(D,t));
  const scaleF=(D,t)=>{const f=monthF(D,t);let a=RMX.get(D);if(!a){let m=D.anual*D.anios;a=D.meses.map((_,j)=>m=Math.max(m,...P.map(p=>smooth(D,p[0])[j])));RMX.set(D,a)}return lerpA(a,f)};
  const timeOf=(D,mi)=>R0+cum(D)[mi]*(R1-R0);
  const wealth=(D,k,t)=>{const mi=monthAt(D,t);return t<=R0?0:D.p[k][mi]};

  // Un personaje: cabeza, cuerpo con su símbolo y piernas que corren
  function fig(ctx,x,y,s,col,sym,run,mood,pop){if(pop<=0)return;ctx.save();ctx.translate(x,y);ctx.scale(pop,pop);
    const sw=Math.sin(run)*.55,bob=Math.abs(Math.cos(run))*s*.05*(run?1:0);ctx.translate(0,-bob);
    ctx.strokeStyle="#e8e8e8";ctx.lineWidth=s*.11;ctx.lineCap="round";
    [sw,-sw].forEach(a=>{ctx.beginPath();ctx.moveTo(0,-s*.42);ctx.lineTo(Math.sin(a)*s*.42,-s*.42+Math.cos(a)*s*.42);ctx.stroke()});
    ctx.fillStyle=col;rr(ctx,-s*.3,-s*1.08,s*.6,s*.7,s*.16);ctx.fill();
    ctx.fillStyle=col==="#6b6b6b"||col==="#ff3b30"?"#fff":"#000";ctx.font=`600 ${s*.38}px ${F.x}`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(sym,0,-s*.72);
    ctx.fillStyle="#f2f2f2";ctx.beginPath();ctx.arc(0,-s*1.33,s*.25,0,7);ctx.fill();
    ctx.fillStyle="#000";[-1,1].forEach(d=>{ctx.beginPath();ctx.arc(d*s*.09+s*.03,-s*1.37,s*.033,0,7);ctx.fill()});
    ctx.strokeStyle="#000";ctx.lineWidth=s*.04;ctx.beginPath();if(mood<0)ctx.arc(s*.03,-s*1.2,s*.08,1.15*Math.PI,1.85*Math.PI);else ctx.arc(s*.03,-s*1.3,s*.09,.15*Math.PI,.85*Math.PI);ctx.stroke();
    ctx.restore();ctx.textBaseline="alphabetic"}

  function draw(ctx,W,H,t,li,D){
    const port=H>W*.85,u=Math.min(W,H)/100,last=D.meses.length-1,maxW=t>=R1?Math.max(...P.map(p=>D.p[p[0]][last])):scaleF(D,t);
    ctx.fillStyle="#000";ctx.fillRect(0,0,W,H);
    const top=port?H*.2:H*.24,bot=port?H*.9:H*.95,lh=(bot-top)/5,s=Math.min(lh*.46,port?W*.13:W*.065);
    const x0=port?W*.1:W*.07,x1=port?W*.58:W*.68;
    const dimRace=eo(ph(t,59.6,60.4))*.96;
    // Carriles, personajes, montos
    ctx.save();ctx.globalAlpha=1-dimRace*.85;
    P.forEach(([k,name,sym,col],i)=>{const pop=back(ph(t,.5+i*.18,1.1+i*.18)),y=top+lh*(i+.82);if(pop<=0)return;
      ctx.strokeStyle="#222";ctx.lineWidth=Math.max(1,u*.2);ctx.setLineDash([u*.8,u*.8]);ctx.beginPath();ctx.moveTo(x0-s*.5,y);ctx.lineTo(W-u*3,y);ctx.stroke();ctx.setLineDash([]);
      const w=t>=R1?D.p[k][last]:wealthF(D,k,t),x=x0+(x1-x0)*w/maxW,prev=wealthF(D,k,t-1.2),vel=t>R0+1.2&&t<R1?(w-prev):0;
      const running=t>R0&&t<R1?t*(k==="cash"?3.5:8):0;
      const hi=t>=6&&t<18.5?(Math.floor((t-6)/2.5)===i?1:.35):1;
      ctx.save();ctx.globalAlpha*=hi;fig(ctx,x,y,s,col,sym,running,vel<0?-1:1,cl(pop,0,1.2));
      // nombre debajo
      ctx.fillStyle=col==="#6b6b6b"?"#9a9a9a":col;ctx.font=`700 ${Math.max(s*.3,u*(port?2.7:2))}px ${F.d}`;ctx.textAlign="center";ctx.fillText(name,x,y+s*.3+u*(port?2.4:1.8));
      // dinero encima de la cabeza (aparece al arrancar)
      if(t>R0-.2){const a=ph(t,R0-.2,R0+.6),big=ph(t,52,53.2),fs=Math.max(s*.34,u*(port?3:2.2))*(1+big*.4);ctx.font=`600 ${fs}px ${F.m}`;ctx.fillStyle="#fff";ctx.globalAlpha*=a;
        const v=t>=R1?D.p[k][last]:w,txt=usd(v,li);ctx.textAlign="left";ctx.fillText(t>=52?scr(txt,ph(t,52,53.8),i):txt,x+s*.5,y-s*.58)}
      // compras: una moneda que sube
      if(k!=="monthly"&&k!=="cash"&&t>R0&&t<R1)(D.compras[k]||[]).forEach(m=>{const mi2=D.meses.indexOf(m);if(mi2<0)return;const tm=timeOf(D,mi2),e=ph(t,tm,tm+.7);if(e<=0||e>=1)return;
        const xx=x0+(x1-x0)*wealthF(D,k,tm)/scaleF(D,tm);ctx.save();ctx.globalAlpha*=1-e;ctx.fillStyle="#ffd60a";ctx.beginPath();ctx.arc(xx+s*.3,y-s*1.6-e*s*.9,s*.13,0,7);ctx.fill();ctx.fillStyle="#000";ctx.font=`700 ${s*.16}px ${F.b}`;ctx.textAlign="center";ctx.fillText("$",xx+s*.3,y-s*1.55-e*s*.9);ctx.restore()});
      ctx.restore()});
    ctx.restore();
    const cx=W/2,mw=W*(port?.86:.8);
    // 0–4 s: título
    fade(ctx,1-ph(t,5.4,6),()=>{ctx.fillStyle="#fff";ctx.font=`800 ${u*(port?7:6)}px ${F.d}`;ctx.textAlign="center";ctx.globalAlpha*=eo(ph(t,.1,.6));ctx.fillText(tx("t1",li),cx,top*.42);
      fade(ctx,eo(ph(t,1.2,1.8)),()=>{ctx.fillStyle="#30d158";ctx.fillText(tx("t2",li),cx,top*.42+u*(port?8:7))});
      fade(ctx,eo(ph(t,2.6,3.2)),()=>{ctx.fillStyle="#bdbdbd";ctx.font=`500 ${u*(port?3.2:2.8)}px ${F.b}`;para(ctx,tx("t3",li,{a:usd(D.anual,li)}),cx,top*.42+u*(port?13.5:11),mw,u*(port?4.2:3.6))})});
    // 4–11 s: quién es quién (texto en su carril)
    if(t>=6&&t<18.7){const i=cl(Math.floor((t-6)/2.5),0,4),[k,name,,col]=P[i],y=top+lh*(i+.82),a=eo(ph(t,6+i*2.5,6.5+i*2.5))*(1-ph(t,18.1,18.5));
      fade(ctx,a,()=>{const tx0=x0+s*.9,maxw=W-tx0-u*3;ctx.font=`700 ${u*(port?4:3.4)}px ${F.d}`;ctx.fillStyle=col==="#6b6b6b"?"#bbb":col;ctx.textAlign="left";ctx.fillText(name,tx0,y-s*.95);
        ctx.fillStyle="#fff";ctx.font=`500 ${u*(port?3.3:2.9)}px ${F.b}`;para(ctx,tx("i_"+k,li),tx0,y-s*.95+u*(port?4.6:4),maxw,u*(port?4.2:3.6),"left")});
      fade(ctx,1-ph(t,18.1,18.5),()=>{ctx.fillStyle="#8a8a8a";ctx.font=`500 ${u*(port?3:2.6)}px ${F.b}`;para(ctx,tx("t3",li,{a:usd(D.anual,li)}).split("(")[0].trim(),cx,top*.42,mw,u*(port?4:3.4))})}
    // 11–27 s: año grande y lo que pasa
    if(t>=R0-.3&&t<R1+1){const a=ph(t,R0-.3,R0+.2)*(1-ph(t,R1+.4,R1+1)),m=D.meses[monthAt(D,t)];
      fade(ctx,a,()=>{ctx.fillStyle="#fff";ctx.font=`800 ${u*(port?10:9)}px ${F.d}`;ctx.textAlign="left";ctx.fillText(m.slice(0,4),u*(port?5:4),top*.52);
        const caps=[["c06",R0,R0+2.6],["c08",timeOf(D,D.meses.indexOf("2008-09")),timeOf(D,D.meses.indexOf("2009-02"))],["c09",timeOf(D,D.meses.indexOf("2009-02")),timeOf(D,D.meses.indexOf("2010-06"))],["c13",timeOf(D,D.meses.indexOf("2013-01")),timeOf(D,D.meses.indexOf("2017-06"))],["c20",timeOf(D,D.meses.indexOf("2020-02")),timeOf(D,D.meses.indexOf("2020-11"))],["c24",timeOf(D,D.meses.indexOf("2025-01")),R1+1]];
        caps.forEach(([k,a0,a1])=>{const e=ph(t,a0,a0+.3)*(1-ph(t,a1-.3,a1));if(e<=0)return;fade(ctx,e,()=>{ctx.fillStyle=k==="c08"||k==="c20"?"#ff3b30":"#bdbdbd";ctx.font=`600 ${u*(port?3.4:3)}px ${F.b}`;
          para(ctx,tx(k,li),u*(port?5:4),top*.52+u*(port?5.6:5),W*(port?.9:.7),u*(port?4.2:3.6),"left")})})})}
    // 27–33 s: resultados
    fade(ctx,ph(t,52.4,53)*(1-dimRace),()=>{ctx.fillStyle="#fff";ctx.font=`700 ${u*(port?4:3.6)}px ${F.d}`;para(ctx,tx("r1",li,{a:usd(D.anual*D.anios,li)}),u*(port?5:4),top*.42,W*.9,u*(port?4.8:4.2),"left");
      fade(ctx,eo(ph(t,55.5,56)),()=>{ctx.fillStyle="#ff3b30";ctx.font=`600 ${u*(port?3.3:3)}px ${F.b}`;para(ctx,tx("r2",li),u*(port?5:4),top*.42+u*(port?6:5.4),W*.9,u*(port?4.2:3.6),"left")})});
    // 33–37 s: la lección
    fade(ctx,dimRace,()=>{ctx.textAlign="center";ctx.fillStyle="#fff";ctx.font=`800 ${u*(port?6.2:5.4)}px ${F.d}`;const h=para(ctx,tx("l1",li),cx,H*.42,mw,u*(port?7.4:6.4));
      fade(ctx,eo(ph(t,61.2,61.8)),()=>{ctx.fillStyle="#30d158";ctx.fillText(tx("l2",li),cx,H*.42+h+u*2)});
      fade(ctx,eo(ph(t,62.2,62.8)),()=>{ctx.fillStyle="#7a7a7a";ctx.font=`400 ${u*(port?2.6:2.2)}px ${F.b}`;para(ctx,tx("foot",li),cx,H*.84,mw,u*(port?3.6:3))})});
    // marca π
    ctx.globalAlpha=1;ctx.fillStyle="#fff";ctx.font=`italic 600 ${u*(port?4.4:3.4)}px ${F.x}`;ctx.textAlign="right";ctx.fillText("π",W-u*(port?6:4.4),port?u*9:u*6.4);ctx.fillStyle="#ff3b30";ctx.beginPath();ctx.arc(W-u*(port?4.8:3.5),port?u*8.6:u*6.1,u*.7,0,7);ctx.fill();
  }

  let DATA=null;const FONTS=['800 20px "Inter Tight"','700 20px "Inter Tight"','400 20px Inter','500 20px Inter','600 20px Inter','500 20px "IBM Plex Mono"','600 20px "IBM Plex Mono"','italic 600 20px "STIX Two Text"'];
  const load=()=>DATA?Promise.resolve(DATA):Promise.all([fetch("data/cinco.json",{cache:"no-cache"}).then(r=>r.json()),...FONTS.map(f=>document.fonts?.load(f,"0123456789 Aa∑∞∂").catch(()=>null))]).then(([d])=>DATA=d);
  const li=()=>Math.max(0,["es","en","pt","fr","de"].indexOf(typeof LANG!=="undefined"?LANG:"es"));
  /* Reproductor: lo pone dentro de `box`. Devuelve {stop}. onEnd se llama al terminar. */
  function mount(box,{onEnd,autoplay=true,at=0}={}){
    const wrap=document.createElement("div");wrap.className="vid";const cv=document.createElement("canvas");cv.setAttribute("role","img");cv.setAttribute("aria-label",TX.t1[li()]+" "+TX.t2[li()]);
    const bar=document.createElement("div");bar.className="vid-bar";const pp=document.createElement("button");pp.type="button";pp.className="vid-pp";
    const prog=document.createElement("div");prog.className="vid-prog";const fill=document.createElement("i");prog.append(fill);bar.append(pp,prog);wrap.append(cv,bar);box.append(wrap);
    let t=0,playing=false,last=0,raf=0,ended=false;const ctx=cv.getContext("2d");
    const size=()=>{const r=wrap.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.round(r.width*dpr);cv.height=Math.round(cv.clientHeight*dpr)};
    const paint=()=>{if(!DATA)return;if(!cv.width)size();draw(ctx,cv.width,cv.height,t,li(),DATA);fill.style.width=(t/DUR*100)+"%";
      pp.innerHTML=playing?'<svg viewBox="0 0 24 24"><path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';pp.setAttribute("aria-label",TX[playing?"pause":ended?"again":"play"][li()])};
    const loop=now=>{if(!playing)return;if(!wrap.isConnected){playing=false;ro.disconnect();return}t=Math.min(DUR,t+(now-last)/1000);last=now;paint();if(t>=DUR){playing=false;ended=true;paint();onEnd&&onEnd();return}raf=requestAnimationFrame(loop)};
    const play=()=>{if(ended){t=0;ended=false}playing=true;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)};
    const pause=()=>{playing=false;cancelAnimationFrame(raf);paint()};
    pp.onclick=()=>playing?pause():play();cv.onclick=()=>playing?pause():play();
    prog.onclick=e=>{const r=prog.getBoundingClientRect();t=cl((e.clientX-r.left)/r.width)*DUR;ended=false;paint()};
    const ro=new ResizeObserver(()=>{size();paint()});ro.observe(wrap);
    const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
    load().then(()=>{size();if(autoplay&&!rm)play();else{t=at||(rm?57:0);paint()}});
    return{stop(){playing=false;cancelAnimationFrame(raf);ro.disconnect()},seek(s){t=s;paint()},wrap}}
  /* Pantalla completa, para verlo desde Aprende o Inicio */
  function open(at){const o=document.createElement("div");o.className="vid-full";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");
    const x=document.createElement("button");x.type="button";x.className="vid-x";x.textContent="✕";x.setAttribute("aria-label",TX.close[li()]);o.append(x);document.body.append(o);
    const p=mount(o,at!=null?{autoplay:false,at}:{onEnd:()=>{try{store.set("vidSeen",true)}catch(e){}}});const close=()=>{p.stop();o.remove();removeEventListener("keydown",k)},k=e=>{if(e.key==="Escape")close();if(e.key===" "){e.preventDefault();p.wrap.querySelector(".vid-pp").click()}};x.onclick=close;addEventListener("keydown",k)}
  /* Miniatura quieta (un cuadro de la carrera) para las tarjetas */
  function thumb(cv,at=40){load().then(()=>{const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.max(300,r.width*dpr);cv.height=Math.max(160,r.height*dpr);draw(cv.getContext("2d"),cv.width,cv.height,at,li(),DATA)})}
  return{draw,mount,open,load,thumb,DUR,TX}
})();
window.PyVideo=PyVideo; /* visible como window.PyVideo para los demás módulos */
