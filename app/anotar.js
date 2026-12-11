"use strict";
/* Seed: anotar lo que tienes.
   - pick(): el mismo buscador completo de Buscar (todo el universo, sinónimos en 5 idiomas) para elegir un activo.
   - manual(): "Agregar a mano" = elegir el activo y abrir el mismo formulario de la ficha ("Ya tengo de esta").
   - csvPanel(): importar de Excel/CSV (o pegar desde Excel). Todo se lee en el navegador; no se sube nada. */
const PyAnotar=(()=>{
  /* ---------- Elegir un activo ---------- */
  function pick(cb,q0,title){sheet((sh,close)=>{sh.classList.add("an-pick");
    const inp=el("input",{type:"search",autocomplete:"off","aria-label":t("an.search"),placeholder:t("an.searchPh")});inp.value=q0||"";
    const list=el("div",{class:"an-list",role:"list"}),hint=el("p",{class:"note"});
    sh.append(el("h2",{},title||t("an.pickT")),inp,hint,list);
    const row=s=>{const b=el("button",{type:"button",class:"an-it",role:"listitem"});const tx=el("span",{class:"an-tx"});tx.append(el("b",{},lab(s)),el("span",{class:"note"},nm(s)));
      b.append(tx,el("span",{class:"num an-px"},money(D.precios[s].precio*fxNow())));b.onclick=()=>{close();setTimeout(()=>cb(s),30)};return b};
    const draw=()=>{list.innerHTML="";const q=inp.value.trim();
      const hits=q?PyMkt.buscar(q,30):[...new Set(["XAU-G",...ALL,"XAG-G"])].filter(s=>D.precios[s]&&!["^VIX","BZ=F"].includes(s)).slice(0,40);
      hits.forEach(s=>list.append(row(s)));
      hint.textContent=q&&!hits.length?t("an.none"):q&&PyParse.isCash(q)?t("an.cashHint"):"";
      if(q&&PyParse.isCash(q)){const c=el("a",{class:"btn sm",href:"#portfolio"},"＋ "+t("cash.add"));c.onclick=()=>{close();setTimeout(()=>document.querySelector("#v-portfolio .card:has(#cashList) details.manual")?.setAttribute("open",""),300)};list.prepend(c)}};
    inp.oninput=draw;draw();setTimeout(()=>inp.focus(),80)})}
  function manual(){pick(s=>holdSheet(s,"buy"),"",t("imp.manual"))}

  /* ---------- Importar de Excel / CSV ---------- */
  /* t: símbolo (manda si la hoja trae las dos columnas, "Activo" y "Ticker"); s: nombre del activo */
  const H={t:"simbolo symbol ticker codigo symbole isin tickersymbol",s:"activo asset accion nombre name instrumento ativo titre wertpapier aktie producto",
    q:"unidades cantidad units quantity qty shares acciones titulos quantidade cotas unites quantite anzahl stueck stuck nominal",
    c:"costo coste cost custo total invertido pagado monto importe costbasis kosten cout montant",
    p:"precio price preco prix kurs preciopromedio avgprice averageprice preciodecompra precomedio prixmoyen",
    m:"moneda currency divisa moeda devise waehrung wahrung",
    b:"broker corredor app cuenta account corretora courtier plataforma donde wo",
    d:"fecha date data datum fechadecompra purchasedate"};
  const norm=x=>String(x||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
  const colOf=h=>{const n=norm(h);if(!n)return null;for(const [k,v] of Object.entries(H))if(v.split(" ").includes(n))return k;for(const [k,v] of Object.entries(H))if(v.split(" ").some(w=>w.length>=4&&n.includes(w)))return k;return null};
  /* CSV con comillas; separador , ; o tabulador (lo que llega al pegar desde Excel) */
  function cells(text){const first=text.split(/\r?\n/).find(l=>l.trim())||"",sep=first.includes("\t")?"\t":(first.split(";").length>first.split(",").length?";":",");
    const out=[];let row=[],cur="",q=false;for(let i=0;i<text.length;i++){const ch=text[i];
      if(q){if(ch==='"'&&text[i+1]==='"'){cur+='"';i++}else if(ch==='"')q=false;else cur+=ch;continue}
      if(ch==='"')q=true;else if(ch===sep){row.push(cur);cur=""}else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&text[i+1]==="\n")i++;row.push(cur);out.push(row);row=[];cur=""}else cur+=ch}
    row.push(cur);out.push(row);return out.map(r=>r.map(c=>c.trim()))}
  function fecha(v){/* de .xlsx llega el número de serie de Excel (días desde 1899-12-30) */
    if(typeof v==="number"){if(!(v>20000&&v<80000))return null;return new Date(Date.UTC(1899,11,30)+Math.floor(v)*864e5).toISOString().slice(0,10)}
    v=String(v||"").trim();if(!v)return"";let m;
    if((m=v.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)))return iso(+m[1],+m[2],+m[3]);
    if((m=v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/))){let y=+m[3];if(y<100)y+=2000;const a=+m[1],b=+m[2];
      /* día/mes, salvo en inglés de EE. UU. (mes/día); si el primero pasa de 12 es día */
      return a>12?iso(y,b,a):b>12?iso(y,a,b):LANG==="en"?iso(y,a,b):iso(y,b,a)}
    return null}
  function iso(y,mo,d){const x=new Date(Date.UTC(y,mo-1,d));return x.getUTCMonth()===mo-1&&y>1970?x.toISOString().slice(0,10):null}
  const rateAt=(c,d)=>c==="USD"?1:D.fx?.[c]?(d&&D.fx[c].serie?.length?valAt(D.fx[c].serie,d):D.fx[c].precio):null;
  /* "SAN" con moneda EUR → SAN.MC; "BIMBOA" con MXN → BIMBOA.MX (la bolsa según la moneda de la fila) */
  const SUF={EUR:["DE","AS","MC","PA","MI","F"],GBP:["L"],MXN:["MX"],COP:["CL"]};
  function local(tk,mon){tk=String(tk||"").trim().toUpperCase();if(!tk||!SUF[mon])return null;for(const x of SUF[mon])if(D.precios[tk+"."+x])return tk+"."+x;return null}
  /* text: CSV/TSV o, desde un .xlsx, una lista de filas ya separadas (los números llegan como número, sin dudas de "1.125") */
  function leer(text){const all=(Array.isArray(text)?text.map(r=>r.map(c=>typeof c==="number"?c:String(c??"").trim())):cells(text)).filter(r=>r.some(c=>c!==""&&c!=null));if(!all.length)return{ok:[],cash:[],err:[t("an.csvEmpty")]};
    let map=all[0].map(colOf),start=1;if(!map.includes("s")&&!map.includes("t")){map=["s","q","c","m","b","d"];start=0}
    const ok=[],cash=[],err=[],today=todayISO(),N=x=>typeof x==="number"?x:PyParse.numRaw(x);
    all.slice(start).forEach((r,k)=>{const n=k+start+1,v={};map.forEach((c,i)=>{if(c&&(v[c]==null||v[c]===""))v[c]=c==="d"||c==="q"||c==="c"||c==="p"||typeof r[i]!=="number"?r[i]:String(r[i])});const e=x=>err.push(t("an.row",{n})+" "+x);
      const name=String(v.t||v.s||"").trim();if(!name){e(t("an.eSym"));return}
      const q=v.q?N(v.q):null,cost=v.c?N(v.c):null,price=v.p?N(v.p):null,mon=String(v.m||"").trim().toUpperCase()||CUR,d=fecha(v.d);
      if(v.q&&!(q>0))return e(t("an.eQ",{x:v.q}));if(v.c&&!(cost>=0))return e(t("an.eC",{x:v.c}));if(v.p&&!(price>=0))return e(t("an.eC",{x:v.p}));
      if(d===null)return e(t("an.eD",{x:v.d}));if(d&&d>today)return e(t("an.eD2",{x:v.d}));
      const rt=rateAt(mon,d||today);if(!rt)return e(t("an.eM",{x:v.m}));
      const s=PyParse.resolve(v.t)||PyParse.resolve(v.s)||local(v.t,mon);
      if(!s){if(PyParse.isCash(v.s||name)&&(cost>0||q>0)){cash.push({name,amt:+((cost>0?cost:q)/rt*fxOf(CUR)).toFixed(2),cur:CUR,rate:null,acct:String(v.b||"").trim()});return}return e(t("an.eS",{x:name}))}
      if(!(q>0))return e(t("an.eQ0"));
      const tot=cost>0?cost:price>0?price*q:null,day=d||today,f=day===today?fxNow():fxAt(day);
      ok.push({s,q,px:null,cost:tot!=null?+(tot/rt*f).toFixed(2):null,orig:tot!=null?{c:tot,m:mon}:null,acct:String(v.b||"").trim(),d:day,note:""})});
    return{ok,cash,err}}
  /* ---------- .xlsx sin librerías: es un zip con XML. Se lee la primera hoja con DecompressionStream("deflate-raw"). ---------- */
  async function xlsx(buf){const u=new Uint8Array(buf),dv=new DataView(buf),td=new TextDecoder();let e=-1;
    for(let i=u.length-22;i>=Math.max(0,u.length-65558);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
    if(e<0)throw new Error("zip");const files={};let p=dv.getUint32(e+16,true);
    for(let k=dv.getUint16(e+10,true);k>0;k--){if(dv.getUint32(p,true)!==0x02014b50)break;const nl=dv.getUint16(p+28,true);
      files[td.decode(u.subarray(p+46,p+46+nl))]={m:dv.getUint16(p+10,true),cs:dv.getUint32(p+20,true),off:dv.getUint32(p+42,true)};p+=46+nl+dv.getUint16(p+30,true)+dv.getUint16(p+32,true)}
    const get=async name=>{const f=files[name];if(!f)return null;const st=f.off+30+dv.getUint16(f.off+26,true)+dv.getUint16(f.off+28,true),data=u.subarray(st,st+f.cs);
      if(f.m===0)return td.decode(data);if(f.m!==8||typeof DecompressionStream!=="function")throw new Error("deflate");
      return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()};
    const xml=s=>s?new DOMParser().parseFromString(s,"application/xml"):null,all=(d,tag)=>d?[...d.getElementsByTagNameNS("*",tag)]:[];
    const ss=all(xml(await get("xl/sharedStrings.xml")),"si").map(si=>all(si,"t").filter(x=>x.parentNode.localName!=="rPh").map(x=>x.textContent).join(""));
    let path="xl/worksheets/sheet1.xml";{const wb=xml(await get("xl/workbook.xml")),sh=all(wb,"sheet")[0],rels=xml(await get("xl/_rels/workbook.xml.rels"));
      const id=sh&&(sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")||sh.getAttribute("r:id")),rel=all(rels,"Relationship").find(r=>r.getAttribute("Id")===id);
      if(rel){const tg=rel.getAttribute("Target");path=tg.startsWith("/")?tg.slice(1):"xl/"+tg.replace(/^\.\//,"")}}
    const sheet=xml(await get(path)||await get("xl/worksheets/sheet1.xml"));if(!sheet)throw new Error("sheet");
    const col=r=>{let n=0;for(const ch of String(r||"").replace(/\d+$/,""))n=n*26+ch.charCodeAt(0)-64;return n-1};
    return all(sheet,"row").slice(0,2000).map(row=>{const out=[];let i=0;all(row,"c").forEach(c=>{const r=c.getAttribute("r");if(r)i=col(r);if(i<0||i>60)return;
      const tp=c.getAttribute("t"),v=all(c,"v")[0]?.textContent??"";let x;
      if(tp==="s")x=ss[+v]??"";else if(tp==="inlineStr")x=all(c,"t").map(y=>y.textContent).join("");else if(tp==="str"||tp==="e"||tp==="b")x=v;else x=v===""?"":+v;
      while(out.length<i)out.push("");out[i]=typeof x==="number"&&!isFinite(x)?"":x;i++});return out})}
  function plantilla(){const h=t("an.csvHead"),rows=["VOO,0.5,250,USD,Hapi,2026-03-15","BTC,0.01,600,USD,Binance,2026-05-02","WALMEX,10,520,MXN,GBM,2026-06-01"];
    const b=new Blob(["﻿"+[h,...rows].join("\r\n")+"\r\n"],{type:"text/csv;charset=utf-8"}),a=el("a",{href:URL.createObjectURL(b),download:t("an.csvFile")});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  function csvPanel(box){box.innerHTML="";
    const dl=el("button",{type:"button",class:"btn sm"},"↓ "+t("an.tpl"));dl.onclick=plantilla;
    const fi=el("input",{type:"file",accept:".csv,.tsv,.txt,.xlsx,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",id:"impCsvFile",hidden:""}),drop=el("label",{class:"drop",for:"impCsvFile"});drop.append(el("b",{},t("an.csvPick")),el("small",{},t("an.csvPriv")));
    const ta=el("textarea",{rows:"5",id:"impCsvTxt","aria-label":t("an.paste"),placeholder:t("an.pastePh")}),go=el("button",{type:"button",class:"btn pri",id:"impCsvGo"},t("an.preview")),out=el("div",{class:"an-csv-out",role:"status"});
    box.append(el("p",{class:"small"},t("an.csvSub")),el("code",{class:"an-cols"},t("an.csvHead")),el("p",{class:"note"},t("an.csvCost")),dl,drop,fi,el("p",{class:"note an-or"},t("an.orPaste")),ta,go,out);
    let xRows=null,xTxt="";
    const run=txt=>{const r=leer(txt);out.innerHTML="";
      if(!r.err.length&&(r.ok.length||r.cash.length)){PyImport.reviewRows(r.ok,r.cash);return}
      if(r.err.length){out.append(el("b",{},t("an.errT",{n:r.err.length})));const ul=el("ul",{class:"an-errs"});r.err.slice(0,30).forEach(x=>ul.append(el("li",{},x)));out.append(ul)}
      const n=r.ok.length+r.cash.length;if(n){const c=el("button",{type:"button",class:"btn pri"},t("an.goOn",{n}));c.onclick=()=>PyImport.reviewRows(r.ok,r.cash);out.append(c)}};
    const noXl=()=>{out.innerHTML="";const b=el("div",{class:"an-xl-help"});b.append(el("p",{class:"dn small"},t("an.xlsx")));const ol=el("ol",{class:"small"});["an.xlS1","an.xlS2","an.xlS3"].forEach(k=>ol.append(el("li",{},t(k))));b.append(ol);out.append(b)};
    fi.onchange=()=>{const f=fi.files[0];if(!f)return;fi.value="";
      if(/\.xlsx$/i.test(f.name))return f.arrayBuffer().then(xlsx).then(rows=>{xRows=rows;ta.value=xTxt=rows.map(r=>r.join("\t")).join("\n").slice(0,20000);run(rows)}).catch(noXl);
      if(/\.(xls|xlsm|xlsb|ods|numbers)$/i.test(f.name))return noXl();
      f.text().then(x=>{xRows=null;ta.value=x.slice(0,20000);run(x)}).catch(()=>{out.textContent=t("an.csvEmpty")})};
    go.onclick=()=>run(xRows&&ta.value===xTxt?xRows:ta.value)}
  return{pick,manual,csvPanel,leer,xlsx};
})();
window.PyAnotar=PyAnotar;

Object.assign(TXT,{
"an.pickT":["¿Qué tienes?","What do you own?","O que você tem?","Qu'avez-vous ?","Was besitzt du?"],
"an.pick":["Elegir","Choose","Escolher","Choisir","Auswählen"],
"an.search":["Buscar un activo","Search an asset","Buscar um ativo","Chercher un actif","Anlage suchen"],
"an.searchPh":["Nombre o símbolo: oro, Walmex, VWCE, bitcoin…","Name or symbol: gold, Walmex, VWCE, bitcoin…","Nome ou símbolo: ouro, Walmex, VWCE, bitcoin…","Nom ou symbole : or, Walmex, VWCE, bitcoin…","Name oder Symbol: Gold, Walmex, VWCE, Bitcoin…"],
"an.none":["No lo encontré. Prueba con el símbolo o con otra palabra.","Not found. Try the symbol or another word.","Não encontrei. Tente o símbolo ou outra palavra.","Introuvable. Essayez le symbole ou un autre mot.","Nicht gefunden. Versuch das Symbol oder ein anderes Wort."],
"an.cashHint":["Los CDT, cuentas de ahorro y el efectivo se anotan en Ahorro.","CDs, savings accounts and cash go under Savings.","CDB, poupança e dinheiro vão em Poupança.","Livrets, dépôts et liquidités vont dans Épargne.","Festgeld, Sparkonten und Bargeld gehören zu Ersparnisse."],
"an.paid":["Lo que pagaste en total ({c}, opcional)","What you paid in total ({c}, optional)","Quanto pagou no total ({c}, opcional)","Payé au total ({c}, facultatif)","Insgesamt bezahlt ({c}, optional)"],
"an.cashName":["Ahorro (nombre)","Savings (name)","Poupança (nome)","Épargne (nom)","Ersparnis (Name)"],
"an.rate":["Rinde al año (%, opcional)","Yearly return (%, optional)","Rende ao ano (%, opcional)","Rendement annuel (%, facultatif)","Jahreszins (%, optional)"],
"an.unk":["No reconocí: {x}","I didn't recognize: {x}","Não reconheci: {x}","Je n'ai pas reconnu : {x}","Nicht erkannt: {x}"],
"an.unkSub":["Búscalo para anotarlo con su precio, o anótalo a mano con su valor (queda en Ahorro y otros, sin precio diario).","Search for it to log it with its price, or add it by hand with its value (it goes under Savings and other, without a daily price).","Busque para anotar com o preço, ou anote à mão com o valor (fica em Poupança e outros, sem preço diário).","Cherchez-le pour l'ajouter avec son prix, ou ajoutez-le à la main avec sa valeur (dans Épargne et autres, sans prix quotidien).","Such es, um es mit Kurs einzutragen, oder trag es von Hand mit seinem Wert ein (unter Ersparnisse und Sonstiges, ohne Tageskurs)."],
"an.find":["Buscar «{x}»","Search “{x}”","Buscar «{x}»","Chercher « {x} »","„{x}“ suchen"],
"an.byHand":["Anotar a mano","Add by hand","Anotar à mão","Ajouter à la main","Von Hand eintragen"],
"an.tpl":["Descargar plantilla","Download template","Baixar modelo","Télécharger le modèle","Vorlage herunterladen"],
"an.csvFile":["seed-plantilla.csv","seed-template.csv","seed-modelo.csv","seed-modele.csv","seed-vorlage.csv"],
"an.csvHead":["simbolo,unidades,costo,moneda,broker,fecha","symbol,units,cost,currency,broker,date","simbolo,unidades,custo,moeda,corretora,data","symbole,unites,cout,devise,courtier,date","symbol,stueck,kosten,waehrung,broker,datum"],
"an.csvSub":["Sube un archivo de Excel (.xlsx) o .csv, o pega las celdas copiadas de Excel o Google Sheets. Columnas:","Upload an Excel (.xlsx) or .csv file, or paste cells copied from Excel or Google Sheets. Columns:","Envie um arquivo do Excel (.xlsx) ou .csv, ou cole as células copiadas do Excel ou Google Sheets. Colunas:","Importez un fichier Excel (.xlsx) ou .csv, ou collez les cellules copiées d'Excel ou Google Sheets. Colonnes :","Lade eine Excel-Datei (.xlsx) oder .csv hoch oder füge aus Excel oder Google Sheets kopierte Zellen ein. Spalten:"],
"an.csvCost":["«costo» es lo que pagaste en total (no por unidad). Moneda, bróker y fecha son opcionales; sin moneda se usa la tuya.","“cost” is what you paid in total (not per unit). Currency, broker and date are optional; without a currency yours is used.","«custo» é quanto você pagou no total (não por unidade). Moeda, corretora e data são opcionais; sem moeda usamos a sua.","« cout » est le total payé (pas par unité). Devise, courtier et date sont facultatifs ; sans devise, la vôtre est utilisée.","„kosten“ ist der Gesamtbetrag (nicht pro Stück). Währung, Broker und Datum sind optional; ohne Währung gilt deine."],
"an.csvPick":["Elegir archivo (.xlsx o .csv)","Choose file (.xlsx or .csv)","Escolher arquivo (.xlsx ou .csv)","Choisir un fichier (.xlsx ou .csv)","Datei wählen (.xlsx oder .csv)"],
"an.csvPriv":["Se lee en tu aparato: no se sube a ningún lado.","Read on your device: nothing is uploaded.","Lido no seu aparelho: nada é enviado.","Lu sur votre appareil : rien n'est envoyé.","Wird auf deinem Gerät gelesen: nichts wird hochgeladen."],
"an.orPaste":["…o pega aquí:","…or paste here:","…ou cole aqui:","…ou collez ici :","…oder hier einfügen:"],
"an.paste":["Pegar desde Excel","Paste from Excel","Colar do Excel","Coller depuis Excel","Aus Excel einfügen"],
"an.pastePh":["VOO	0,5	250	USD	Hapi	15/03/2026","VOO	0.5	250	USD	Hapi	3/15/2026","VOO	0,5	250	USD	Hapi	15/03/2026","VOO	0,5	250	USD	Hapi	15/03/2026","VOO	0,5	250	USD	Hapi	15.03.2026"],
"an.preview":["Ver vista previa","Preview","Ver prévia","Aperçu","Vorschau"],
"an.csvEmpty":["No hay filas para leer.","There are no rows to read.","Não há linhas para ler.","Aucune ligne à lire.","Keine Zeilen zum Lesen."],
"an.row":["Fila {n}:","Row {n}:","Linha {n}:","Ligne {n} :","Zeile {n}:"],
"an.eSym":["falta el símbolo.","the symbol is missing.","falta o símbolo.","le symbole manque.","das Symbol fehlt."],
"an.eS":["no encontré «{x}». Búscalo en Buscar y escribe su símbolo.","I couldn't find “{x}”. Look it up in Search and use its symbol.","não encontrei «{x}». Procure em Buscar e use o símbolo.","« {x} » introuvable. Cherchez-le et utilisez son symbole.","„{x}“ nicht gefunden. Such es und nutze sein Symbol."],
"an.eQ":["las unidades «{x}» no son un número mayor que 0.","units “{x}” aren't a number above 0.","as unidades «{x}» não são um número maior que 0.","les unités « {x} » ne sont pas un nombre supérieur à 0.","Stück „{x}“ ist keine Zahl über 0."],
"an.eQ0":["faltan las unidades.","units are missing.","faltam as unidades.","les unités manquent.","die Stückzahl fehlt."],
"an.eC":["el costo «{x}» no es un número.","cost “{x}” isn't a number.","o custo «{x}» não é um número.","le coût « {x} » n'est pas un nombre.","Kosten „{x}“ ist keine Zahl."],
"an.eD":["la fecha «{x}» no se entiende (usa 2026-03-15 o 15/03/2026).","date “{x}” isn't valid (use 2026-03-15 or 3/15/2026).","a data «{x}» não é válida (use 2026-03-15 ou 15/03/2026).","la date « {x} » n'est pas valide (2026-03-15 ou 15/03/2026).","Datum „{x}“ ungültig (2026-03-15 oder 15.03.2026)."],
"an.eD2":["la fecha «{x}» está en el futuro.","date “{x}” is in the future.","a data «{x}» está no futuro.","la date « {x} » est dans le futur.","Datum „{x}“ liegt in der Zukunft."],
"an.eM":["no conozco la moneda «{x}» (usa USD, EUR, MXN, COP, BRL…).","unknown currency “{x}” (use USD, EUR, MXN, COP, BRL…).","não conheço a moeda «{x}» (use USD, EUR, MXN, COP, BRL…).","devise « {x} » inconnue (USD, EUR, MXN, COP, BRL…).","Unbekannte Währung „{x}“ (USD, EUR, MXN, COP, BRL…)."],
"an.errT":["{n} filas con errores (no se guardan):","{n} rows with errors (not saved):","{n} linhas com erros (não são salvas):","{n} lignes avec erreurs (non enregistrées) :","{n} Zeilen mit Fehlern (werden nicht gespeichert):"],
"an.goOn":["Seguir con las filas correctas ({n})","Continue with the valid rows ({n})","Seguir com as linhas certas ({n})","Continuer avec les lignes valides ({n})","Mit den gültigen Zeilen weiter ({n})"],
"an.xlsx":["No pude leer ese archivo. Pásalo a CSV así:","I couldn't read that file. Turn it into CSV like this:","Não consegui ler esse arquivo. Converta para CSV assim:","Impossible de lire ce fichier. Convertissez-le en CSV ainsi :","Diese Datei konnte ich nicht lesen. So machst du daraus eine CSV:"],
"an.xlS1":["En Excel: Archivo › Guardar como › elige «CSV UTF-8 (delimitado por comas)» y guarda.","In Excel: File › Save As › choose “CSV UTF-8 (Comma delimited)” and save.","No Excel: Arquivo › Salvar como › escolha «CSV UTF-8 (separado por vírgulas)» e salve.","Dans Excel : Fichier › Enregistrer sous › choisissez « CSV UTF-8 (délimité par des virgules) ».","In Excel: Datei › Speichern unter › „CSV UTF-8 (durch Trennzeichen getrennt)“ wählen."],
"an.xlS2":["En Google Sheets o Numbers: Archivo › Descargar (o Exportar) › CSV.","In Google Sheets or Numbers: File › Download (or Export) › CSV.","No Google Sheets ou Numbers: Arquivo › Fazer download (ou Exportar) › CSV.","Dans Google Sheets ou Numbers : Fichier › Télécharger (ou Exporter) › CSV.","In Google Sheets oder Numbers: Datei › Herunterladen (oder Exportieren) › CSV."],
"an.xlS3":["Luego elige ese .csv aquí. O más rápido: selecciona las celdas, cópialas y pégalas abajo.","Then choose that .csv here. Or faster: select the cells, copy them and paste them below.","Depois escolha esse .csv aqui. Ou mais rápido: selecione as células, copie e cole abaixo.","Puis choisissez ce .csv ici. Plus rapide : sélectionnez les cellules, copiez-les et collez-les ci-dessous.","Dann diese .csv hier wählen. Schneller: Zellen markieren, kopieren und unten einfügen."],
"imp.manualSub":["Busca el activo y escribe cuánto pusiste","Find the asset and enter what you put in","Busque o ativo e diga quanto colocou","Cherchez l'actif et indiquez combien vous avez mis","Anlage suchen und Betrag eingeben"]
});
