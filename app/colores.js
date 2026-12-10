"use strict";
/* Seed — colores de la torta (reparto de la cartera): cada activo con el color de su marca.
   - Tabla con ~90 símbolos comunes del universo (app/data/universo.json). [claro, oscuro] cuando el color de marca
     es negro o gris oscuro y en tema oscuro no se vería.
   - El resto: un gris estable derivado del símbolo (siempre el mismo para el mismo símbolo).
   - Contraste: cada color se aclara u oscurece hasta tener al menos 3:1 contra el fondo de la tarjeta (--surface),
     en claro y en oscuro.
   - Vecinos: si dos porciones seguidas (también la última con la primera) se parecen demasiado, se gira el tono
     (o la luz, si es gris) de la segunda hasta que se distingan.
   La leyenda usa exactamente los mismos colores (PyColor.lista). */
const PyColor=(()=>{
  const B={
    /* IA y chips */
    NVDA:"#76B900",ANT:"#D97757",AMD:"#ED1C24",AVGO:"#CC092F",TSM:"#C4161C",ASML:"#10069F",PLTR:["#1F2328","#C9CED6"],INTC:"#0071C5",ARM:"#0091BD",MU:"#0077C8",QCOM:"#3253DC",SMCI:"#0C5BA8",
    /* Tecnología */
    AAPL:["#3A3A3C","#A1A1A6"],MSFT:"#00A88F",GOOGL:"#4285F4",GOOG:"#4285F4",META:"#0866FF",AMZN:"#E47911",TSLA:"#E31937",NFLX:"#E50914",
    ORCL:"#C74634",CRM:"#00A1E0",ADBE:"#FA0F00",UBER:["#111111","#D0D0D0"],ABNB:"#FF5A5F",SHOP:"#5E8E3E",SPOT:"#1DB954",PYPL:"#003087",
    BABA:"#FF6A00",IBM:"#1F70C1",CSCO:"#049FD9",NOW:"#62D84E",SNOW:"#29B5E8",PDD:"#E02E24",SONY:["#222222","#BDBDBD"],
    /* Cripto y relacionados */
    "BTC-USD":"#F7931A","ETH-USD":"#6F5BD8","SOL-USD":"#9945FF","XRP-USD":["#23292F","#C7CDD3"],"DOGE-USD":"#C2A633","ADA-USD":"#0033AD",
    "BNB-USD":"#F3BA2F","AVAX-USD":"#E84142","DOT-USD":"#E6007A","LINK-USD":"#2A5ADA","LTC-USD":"#345D9D","SHIB-USD":"#FFA409",
    "TRX-USD":"#FF060A","USDT-USD":"#26A17B","USDC-USD":"#2775CA",COIN:"#0052FF",MSTR:"#FA660F",HOOD:"#7DB300",
    IBIT:"#E8820C",FBTC:"#F39C12",GBTC:"#F7931A",ETHA:"#6F5BD8",
    /* Fondos índice (S&P 500 y familia Vanguard en rojo vino) */
    VOO:"#96151D",SPY:"#7B1E3A",IVV:"#8E2440",VTI:"#A3242E",VT:"#8A1C2B",VEA:"#9E3B45",VWO:"#7F2A35",BND:"#6E1A23",VIG:"#A8323E",VYM:"#91343C",VUG:"#B03A48",VGT:"#7A1F2E",
    QQQ:"#1F4E9C",QQQM:"#2B5FB5",SCHD:"#00A0DF",DIA:"#2F5D8C",IWM:["#2D2D2D","#BDBDBD"],ARKK:"#5B2C83",SMH:"#0E7C86",SOXX:"#1C6E8C",
    TLT:"#3C6E71",EEM:"#00838F",XLK:"#1B6EC2",XLF:"#2E7D32",XLE:"#B26A00",
    /* Materias primas */
    GLD:"#D4A017",IAU:"#C99A12",GLDM:"#DDB22A",GDX:"#B8860B",SLV:"#9AA1A9","BZ=F":"#3B2F2F",USO:"#4A3B2A",
    /* Finanzas, consumo y salud */
    "BRK-B":"#2E2E7F",V:"#1A1F71",MA:"#EB001B",JPM:"#117ACA",BAC:"#E31837",GS:"#7399C6",WFC:"#D71E28",C:"#056DAE",
    WMT:"#0071CE",COST:"#005DAA",MCD:"#FFC72C",KO:"#F40009",PEP:"#004B93",PG:"#003DA5",JNJ:"#D51900",LLY:"#D52B1E",UNH:"#002677",
    PFE:"#0093D0",MRK:"#00857C",NVO:"#001965",DIS:"#113CCF",NKE:["#111111","#CFCFCF"],SBUX:"#00704A",BA:"#0033A0",XOM:"#ED1B2F",CVX:"#0054A4",
    /* Latinoamérica */
    MELI:"#FFE600",NU:"#820AD1",EC:"#007A3D",CIB:"#FDDA24",PBR:"#008542",VALE:"#007E7A",ITUB:"#EC7000",GGAL:"#F26722",YPF:"#0033A1",
    BBD:"#CC092F",AMX:"#E2231A",SQM:"#00A3E0",BAP:"#002A8D"
  };
  const CASH=["#64748B","#94A3B8"],REST=["#B8BEC6","#5B636D"];
  /* ---------- utilidades de color ---------- */
  const h2r=h=>{h=h.replace("#","");if(h.length===3)h=[...h].map(c=>c+c).join("");const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]};
  const r2h=r=>"#"+r.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,"0")).join("");
  function r2hsl([r,g,b]){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
    if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s,l]}
  function hsl2r([h,s,l]){h=((h%360)+360)%360;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
    const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return[(r+m)*255,(g+m)*255,(b+m)*255]}
  const lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
  const lum=r=>.2126*lin(r[0])+.7152*lin(r[1])+.0722*lin(r[2]);
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  function lab(r){const [R,G,Bl]=r.map(lin),l=Math.cbrt(.4122214708*R+.5363325363*G+.0514459929*Bl),m=Math.cbrt(.2119034982*R+.6806995451*G+.1073969566*Bl),s=Math.cbrt(.0883024619*R+.2817188376*G+.6299787005*Bl);
    return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]}
  const dist=(a,b)=>{const x=lab(a),y=lab(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
  /* ---------- tema ---------- */
  function oscuro(){const th=document.documentElement.getAttribute("data-theme");return th==="dark"||(th!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches)}
  function fondo(dk){let v="";try{v=getComputedStyle(document.documentElement).getPropertyValue("--surface").trim()}catch(e){}return /^#[0-9a-f]{3,6}$/i.test(v)?v:(dk?"#141c25":"#ffffff")}
  const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
  const alias=s=>B[s]?s:B[String(s).replace(/\.(SA|MX|BA|SN|CL)$/,"")]?String(s).replace(/\.(SA|MX|BA|SN|CL)$/,""):s;
  /* color de partida: marca (según tema) o gris estable */
  function base(s,dk){if(s==="__cash")return CASH[dk?1:0];if(s==="__rest")return REST[dk?1:0];const b=B[alias(s)];
    if(b)return Array.isArray(b)?b[dk?1:0]:b;const h=hash(s);return r2h(hsl2r([h%360,.05+(h>>9)%5/100,(dk?.5:.36)+((h>>3)%9)*.03]))}
  /* asegura contraste ≥ 3:1 con el fondo de la tarjeta */
  function fit(rgb,bg,dk){let [h,s,l]=r2hsl(rgb);
    /* colores vivos: los de marca con saturación alta y luz media (nada de tonos lavados o barrosos) */
    if(s>=.3){s=Math.max(s,.72);l=dk?Math.min(.66,Math.max(.5,l)):Math.min(.56,Math.max(.4,l))}
    for(let i=0;i<30&&ratio(hsl2r([h,s,l]),bg)<(s>=.3?2:3);i++)l=Math.max(0,Math.min(1,l+(dk?.03:-.03)));return hsl2r([h,s,l])}
  const gris=rgb=>r2hsl(rgb)[1]<.16;
  /* ajusta la porción i para que se distinga de sus vecinas */
  function separa(c,i,bg,dk,min){const n=c.length;const vec=()=>[i>0?c[i-1]:null,i===n-1&&n>2?c[0]:null].filter(Boolean);
    const ok=x=>vec().every(v=>dist(x,v)>=min);if(ok(c[i]))return c[i];const [h,s,l]=r2hsl(c[i]);
    const pruebas=gris(c[i])?[[h,s,l+.14],[h,s,l-.14],[h,s,l+.24],[h,s,l-.24]]:[[h,s,l-.15],[h,s,l+.15],[h+24,s,l],[h-24,s,l],[h+24,s,l-.12],[h-24,s,l+.12],[h+60,s,l],[h-60,s,l],[h+120,s,l]];
    for(const p of pruebas){p[2]=Math.max(.08,Math.min(.92,p[2]));const x=fit(hsl2r(p),bg,dk);if(ok(x))return x}
    return fit(hsl2r([h+180,Math.max(s,.45),l]),bg,dk)}
  /* colores para una lista ordenada de símbolos ("__cash" = ahorro, "__rest" = el resto) */
  function lista(syms){const dk=oscuro(),bg=h2r(fondo(dk)),c=syms.map(s=>fit(h2r(base(s,dk)),bg,dk));
    for(let i=1;i<c.length;i++)c[i]=separa(c,i,bg,dk,.11);return c.map(r2h)}
  return{lista,de:s=>lista([s])[0],tabla:()=>Object.keys(B),_ratio:(a,b)=>ratio(h2r(a),h2r(b)),_dist:(a,b)=>dist(h2r(a),h2r(b))};
})();
window.PyColor=PyColor;
