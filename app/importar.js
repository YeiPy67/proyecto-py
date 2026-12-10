"use strict";
/* Proyecto Py — cargar lo que tienes: pantallazos (lectura de texto en el navegador), voz o texto.
   Todo gratis y en el aparato. Más adelante se puede cambiar el analizador por uno con IA (config ia_importar). */

const PyParse=(()=>{
  const ALIAS={VOO:["voo","vanguard s&p 500 etf","vanguard s&p 500","s&p 500","s&p500","sp500","sp 500","vanguard s&p"],QQQ:["qqq","nasdaq 100","nasdaq-100"],VT:["vanguard total world"],SCHD:["schd","schwab dividend"],GLD:["spdr gold"],
    ANT:["anthropic"],NVDA:["nvidia","nvda"],GOOGL:["alphabet","google","googl","alphabet inc. class a","clase a","class a"],GOOG:["goog","alphabet inc. class c","clase c","class c"],META:["meta platforms","meta","facebook"],AAPL:["apple","aapl"],MSFT:["microsoft","msft"],AMZN:["amazon","amzn"],
    TSLA:["tesla","tsla"],NFLX:["netflix","nflx"],AMD:["advanced micro devices","amd"],AVGO:["broadcom","avgo"],TSM:["tsmc","taiwan semiconductor"],ASML:["asml"],PLTR:["palantir","pltr"],
    JPM:["jpmorgan","jp morgan","jpm"],V:["visa inc","visa"],KO:["coca-cola","coca cola","cocacola"],MELI:["mercadolibre","mercado libre","meli"],NU:["nubank","nu holdings"],EC:["ecopetrol"],CIB:["bancolombia"],
    "BTC-USD":["bitcoin","btc","btcusd","btc-usd","xbt"],"ETH-USD":["ethereum","ether","eth","ethusd","eth-usd"],"SOL-USD":["solana","solusd"],
    SPY:["spy","spdr s&p"],IVV:["ivv","ishares core s&p"],VTI:["vti","total stock market"],VEA:["vea","developed markets"],VWO:["vwo","emerging markets"],IWM:["iwm","russell 2000"],DIA:["dow jones industrial","spdr dow"],ARKK:["arkk","ark innovation"],IBIT:["ibit","ishares bitcoin"],
    ORCL:["oracle","orcl"],CRM:["salesforce","crm"],ADBE:["adobe","adbe"],INTC:["intel","intc"],UBER:["uber"],ABNB:["airbnb","abnb"],SHOP:["shopify"],SPOT:["spotify"],PYPL:["paypal","pypl"],BABA:["alibaba","baba"],COIN:["coinbase"],HOOD:["robinhood markets"],MSTR:["microstrategy","mstr","strategy inc"],
    "BRK-B":["berkshire","brk.b","brk-b","brk b"],MA:["mastercard"],BAC:["bank of america"],GS:["goldman sachs","goldman"],
    WMT:["walmart","wmt"],COST:["costco"],MCD:["mcdonald's","mcdonalds","mcdonald"],PEP:["pepsico","pepsi"],PG:["procter & gamble","procter and gamble","procter"],JNJ:["johnson & johnson","johnson and johnson","jnj"],LLY:["eli lilly","lilly"],UNH:["unitedhealth","unh"],DIS:["disney","walt disney"],NKE:["nike","nke"],SBUX:["starbucks","sbux"],BA:["boeing"],XOM:["exxon","exxonmobil","xom"],CVX:["chevron","cvx"],
    PBR:["petrobras"],VALE:["vale s.a","vale sa"],ITUB:["itau","itub"],GGAL:["galicia","ggal"],YPF:["ypf"],
    "XRP-USD":["xrp","ripple"],"DOGE-USD":["dogecoin","doge"],"ADA-USD":["cardano"],"BNB-USD":["bnb","binance coin"]};
  const UPPER={MA:"MA",BA:"BA",PG:"PG",GS:"GS",DIS:"DIS",COST:"COST",SHOP:"SHOP",SPOT:"SPOT",HOOD:"HOOD",COIN:"COIN",VALE:"VALE",ADA:"ADA-USD",DIA:"DIA",BAC:"BAC",CRM:"CRM",ANT:"ANT",NU:"NU",EC:"EC",CIB:"CIB",KO:"KO",V:"V",VT:"VT",SOL:"SOL-USD",TSM:"TSM",GLD:"GLD",GOLD:"GLD"};
  const APPS=["hapi","trii","etoro","interactive brokers","ibkr","robinhood","binance","nubank","bancolombia","lulo","revolut","degiro","trade republic","xtb","gbm","bitso","mercado pago","schwab","fidelity","webull","coinbase","kraken","tyba","flink"];
  const NICE={ibkr:"Interactive Brokers",gbm:"GBM",xtb:"XTB",etoro:"eToro"};
  const CONN=/\s(?:y|and|e|et|und|plus)\s|[;\n]|,\s/;
  const UNITS=/^\s*(acciones?|accion|shares?|stocks?|acoes|acao|actions?|aktien?|unidades?|units?|titulos?|participaciones|cuotas?|coins?|monedas?|tokens?|btc|eth|sol)\b/;
  const UNITS_BEFORE=/(acciones|cantidad|unidades|shares|quantity|qty|titulos|participaciones|cuotas|aktien|anzahl|quantite|quantidade|acoes)\s*:?\s*$/;
  const LOCAL_AFTER=/^\s*(mil\s+)?(pesos?|cop|mxn|clp|ars|pen|soles?|bolivianos?|lucas?|barras?)\b/;
  const MONEY_AFTER=/^\s*(usd|us\$|u\$s|dolares?|dollars?|dolar|dollar|euros?|eur|reais|reales)\b/;
  const MONEY_BEFORE=/(\$|(?<![\/a-z])usd|us\$|u\$s|€)[ \t]*$/;
  const PRICE_BEFORE=/(\ba|\bat|\bpor|@|precio( promedio)?|price|average|avg|costo|cost|preco( medio)?|prix|preis|kurs|compre a|bought at|cada una a)\s*(de\s*)?\$?\s*$/;
  const HALF=/\b(media|medio|half|meia|meio|demi|demie|halbe?)\s+(accion|acciones|share|acao|action|aktie|unidad|bitcoin|btc)/;
  const ONE=/\b(una|un|one|uma|um|une|eine?)\s+(accion|share|acao|action|aktie|unidad)\b/;
  const strip=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"");
  const isW=c=>!!c&&/[a-z0-9]/i.test(c);
  /* Números en cualquier formato: 1,234.56 · 1.234,56 · 0,5 · 1.500 (mil quinientos) · 0.512 */
  function num(str){let s=str.replace(/\s/g,"").replace(/[.,]+$/,"");const c=s.lastIndexOf(","),d=s.lastIndexOf(".");
    const thousands=(sep)=>{const p=s.split(sep);return p.length>2||(p[1].length===3&&p[0]!=="0"&&p[0].length<=3)};
    if(c>=0&&d>=0)s=c>d?s.replace(/\./g,"").replace(",","."):s.replace(/,/g,"");
    else if(c>=0)s=thousands(",")?s.replace(/,/g,""):s.replace(",",".");
    else if(d>=0&&thousands("."))s=s.replace(/\./g,"");
    const v=parseFloat(s);return isFinite(v)?v:null}
  function mentions(low,up){const out=[];
    for(const [s,al] of Object.entries(ALIAS))for(const a of al){let i=low.indexOf(a);while(i>=0){if(!isW(low[i-1])&&!isW(low[i+a.length]))out.push({i,end:i+a.length,s,len:a.length});i=low.indexOf(a,i+1)}}
    const re=/\b([A-Z]{1,5}(?:\.[A-B])?)\b/g;let m;while((m=re.exec(up))){const s=UPPER[m[1]]||window.PyMkt?.ticker(m[1]);if(s)out.push({i:m.index,end:m.index+m[1].length,s,len:m[1].length})}
    out.sort((a,b)=>a.i-b.i||b.len-a.len);const res=[];for(const x of out){if(x.len<=5&&/\d[ \t]*$/.test(low.slice(Math.max(0,x.i-3),x.i))&&res.length&&res.at(-1).s===x.s)continue;const last=res.at(-1);if(last&&x.i<last.end)continue;if(last&&last.s===x.s&&x.i-last.end<40&&!/\d/.test(low.slice(last.end,x.i))){last.end=x.end;continue}res.push(x)}
    return res}
  function account(ctx){for(const a of APPS){const i=ctx.indexOf(a);if(i>=0&&!isW(ctx[i-1])&&!isW(ctx[i+a.length]))return NICE[a]||a.replace(/\b\w/g,c=>c.toUpperCase())}return""}
  function numbers(ctx){const out=[],re=/[+-]?\$?\s?\d[\d.,]*/g;let m;
    while((m=re.exec(ctx))){const raw=m[0].replace(/^[+\-$\s]+/,"");let v=num(raw);if(v==null)continue;
      const before=ctx.slice(Math.max(0,m.index-24),m.index+(m[0].indexOf("$")>=0?m[0].indexOf("$")+1:0)),after=ctx.slice(m.index+m[0].length,m.index+m[0].length+22);
      if(/^\s*%/.test(after)||/[+\-]$/.test(ctx.slice(m.index-1,m.index))&&/^\s*%?/.test(after)&&/^[+-]/.test(m[0]))continue;
      if(/^\s*(dias?|days?|años?|anos|years?|meses|months?|h\b|min)/.test(after))continue;
      const dec=(raw.match(/[.,](\d+)$/)||[])[1]||"";
      let kind="";let lc=null;if(LOCAL_AFTER.test(after)){kind="lmoney";if(/^\s*mil\b/.test(after))v*=1000;const w=(after.match(LOCAL_AFTER)[2]||"").toUpperCase();lc=/^(COP|MXN|CLP|ARS|PEN)$/.test(w)?w:/^SOL/.test(w)?"PEN":(typeof CUR!=="undefined"&&!/^(USD|EUR)$/.test(CUR)?CUR:"COP")}else if(UNITS.test(after)||UNITS_BEFORE.test(before))kind="units";else if(dec.length>=4&&!/[.,]\d{3}[.,]/.test(raw))kind="units";else if(PRICE_BEFORE.test(before))kind="price";else if(MONEY_BEFORE.test(before)||m[0].includes("$")||MONEY_AFTER.test(after))kind="money";
      else kind=(raw.split(/[.,]/)[1]||"").length>2?"units":"money";
      out.push({v,kind,lc})}
    return out}
  function parse(text,mode,priceOf){
    const orig=strip(text),low=orig.toLowerCase(),ms=mentions(low,orig),rows=[];
    ms.forEach((m,k)=>{const prevEnd=k?ms[k-1].end:0,nextI=k<ms.length-1?ms[k+1].i:low.length;
      let before=low.slice(prevEnd,m.i),after=low.slice(m.end,nextI);
      if(mode!=="ocr"){const parts=before.split(CONN);before=parts.at(-1)||"";after=after.split(CONN)[0]||""}
      else before="";
      let q=null,px=null,money=null;
      // "0,5 bitcoin", "3 de Nvidia": un número pegado al nombre son unidades
      const glued=mode!=="ocr"&&before.match(/(\d[\d.,]*)\s*(?:de|of|da|do|von|en|em|d')?\s*$/);
      if(glued){q=num(glued[1]);before=before.slice(0,glued.index)}
      const ctx=before+" § "+after;
      if(q==null&&HALF.test(ctx))q=.5;else if(q==null&&ONE.test(before))q=1;
      numbers(ctx).forEach(n=>{if(n.kind==="units"&&q==null)q=n.v;else if(n.kind==="price"&&px==null)px=n.v;else if(n.kind==="money"&&money==null)money=n.v;else if(n.kind==="lmoney"&&money==null)money=n.v/((typeof CUR!=="undefined"&&n.lc===CUR&&typeof fxNow==="function"?fxNow():(typeof D!=="undefined"&&D.fx?.[n.lc]?.precio))||1)});
      const cur=priceOf(m.s);let note="";
      if(q==null&&money!=null&&px)q=money/px;
      else if(q==null&&money!=null&&cur){q=money/cur;note="value"}
      rows.push({s:m.s,q:q!=null?+q.toFixed(10):null,px:px!=null?+px.toFixed(4):null,acct:account(before+" "+after),note})});
    // Un mismo activo mencionado dos veces seguidas sin datos se junta
    // ...y si el mismo activo trae unidades leídas, gana a la que se calculó con el dinero
    return rows.filter((r,i)=>!((r.q==null||r.note==="value")&&rows.some((o,j)=>j!==i&&o.s===r.s&&o.q!=null&&o.note!=="value")))}
  /* Lo que escribe la persona: si hay un solo separador y es el decimal de su idioma, es decimal ("1,125" en español = 1,125 unidades; "1.125" en inglés = 1.125).
     parse() (texto de pantallazos de otras apps) sigue usando num(), que no depende del idioma. */
  function numL(str){let s=String(str??"").replace(/\s/g,"").replace(/[.,]+$/,"");const dec=(1.5).toLocaleString(typeof loc==="function"?loc():"en").includes(",")?",":".",c=(s.match(/,/g)||[]).length,d=(s.match(/\./g)||[]).length;
    if(c+d===1&&s.includes(dec)){const v=parseFloat(s.replace(",","."));return isFinite(v)?v:null}return num(s)}
  return{parse,num:numL,numRaw:num};
})();

/* ---------- Ventana de importar ---------- */
const PyImport=(()=>{
  let rows=[],source="text",rec=null,listening=false;
  const SPEECH_LANG={es:"es-ES",en:"en-US",pt:"pt-BR",fr:"fr-FR",de:"de-DE"};
  const priceOf=s=>D?.precios?.[s]?.precio||null;
  /* Al cerrar, el foco vuelve a donde estaba; Atrás del celular cierra la ventana (no la pantalla de detrás) */
  let back=null;
  addEventListener("popstate",e=>{if(!$("impModal").hidden&&!e.state?.imp&&!document.querySelector(".sheet-wrap"))close(true)});
  function open(mode){const m=$("impModal");if(m.hidden){back=document.activeElement;try{history.pushState(Object.assign({},history.state,{imp:1}),"")}catch(e){}}m.hidden=false;show(mode||"menu");setTimeout(()=>(m.querySelector("#imp-"+(mode||"menu")+" button, #imp-"+(mode||"menu")+" input, #impClose"))?.focus(),60)}
  addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("impModal").hidden&&!document.querySelector(".sheet-wrap"))close()});
  addEventListener("hashchange",()=>{if(!$("impModal").hidden&&$("imp-review").hidden)close()});
  function close(byPop){if($("impModal").hidden)return;stopVoice();$("impModal").hidden=true;
    if(byPop!==true)setTimeout(()=>{if(history.state?.imp)history.back()},0);
    if(back?.isConnected&&back!==document.body)back.focus?.({preventScroll:true});back=null}
  function show(mode){source=mode;$("impBack").hidden=mode==="menu";["menu","photo","voice","text","connect","review"].forEach(k=>$("imp-"+k).hidden=k!==mode);
    if(mode==="voice"){$("impVoiceTxt").value="";$("impMic").innerHTML=ICON.mic+" "+t("imp.listen");$("impNoVoice").hidden=!!(window.SpeechRecognition||window.webkitSpeechRecognition)}
    if(mode==="text")$("impText").focus()}
  // Pantallazos
  async function loadTesseract(){if(window.Tesseract)return;await new Promise((ok,ko)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";s.onload=ok;s.onerror=ko;document.head.append(s)})}
  async function readImages(files){if(!files.length)return;const st=$("impPhotoStatus");st.hidden=false;let all="";
    try{st.textContent=t("imp.reading",{p:0});await loadTesseract();
      for(let i=0;i<files.length;i++){const r=await Tesseract.recognize(files[i],"eng+spa",{logger:m=>{if(m.status==="recognizing text")st.textContent=t("imp.reading",{p:Math.round((i+m.progress)/files.length*100)})}});all+="\n"+r.data.text}
      st.hidden=true;review(all,"ocr",$("impPhotoApp").value)}
    catch(e){st.textContent=t("imp.ocrFail")}}
  // Voz
  function toggleVoice(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$("impNoVoice").hidden=false;return}
    if(listening){stopVoice();return}
    rec=new SR();rec.lang=SPEECH_LANG[LANG];rec.continuous=true;rec.interimResults=true;let base=$("impVoiceTxt").value;
    rec.onresult=e=>{let fin="",tmp="";for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(r.isFinal)fin+=r[0].transcript+" ";else tmp+=r[0].transcript}
      base+=fin;$("impVoiceTxt").value=(base+tmp).trim()};
    rec.onerror=()=>stopVoice();rec.onend=()=>{if(listening)stopVoice()};
    try{rec.start();listening=true;$("impMic").textContent="⏹ "+t("imp.stop");$("impMic").classList.add("rec")}catch(e){$("impNoVoice").hidden=false}}
  function stopVoice(){listening=false;try{rec&&rec.stop()}catch(e){}const b=$("impMic");if(b){b.innerHTML=ICON.mic+" "+t("imp.listen");b.classList.remove("rec")}}
  // Revisión
  function review(text,mode,app){rows=PyParse.parse(text||"",mode,priceOf);
    if(mode!=="photo"){const ac=[...new Set(rows.map(r=>r.acct).filter(Boolean))];if(ac.length===1)rows.forEach(r=>{if(!r.acct)r.acct=ac[0]});
      const sold=/(?<!\p{L})(vend[ií]|vendo|sold|sell|vendu|verkauft|vendi)(?!\p{L})/iu.test(text||"");if(sold)rows=[];
      const hint=sold?"imp.sellHint":!rows.length&&/(?<!\p{L})(pesos|cop|efectivo|ahorro|cash|cajita|bolsillo)(?!\p{L})/iu.test(text||"")?"imp.cashHint":"";if(hint)setTimeout(()=>toast(t(hint)),400)}SRC=mode;dupMode=mode!=="photo"&&/compr|bought|buy|achet|kauf|gekauft/i.test(text||"")?"add":"replace";if(app)rows.forEach(r=>{if(!r.acct)r.acct=app});
    $("impRaw").textContent=text.trim();show("review");drawRows()}
  function drawRows(){const box=$("impRows");box.innerHTML="";
    $("impNone").hidden=!!rows.length;
    rows.forEach((r,i)=>{const row=el("div",{class:"imp-row"});
      const sel=el("select",{"aria-label":t("port.what")});[...new Set([r.s,...ALL])].filter(s=>s&&D.precios[s]&&!["^VIX","BZ=F"].includes(s)).forEach(s=>sel.append(el("option",{value:s},`${lab(s)} · ${nm(s)}`)));sel.value=r.s;sel.onchange=()=>{r.s=sel.value;total()};
      const q=el("input",{type:"text",inputmode:"decimal",placeholder:"0",autocomplete:"off","aria-label":t("imp.units")});q.value=r.q!=null?String(r.q).replace(".",loc().startsWith("en")?".":","):"";q.oninput=()=>{const v=PyParse.num?PyParse.num(q.value):+q.value.replace(",",".");r.q=q.value===""||!isFinite(v)?null:v;$("impSave").textContent=t("imp.save",{n:rows.filter(r=>r.q>0).length});$("impSave").disabled=!rows.some(r=>r.q>0);total()};
      const px=el("input",{type:"text",inputmode:"decimal",placeholder:"—",autocomplete:"off","aria-label":t("imp.cost")});px.value=r.px!=null?String(r.px).replace(".",loc().startsWith("en")?".":","):"";px.oninput=()=>{const v=PyParse.num?PyParse.num(px.value):+px.value.replace(",",".");r.px=px.value===""||!isFinite(v)?null:v};
      const ac=el("input",{type:"text",placeholder:t("imp.where"),"aria-label":t("imp.where"),list:"impApps"});ac.value=r.acct||"";ac.oninput=()=>r.acct=ac.value;
      const del=el("button",{class:"ob",type:"button","aria-label":t("mkt.del")},"✕");del.onclick=()=>{rows.splice(i,1);drawRows()};
      const lbls=[["port.what",sel],["imp.units",q],["imp.cost",px],["imp.where",ac]].map(([k,inp])=>{const f=el("label",{class:"field"}),full=t(k),m=full.match(/\s*\(([^)]*)\)\s*$/);if(m&&!inp.value)inp.placeholder=m[1];f.append(el("span",{title:full},m?full.slice(0,m.index):full),inp);return f});
      row.append(...lbls,del);box.append(row)});
    $("impSave").textContent=t("imp.save",{n:rows.filter(r=>r.q>0).length});$("impSave").disabled=!rows.some(r=>r.q>0);total()}
  // Suma de lo detectado: si no coincide con lo que dice tu app, falta algo
  /* Si ya tenías alguno de estos activos, se pregunta: la captura muestra tu TOTAL, así que lo normal es reemplazar. */
  let dupMode="replace",SRC="photo";
  const same=(h,r)=>h.s===r.s&&(!r.acct||!h.acct||h.acct===r.acct);
  function dupBox(){let b=$("impDup");const d=rows.filter(r=>r.q>0&&holdings.some(h=>same(h,r)));
    if(!b){b=el("div",{id:"impDup",class:"imp-dup"});$("impTotal").after(b)}b.innerHTML="";b.hidden=!d.length;if(!d.length)return;
    b.append(el("b",{},t("imp.dupT",{s:[...new Set(d.map(r=>lab(r.s)))].join(", ")})));
    (SRC==="photo"?[["replace","imp.dupR","imp.dupRs"],["add","imp.dupA","imp.dupAs"]]:[["add","imp.dupA","imp.dupAs2"],["replace","imp.dupR2","imp.dupRs2"]]).forEach(([k,a,s])=>{const l=el("label",{class:"imp-dup-o"}),i=el("input",{type:"radio",name:"impDupM",value:k});i.checked=dupMode===k;i.onchange=()=>dupMode=k;
      const x=el("span",{});x.append(el("b",{},t(a)),el("small",{class:"muted"},t(s)));l.append(i,x);b.append(l)})}
  function total(){dupBox();const e=$("impTotal"),v=rows.reduce((a,r)=>a+(r.q>0&&D.precios[r.s]?r.q*D.precios[r.s].precio:0),0);e.hidden=!rows.length;if(!rows.length)return;
    e.innerHTML="";e.append(el("b",{},t("imp.total",{v:money(v*fxNow())})),document.createTextNode(" "+t("imp.totalHint")))}
  function save(){const ok=rows.filter(r=>r.q>0&&D.precios[r.s]);PyMedir.ev("importar",String(ok.length));const today=todayISO();
    if(dupMode==="replace")ok.forEach(r=>{const old=holdings.filter(h=>same(h,r));if(!r.px&&old.length){const q=old.reduce((a,h)=>a+h.q,0),c=old.reduce((a,h)=>a+(h.px?h.q*h.px:0),0);if(c&&old.every(h=>h.px))r.px=c/q}if(!r.acct&&old.length===1)r.acct=old[0].acct;holdings=holdings.filter(h=>!same(h,r))});
    ok.forEach(r=>holdings.push({id:Math.random().toString(36).slice(2,9),s:r.s,q:r.q,px:r.px||null,d:today,acct:r.acct||"",fx:fxAt(today),cur:CUR}));
    ok.forEach(r=>logMove({k:dupMode==="replace"?"imp":"buy",s:r.s,q:r.q,v:r.px?r.q*r.px:r.q*(D.precios[r.s]?.precio||0),acct:r.acct||""}));saveHoldings();toast(t("imp.saved",{n:ok.length}));close();if(VIEW==="portfolio")rPortfolio();if(dupMode!=="replace")window.PyIdeas?.compra(ok.map(r=>r.s));else location.hash="#portfolio"}
  function init(){
    document.querySelectorAll("[data-imp]").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.imp;if($("impModal").hidden)open(k);else show(k)}));
    $("impClose").onclick=close;$("impBack").onclick=()=>show("menu");
    $("impFiles").onchange=e=>readImages([...e.target.files]);
    $("impMic").onclick=toggleVoice;
    $("impVoiceGo").onclick=()=>{stopVoice();review($("impVoiceTxt").value,"voice")};
    $("impTextGo").onclick=()=>review($("impText").value,"text");
    $("impAddRow").onclick=()=>{rows.push({s:"VOO",q:null,px:null,acct:""});drawRows()};
    $("impSave").onclick=save;
    $("impModal").addEventListener("click",e=>{if(e.target.id==="impModal")close()})}
  return{open,close,init,review};
})();
window.PyParse=PyParse; /* visible como window.PyParse para los demás módulos */
window.PyImport=PyImport; /* visible como window.PyImport para los demás módulos */
