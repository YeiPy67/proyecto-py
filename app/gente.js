"use strict";
/* Seed — Comunidad de EJEMPLO (solo para el modo demo, cuando no hay sesión o con ?shot=1 / ?social=demo).
   30 personas ficticias de Colombia, México, Chile, Perú, Argentina, España y Brasil, con estilos distintos.
   Nadie promete ganancias ni dice qué comprar: cuentan lo que hacen y lo que aprendieron.
   Las fotos son dibujos SVG generados aquí mismo (sin internet), no se parecen a nadie real. */
window.PyGente=(()=>{
  /* ---------- Avatares ilustrados ----------
     spec = [piel 0-5, peinado 0-8, color de pelo 0-6, extras (1 gafas · 2 barba · 4 aretes · 8 bigote · 16 pecas), tono de fondo, tono de ropa] */
  const SKIN=["#f6d7c3","#eec1a0","#d9a27d","#c08660","#9a6545","#6f4630"],SKIND=["#e2b9a0","#d8a27f","#bf855f","#a36b47","#7f4f33","#573521"];
  const HAIR=["#2b2220","#4a2f22","#6b4430","#c99a55","#a2512c","#b8b4ae","#e4e0da"];
  const cache={};
  function svg(sp){const [sk,hs,hc,x,bg,sh]=sp,S=SKIN[sk%6],SD=SKIND[sk%6],H=HAIR[hc%7],o=[];
    o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 6 88 88"><rect width="100" height="100" fill="hsl(${bg} 10% 91%)"/>`);
    /* sin burbujas decorativas en el borde: el círculo del avatar las cortaba */
    /* pelo de atrás */
    if(hs===2||hs===8)o.push(`<path d="M27 42Q26 16 50 16Q74 16 73 42L76 80Q50 90 24 80Z" fill="${H}"/>`);
    if(hs===7)o.push(`<path d="M27 42Q27 17 50 17Q73 17 73 42L73 63Q50 68 27 63Z" fill="${H}"/>`);
    if(hs===3)o.push(`<ellipse cx="71" cy="58" rx="6" ry="14" fill="${H}"/>`);
    /* ropa y cuello */
    o.push(`<path d="M14 100Q17 75 50 72Q83 75 86 100Z" fill="hsl(${sh} 12% 34%)"/><rect x="44" y="58" width="12" height="16" rx="5" fill="${SD}"/>`);
    o.push(`<path d="M43 73L50 81L57 73" fill="none" stroke="hsl(${sh} 50% 38%)" stroke-width="2" stroke-linejoin="round"/>`);
    /* orejas y cara */
    o.push(`<ellipse cx="31" cy="47" rx="3.6" ry="5" fill="${SD}"/><ellipse cx="69" cy="47" rx="3.6" ry="5" fill="${SD}"/><ellipse cx="50" cy="45" rx="19" ry="22" fill="${S}"/>`);
    if(x&4)o.push(`<circle cx="31" cy="54" r="2" fill="#e8b93c"/><circle cx="69" cy="54" r="2" fill="#e8b93c"/>`);
    /* barba */
    if(x&2)o.push(`<path d="M31 47Q32 67 50 69Q68 67 69 47Q66 58 58 60Q50 63 42 60Q34 58 31 47Z" fill="${H}"/>`);
    /* pelo de adelante */
    const F={0:"M31 42Q30 20 50 19Q70 20 69 42Q66 31 58 29Q48 33 36 31Q32 35 31 42Z",1:"M31 44Q29 19 52 19Q71 21 69 40Q63 28 44 30Q36 32 31 44Z",2:"M31 47Q30 20 50 20Q70 20 69 47Q66 30 50 27Q34 30 31 47Z",
      3:"M31 42Q31 20 50 20Q69 20 69 42Q64 28 50 27Q36 28 31 42Z",4:"M31 42Q31 20 50 20Q69 20 69 42Q64 28 50 27Q36 28 31 42Z",7:"M31 45Q30 19 50 19Q70 19 69 45Q68 34 62 31L38 31Q32 34 31 45Z",8:"M31 46Q32 21 52 20Q70 21 69 46Q60 27 40 33Z"}[hs];
    if(F)o.push(`<path d="${F}" fill="${H}"/>`);
    if(hs===4)o.push(`<circle cx="50" cy="16" r="8" fill="${H}"/>`);
    if(hs===5)[[33,34,8],[38,26,8],[47,22,8],[56,22,8],[64,27,8],[68,35,7],[31,42,5],[69,42,5],[42,25,6],[60,24,6]].forEach(([a,b,r])=>o.push(`<circle cx="${a}" cy="${b}" r="${r}" fill="${H}"/>`));
    if(hs===6)o.push(`<path d="M31 49Q29 38 34 33L36 45Z" fill="${H}"/><path d="M69 49Q71 38 66 33L64 45Z" fill="${H}"/>`);
    /* cejas, ojos, nariz, mejillas, boca */
    const B=hc>=5?"#8d8781":HAIR[Math.min(hc,2)];
    o.push(`<path d="M38.5 40Q43 37.6 46.5 39.6M53.5 39.6Q57 37.6 61.5 40" fill="none" stroke="${B}" stroke-width="1.8" stroke-linecap="round"/>`);
    o.push(`<ellipse cx="43" cy="46" rx="2.3" ry="2.7" fill="#2a1d17"/><ellipse cx="57" cy="46" rx="2.3" ry="2.7" fill="#2a1d17"/><circle cx="43.8" cy="45.1" r=".8" fill="#fff"/><circle cx="57.8" cy="45.1" r=".8" fill="#fff"/>`);
    o.push(`<path d="M50 48Q48.3 53 51 53.6" fill="none" stroke="${SD}" stroke-width="1.6" stroke-linecap="round"/>`);
    o.push(`<circle cx="38.5" cy="53" r="3.4" fill="#ff7b7b" opacity=".22"/><circle cx="61.5" cy="53" r="3.4" fill="#ff7b7b" opacity=".22"/>`);
    if(x&16)[[37,51],[39.5,53],[36,54],[63,51],[60.5,53],[64,54]].forEach(([a,b])=>o.push(`<circle cx="${a}" cy="${b}" r=".7" fill="#a0603f" opacity=".7"/>`));
    if(x&8)o.push(`<path d="M42.5 56.5Q50 52.5 57.5 56.5Q50 55 42.5 56.5Z" fill="${H}"/>`);
    o.push((sp[0]+sp[1]+sp[4])%3?`<path d="M44 57.5Q50 62.5 56 57.5" fill="none" stroke="#8a3b33" stroke-width="2" stroke-linecap="round"/>`:`<path d="M44 57Q50 64 56 57Z" fill="#8a3b33"/><path d="M45.5 57.6Q50 59 54.5 57.6" fill="none" stroke="#fff" stroke-width="1.4"/>`);
    if(hc>=5)o.push(`<path d="M35.5 50Q35 53 36.5 55M64.5 50Q65 53 63.5 55" fill="none" stroke="${SD}" stroke-width="1" opacity=".8"/>`);
    if(x&1)o.push(`<g fill="none" stroke="#263040" stroke-width="1.7"><circle cx="43" cy="46" r="5.6"/><circle cx="57" cy="46" r="5.6"/><path d="M48.6 46h2.8M37.4 45l-5-1.5M62.6 45l5-1.5"/></g>`);
    o.push("</svg>");return o.join("")}
  const url=sp=>{const k=String(sp);return cache[k]||(cache[k]="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg(sp)))};

  /* ---------- Personas ----------
     id, usuario, nombre, bio, público, avatar, cartera [símbolo, %, ganancia %], total en dólares, racha (meses seguidos) */
  const P=[
    ["u1","valen_invierte","Valentina Ríos","Medellín 🇨🇴 · Ingeniera. Invierto cada mes lo mismo y aprendo en el camino.",true,[1,2,1,4,330,200],[["VOO",45,38.2],["NVDA",25,310.4],["BTC-USD",15,121.5],["CASH",15,null]],6200,14],
    ["u2","andres_dca","Andrés Mejía","Bogotá 🇨🇴 · Lo aburrido funciona: S&P 500 y paciencia.",false,[2,0,0,2,200,215],[["VOO",70,22.1],["QQQ",20,30.8],["CASH",10,null]],2400,24],
    ["u3","caro_cripto","Carolina Paz","Santiago 🇨🇱 · Cripto con cabeza fría. Nunca más de lo que puedo perder.",true,[0,3,4,20,280,330],[["BTC-USD",40,85.3],["ETH-USD",30,-12.4],["SOL-USD",15,44.0],["CASH",15,null]],3100,3],
    ["u4","juanes_ahorra","Juan Esteban","Cali 🇨🇴 · Empezando con poquito. Estudio contaduría.",false,[3,1,0,0,150,25],[["VOO",100,4.2]],180,1],
    ["u5","mafe_tech","María Fernanda","Guadalajara 🇲🇽 · Tecnología a largo plazo. Leo informes antes de decidir.",true,[2,8,1,1,250,265],[["NVDA",30,95.0],["MSFT",25,41.7],["AAPL",20,18.3],["GOOGL",15,27.9],["AMZN",10,-3.1]],8900,8],
    ["u6","don_hernan","Hernán Salgado","Rosario 🇦🇷 · Jubilado. Empresas que pagan dividendos y un cuaderno donde anoto todo.",true,[0,6,6,9,40,210],[["KO",25,31.0],["JNJ",20,8.4],["PG",20,19.6],["SCHD",25,12.2],["CASH",10,null]],15400,36],
    ["u7","lupita_aprende","Guadalupe Torres","CDMX 🇲🇽 · Recién empiezo y me da miedo equivocarme. Aquí para aprender.",true,[2,4,0,4,320,340],[["VOO",80,1.2],["CASH",20,null]],95,1],
    ["u8","rodrigo_etf","Rodrigo Vial","Valparaíso 🇨🇱 · ETFs globales, rebalanceo una vez al año y nada más.",true,[1,1,2,3,190,140],[["VT",40,24.5],["VEA",20,15.1],["VWO",20,6.8],["CASH",20,null]],11200,19],
    ["u9","cami_notas","Camila Herrera","Lima 🇵🇪 · Comparto lo que aprendo: resúmenes de libros y conceptos en simple.",true,[1,7,1,1,45,270],[["VT",60,12.3],["IVV",30,18.0],["CASH",10,null]],2100,9],
    ["u10","thiago_btc","Thiago Almeida","São Paulo 🇧🇷 · Cripto, pero solo una parte. Aprendí a no mirar el precio en días locos.",true,[4,5,0,0,160,10],[["BTC-USD",35,64.0],["ETH-USD",15,-8.0],["IVV",40,17.2],["CASH",10,null]],4300,6],
    ["u11","marisol_div","Marisol Quispe","Arequipa 🇵🇪 · Dividendos y paciencia. Mamá de dos.",true,[3,2,0,4,15,300],[["KO",20,14.0],["PEP",20,6.5],["JNJ",20,4.1],["SCHD",30,9.9],["CASH",10,null]],5600,15],
    ["u12","pablo_madrid","Pablo Ortega","Madrid 🇪🇸 · Fondos indexados desde 2021. Lo difícil no es elegir, es no tocarlo.",true,[0,1,2,2,210,0],[["VT",70,21.4],["VWO",10,3.2],["CASH",20,null]],9800,48],
    ["u13","nuria_bcn","Núria Puig","Barcelona 🇪🇸 · Empresas aburridas para dormir tranquila 😴",true,[0,7,5,1,350,180],[["PG",20,22.1],["KO",15,18.0],["JNJ",15,2.5],["PEP",15,5.0],["WMT",15,40.2],["CASH",20,null]],21000,52],
    ["u14","seba_mx","Sebastián Ruiz","Monterrey 🇲🇽 · Estudiante. Poquito cada mes, lo importante es el hábito.",true,[2,0,1,0,120,230],[["VOO",60,9.0],["MELI",20,14.5],["CASH",20,null]],310,5],
    ["u15","ines_pasito","Inés Cárdenas","Manizales 🇨🇴 · Mi nieta me enseñó a usar la app. Voy paso a paso.",true,[1,4,6,5,300,350],[["VOO",50,7.7],["KO",20,10.1],["CASH",30,null]],2600,2],
    ["u16","fer_cuidadosa","Fernanda Lagos","Concepción 🇨🇱 · Tres meses invirtiendo. Cada caída me pone nerviosa, estoy aprendiendo a manejarlo.",true,[0,2,3,4,10,320],[["VOO",70,-2.1],["CASH",30,null]],700,3],
    ["u17","nico_largo","Nicolás Ferreyra","Córdoba 🇦🇷 · Diez años invirtiendo. Largo plazo y dólares.",true,[1,0,1,3,230,20],[["SPY",50,88.0],["QQQ",20,120.0],["GGAL",10,35.0],["CASH",20,null]],13800,30],
    ["u18","dani_dividendos","Daniela Souza","Belo Horizonte 🇧🇷 · Dividendos de empresas brasileñas y de afuera.",true,[3,8,0,4,100,280],[["ITUB",25,20.0],["PBR",10,-6.0],["VALE",10,-11.0],["SCHD",35,8.8],["CASH",20,null]],6400,12],
    ["u19","mateo_curioso","Mateo Rincón","Barranquilla 🇨🇴 · 20 años. Antes de comprar algo, quiero entender cómo gana dinero.",true,[4,0,0,0,50,250],[["MELI",40,6.0],["VOO",40,5.5],["CASH",20,null]],420,4],
    ["u20","ana_profe","Ana Beltrán","Puebla 🇲🇽 · Profesora. Enseño finanzas básicas a mis estudiantes (y a mí misma).",true,[2,3,1,5,30,200],[["VOO",50,26.0],["VT",30,19.0],["CASH",20,null]],7300,27],
    ["u21","lucho_cripto","Luis Chávez","Trujillo 🇵🇪 · Aprendí a la mala con cripto. Hoy es menos del 10 % de lo que tengo.",true,[3,0,0,10,260,160],[["VOO",60,18.0],["BTC-USD",8,40.0],["CASH",32,null]],3900,11],
    ["u22","sofi_ahorra","Sofía Domínguez","Mendoza 🇦🇷 · Ahorro en dólares todos los meses aunque sea poquito.",true,[0,3,2,16,170,330],[["VOO",40,6.0],["CASH",60,null]],880,7],
    ["u23","jose_constante","José Manuel Prieto","Sevilla 🇪🇸 · 15 años aportando lo mismo cada mes. No soy experto en nada, solo constante.",true,[1,6,5,1,220,30],[["VT",80,112.0],["CASH",20,null]],48000,60],
    ["u24","karen_finanzas","Karen Ospina","Pereira 🇨🇴 · Mamá, contadora. Primero el fondo de emergencia, después lo demás.",true,[2,7,0,4,340,190],[["VOO",30,2.0],["CASH",70,null]],2500,2],
    ["u25","gabi_tech","Gabriel Moraes","Curitiba 🇧🇷 · Me gusta entender la tecnología detrás de las empresas.",true,[1,1,0,3,200,260],[["ASML",20,12.0],["TSM",20,48.0],["MSFT",30,33.0],["CASH",30,null]],5200,6],
    ["u26","vale_chile","Valeria Muñoz","Santiago 🇨🇱 · ETFs y mucha lectura. Intento revisar la cartera solo los domingos.",true,[1,2,0,0,280,150],[["VT",50,14.0],["VEA",20,9.0],["CASH",30,null]],1900,10],
    ["u27","tomas_miedo","Tomás Aguirre","La Plata 🇦🇷 · Tengo ahorros guardados y no me animo. Leyendo mucho.",true,[0,1,3,16,210,90],[["CASH",100,null]],0,0],
    ["u28","paola_viajes","Paola Medina","Cusco 🇵🇪 · Una cuenta para viajar y otra que no toco ✈️",true,[3,3,1,4,180,10],[["VOO",50,15.0],["CASH",50,null]],3300,8],
    ["u29","ricardo_60","Ricardo Benítez","Querétaro 🇲🇽 · A mis 61, prefiero que lo que tengo no se mueva tanto.",true,[2,6,5,11,40,220],[["JNJ",20,6.0],["PG",20,11.0],["KO",20,9.0],["GLD",10,30.0],["CASH",30,null]],30500,40],
    ["u30","clara_aprende","Clara Jiménez","Valencia 🇪🇸 · Explico los conceptos que me costaron, por si a alguien le sirven.",true,[0,8,4,16,300,170],[["VT",70,10.5],["CASH",30,null]],1400,6]];
  const people=P.map(([user_id,usuario,nombre,bio,publico,ilus])=>({user_id,usuario,nombre,bio,publico,mostrar:{reparto:true,ganancia:true,ilus}}));
  const C={},TOT={},RA={};P.forEach(r=>{C[r[0]]=r[6];TOT[r[0]]=r[7];RA[r[0]]=r[8]});

  /* ---------- Publicaciones: [persona, texto, símbolo, hace cuántas horas, movimiento] ---------- */
  const POSTS=[
    ["u1","Compré Nvidia en 2023 sin saber mucho. Hoy va +310 %, pero aprendí que fue más suerte que análisis: ya es el 25 % de mi cartera y eso me preocupa.","NVDA",5,{s:"NVDA",k:"bien",g:310.4}],
    ["u2","Llevo 2 años metiendo lo mismo cada mes en el S&P 500. Lo que más me sirvió fue no mirar el precio todos los días.","VOO",20,null],
    ["u3","El día que Ethereum bajó 12 % no vendí. Me recordé por qué lo compré y que solo es el 30 % de lo que tengo.","ETH-USD",30,{s:"ETH-USD",k:"aguanto",g:-12.4}],
    ["u5","Leí el último informe de Microsoft: la nube creció de nuevo. Lo anoté en mis notas antes de decidir nada.","MSFT",50,null],
    ["u1","Consejo que me dieron y me sirvió: primero un fondo de emergencia, después invertir.",null,80,null],
    ["u7","Hoy hice mi primera compra: 20 dólares en VOO. Me temblaban las manos 😅 Sé que puede bajar, por eso empecé con lo que no necesito este mes.","VOO",3,{s:"VOO",k:"compre"}],
    ["u6","Cobré los dividendos del trimestre de Coca-Cola y Johnson & Johnson. Poquito, pero llega solo. Los reinvierto y anoto todo en mi cuaderno, como hace 30 años.","KO",9,null],
    ["u9","Resumen de lo que aprendí este mes 📚\n1) Un ETF es una canasta con muchas empresas.\n2) Las comisiones pequeñas pesan mucho en 20 años.\n3) Si no entiendo algo, no lo compro.",null,14,null],
    ["u10","Bitcoin se movió 8 % en un día y yo… nada. Aprendí a no abrir la app en esos días. Lo que tengo en cripto es una parte chica de todo.","BTC-USD",26,{s:"BTC-USD",k:"aguanto",g:64}],
    ["u12","En España también se puede ir poco a poco con fondos indexados. Llevo 4 años aportando cada mes y lo que más me ha costado no es elegir, es no tocarlo.","VT",36,null],
    ["u13","Me preguntaron por qué tengo empresas aburridas. Porque duermo bien 😴 Ojo: los dividendos no son seguros, las empresas también los recortan.","PG",44,null],
    ["u16","¿A alguien más le da miedo ver números en rojo? Tengo 3 meses invirtiendo y cada caída me deja pensando todo el día.",null,6,null],
    ["u20","Para mis estudiantes (y para quien le sirva), 3 preguntas antes de invertir:\n¿Tengo deudas caras?\n¿Tengo ahorro para emergencias?\n¿Entiendo lo que voy a comprar?",null,60,null],
    ["u21","Hace dos años metí casi todo en una cripto que según un video \"iba a explotar\". Perdí el 70 %. Hoy cripto es menos del 10 % de lo que tengo y no sigo a nadie que prometa nada.",null,70,null],
    ["u22","Mi meta de este año: ahorrar en dólares todos los meses aunque sea poquito. Llevo 11 de 12 ✅ Falta diciembre, el mes más difícil 🎄",null,12,null],
    ["u8","Revisé mi reparto: 60 % mundo desarrollado, 20 % emergentes, 20 % efectivo. Lo hago una vez al año, no más.","VEA",90,null],
    ["u14","Estudiante y con 500 pesos mexicanos al mes. No es mucho, pero para mí lo importante es el hábito.",null,18,null],
    ["u11","Mi papá decía: \"no pongas todos los huevos en la misma canasta\". Recién ahora entiendo que hablaba de diversificar 🥚🧺",null,100,null],
    ["u25","Leí el informe de ASML y entendí la mitad 😂 Lo que me quedó claro: hacen las máquinas con las que se fabrican los chips.","ASML",48,null],
    ["u24","Primer paso cumplido: fondo de emergencia de 3 meses ✅ Tardé un año y medio. Ahora sí empiezo a invertir, despacio.",null,22,null],
    ["u17","Diez años invirtiendo y lo que más me sirvió fue no vender en los pánicos. Lo digo con todos los nervios que pasé, no es fácil.","SPY",130,null],
    ["u18","Dividendos de Itaú este mes. Petrobras la tengo pero es poquito: depende mucho del petróleo y del gobierno.","ITUB",75,null],
    ["u23","Llevo 15 años aportando lo mismo cada mes. No soy experto en nada. Solo constante.","VT",160,null],
    ["u26","Pregunta honesta: ¿ustedes revisan su cartera todos los días? Yo estoy intentando hacerlo solo los domingos.",null,4,null],
    ["u27","Tengo ahorros guardados y no me animo a invertirlos. Leo y leo y me paralizo. ¿Cómo empezaron ustedes?",null,2,null],
    ["u28","Separé dos cuentas: una para viajar y otra que no toco. Así no me tienta sacar lo invertido para un pasaje ✈️",null,55,null],
    ["u29","A mis 61, mi prioridad es que lo que tengo no se mueva tanto. Lo hablé con un asesor antes de cambiar nada.","JNJ",180,null],
    ["u30","Conceptos que me costaron, en simple:\n• Interés compuesto: ganas sobre lo que ya ganaste.\n• Volatilidad: qué tanto se mueve el precio.\n• Comisión: lo que te cobran por comprar o por mantener.",null,28,null],
    ["u15","Mi nieta me enseñó a usar esta app. Llevo 2 meses anotando todo. Me gusta ver el reparto en la dona 🍩",null,40,null],
    ["u19","Compré mi primera acción de Mercado Libre. La uso todos los días y quise entender cómo gana dinero la empresa antes de comprar.","MELI",8,{s:"MELI",k:"compre"}],
    ["u4","Abrí mi cuenta en el bróker. Mañana anoto mi primera compra 🙈",null,1,null],
    ["u3","Cripto: si no lo puedes perder, no lo metas. Lo repito para mí misma 😅","BTC-USD",110,null],
    ["u5","Nvidia bajó 5 % hoy y vi veinte mensajes de pánico. Para mí nada cambió en la empresa desde ayer.","NVDA",15,null],
    ["u9","Libro que me cambió la forma de ver el dinero: «El hombre más rico de Babilonia». Corto y fácil. ¿Recomendaciones?",null,120,null],
    ["u20","Hoy en clase usamos el simulador de la app con 10 años de aportes. Las caras de sorpresa con el interés compuesto 😄 (es lo que pasó antes, no una promesa).",null,26,null],
    ["u12","Recordatorio para mí: lo que pasó antes no dice nada seguro del futuro. Por eso reparto en muchas empresas.",null,210,null],
    ["u6","Hoy cumplo 3 años sin vender nada por miedo. Mi esposa dice que soy terco. Yo digo que soy constante 😄",null,250,null],
    ["u28","Alguien me preguntó si invierto lo de los viajes. No: lo que voy a usar en menos de 2 años no lo invierto.",null,300,null]];
  const posts=POSTS.map(([user_id,texto,simbolo,h,mov],i)=>({id:"d"+i,user_id,texto,simbolo,mov,h}));
  /* Fuera del español solo se muestra una selección de publicaciones, traducida (prueba con 5 personas: con la
     interfaz en inglés salían todas en español). Comentarios e historias de ejemplo solo existen en español. */
  const TRP={
    0:["Bought Nvidia in 2023 without knowing much. It’s up +310 % today, but I learned it was more luck than analysis: it’s now 25 % of my portfolio and that worries me.","Comprei Nvidia em 2023 sem saber muito. Hoje está +310 %, mas aprendi que foi mais sorte do que análise: já é 25 % da minha carteira e isso me preocupa.","J’ai acheté Nvidia en 2023 sans trop m’y connaître. Aujourd’hui +310 %, mais j’ai compris que c’était plus de la chance que de l’analyse : c’est 25 % de mon portefeuille et ça m’inquiète.","Hab 2023 Nvidia gekauft, ohne viel Ahnung. Heute +310 %, aber ich habe gelernt: eher Glück als Analyse. Jetzt sind es 25 % meines Depots, und das macht mir Sorgen."],
    1:["Two years putting the same amount into the S&P 500 every month. What helped most was not checking the price every day.","Dois anos colocando o mesmo valor todo mês no S&P 500. O que mais ajudou foi não olhar o preço todo dia.","Deux ans à mettre la même somme chaque mois dans le S&P 500. Ce qui m’a le plus aidé : ne pas regarder le cours tous les jours.","Seit zwei Jahren jeden Monat derselbe Betrag in den S&P 500. Am meisten geholfen hat: nicht täglich auf den Kurs schauen."],
    2:["The day Ethereum dropped 12 % I didn’t sell. I reminded myself why I bought it and that it’s only 30 % of what I have.","No dia em que o Ethereum caiu 12 % eu não vendi. Lembrei por que comprei e que é só 30 % do que tenho.","Le jour où Ethereum a perdu 12 %, je n’ai pas vendu. Je me suis rappelé pourquoi je l’avais acheté et que ce n’est que 30 % de ce que j’ai.","Als Ethereum 12 % fiel, habe ich nicht verkauft. Ich habe mich erinnert, warum ich es gekauft habe und dass es nur 30 % meines Geldes ist."],
    5:["Made my first purchase today: 20 dollars in VOO. My hands were shaking 😅 I know it can go down, so I started with money I don’t need this month.","Fiz minha primeira compra hoje: 20 dólares em VOO. Minhas mãos tremiam 😅 Sei que pode cair, por isso comecei com o que não preciso este mês.","Premier achat aujourd’hui : 20 dollars de VOO. J’en tremblais 😅 Je sais que ça peut baisser, alors j’ai commencé avec de l’argent dont je n’ai pas besoin ce mois-ci.","Heute mein erster Kauf: 20 Dollar in VOO. Meine Hände haben gezittert 😅 Ich weiß, es kann fallen, deshalb habe ich mit Geld angefangen, das ich diesen Monat nicht brauche."],
    7:["What I learned this month 📚\n1) An ETF is a basket of many companies.\n2) Small fees add up a lot over 20 years.\n3) If I don’t understand it, I don’t buy it.","O que aprendi este mês 📚\n1) Um ETF é uma cesta com muitas empresas.\n2) Taxas pequenas pesam muito em 20 anos.\n3) Se não entendo, não compro.","Ce que j’ai appris ce mois-ci 📚\n1) Un ETF est un panier de nombreuses entreprises.\n2) De petits frais pèsent lourd sur 20 ans.\n3) Si je ne comprends pas, je n’achète pas.","Was ich diesen Monat gelernt habe 📚\n1) Ein ETF ist ein Korb mit vielen Firmen.\n2) Kleine Gebühren wiegen über 20 Jahre schwer.\n3) Was ich nicht verstehe, kaufe ich nicht."],
    8:["Bitcoin moved 8 % in one day and I did… nothing. I learned not to open the app on those days. Crypto is a small part of everything I have.","O Bitcoin se mexeu 8 % num dia e eu… nada. Aprendi a não abrir o app nesses dias. Cripto é uma parte pequena de tudo o que tenho.","Le Bitcoin a bougé de 8 % en un jour et moi… rien. J’ai appris à ne pas ouvrir l’app ces jours-là. La crypto n’est qu’une petite partie de ce que j’ai.","Bitcoin hat sich an einem Tag um 8 % bewegt und ich … nichts. Ich öffne die App an solchen Tagen nicht mehr. Krypto ist nur ein kleiner Teil meines Geldes."],
    11:["Does anyone else get scared seeing red numbers? I’ve been investing for 3 months and every drop stays on my mind all day.","Mais alguém tem medo de ver números vermelhos? Invisto há 3 meses e cada queda me deixa pensando o dia todo.","Quelqu’un d’autre a peur des chiffres en rouge ? J’investis depuis 3 mois et chaque baisse me trotte dans la tête toute la journée.","Hat noch jemand Angst vor roten Zahlen? Ich investiere seit 3 Monaten, und jeder Rückgang beschäftigt mich den ganzen Tag."],
    12:["For my students (and anyone it helps), 3 questions before investing:\nDo I have expensive debt?\nDo I have emergency savings?\nDo I understand what I’m buying?","Para meus alunos (e para quem servir), 3 perguntas antes de investir:\nTenho dívidas caras?\nTenho reserva de emergência?\nEntendo o que vou comprar?","Pour mes élèves (et pour qui ça aide), 3 questions avant d’investir :\nAi-je des dettes chères ?\nAi-je une épargne de précaution ?\nEst-ce que je comprends ce que j’achète ?","Für meine Schüler (und alle, denen es hilft), 3 Fragen vor dem Investieren:\nHabe ich teure Schulden?\nHabe ich einen Notgroschen?\nVerstehe ich, was ich kaufe?"],
    19:["First step done: a 3-month emergency fund ✅ It took me a year and a half. Now I start investing, slowly.","Primeiro passo cumprido: reserva de emergência de 3 meses ✅ Levei um ano e meio. Agora sim começo a investir, devagar.","Première étape franchie : 3 mois d’épargne de précaution ✅ Il m’a fallu un an et demi. Maintenant je commence à investir, doucement.","Erster Schritt geschafft: Notgroschen für 3 Monate ✅ Hat anderthalb Jahre gedauert. Jetzt fange ich an zu investieren, langsam."],
    23:["Honest question: do you check your portfolio every day? I’m trying to do it only on Sundays.","Pergunta sincera: vocês olham a carteira todo dia? Estou tentando fazer isso só aos domingos.","Question honnête : vous regardez votre portefeuille tous les jours ? J’essaie de le faire seulement le dimanche.","Ehrliche Frage: Schaut ihr jeden Tag ins Depot? Ich versuche, es nur sonntags zu tun."],
    24:["I have savings put away and can’t bring myself to invest them. I read and read and freeze. How did you start?","Tenho economias guardadas e não tenho coragem de investir. Leio, leio e travo. Como vocês começaram?","J’ai de l’épargne de côté et je n’ose pas l’investir. Je lis, je lis et je bloque. Comment avez-vous commencé ?","Ich habe Ersparnisse und traue mich nicht, sie anzulegen. Ich lese und lese und erstarre. Wie habt ihr angefangen?"],
    32:["Nvidia fell 5 % today and I saw twenty panic messages. For me, nothing changed in the company since yesterday.","A Nvidia caiu 5 % hoje e vi vinte mensagens de pânico. Para mim, nada mudou na empresa desde ontem.","Nvidia a baissé de 5 % aujourd’hui et j’ai vu vingt messages de panique. Pour moi, rien n’a changé dans l’entreprise depuis hier.","Nvidia ist heute 5 % gefallen und ich habe zwanzig Panik-Nachrichten gesehen. Für mich hat sich an der Firma seit gestern nichts geändert."]};
  const postsFor=lang=>{const k=["en","pt","fr","de"].indexOf(lang);if(k<0)return posts;return posts.filter((p,i)=>TRP[i]).map(p=>({...p,texto:TRP[+p.id.slice(1)][k]}))};
  /* Grupos de ejemplo: nombre y de qué se trata, en cada idioma (sus mensajes de ejemplo están en español) */
  const GTX={g1:[["Constantes 🌱","Steady ones 🌱","Constantes 🌱","Les réguliers 🌱","Die Beständigen 🌱"],["Cada mes cuentan si hicieron su aporte, sin mirar el precio.","Each month they share whether they made their contribution, without watching the price.","Todo mês contam se fizeram o aporte, sem olhar o preço.","Chaque mois, ils disent s’ils ont fait leur versement, sans regarder le cours.","Jeden Monat erzählen sie, ob sie eingezahlt haben, ohne auf den Kurs zu schauen."]],
    g2:[["Aprendiendo juntos 📚","Learning together 📚","Aprendendo juntos 📚","Apprendre ensemble 📚","Gemeinsam lernen 📚"],["Una profesora y sus estudiantes explican conceptos en simple.","A teacher and her students explain concepts simply.","Uma professora e seus alunos explicam conceitos de forma simples.","Une professeure et ses élèves expliquent des notions simplement.","Eine Lehrerin und ihre Schüler erklären Begriffe einfach."]]};

  /* ---------- Comentarios: [publicación, persona, texto, horas después de publicar] ---------- */
  const COM=[[0,"u2","Me pasó igual con Apple. Repartir me dejó dormir tranquilo.",1],[0,"u3","¿Y vas a vender una parte o solo dejar de comprar?",2],[0,"u5","Lo de reconocer la suerte es muy honesto 👏",3.5],
    [1,"u5","Lo de no mirar el precio a diario es clave.",4],[1,"u23","Así llevo 15 años. Aburrido y tranquilo.",8],
    [2,"u1","Bien ahí. Eso es lo más difícil.",6],[2,"u10","Me identifico 100 %. Esos días no abro nada.",9],
    [3,"u25","¿Dónde lees los informes? ¿En la página de la empresa?",5],[3,"u5","@gabi_tech sí, en la sección de inversionistas. Al principio no entendía nada 😂",6],
    [5,"u9","¡Felicitaciones por dar el paso! Lo de empezar con lo que no necesitas es muy sabio 🌱",.4],[5,"u20","Así se empieza. Anota por qué lo compraste, te va a servir el día que baje.",.8],[5,"u16","Yo también tiemblo cada vez 😅 Te entiendo.",1.2],[5,"u15","¡Bienvenida! Yo empecé hace dos meses a mis 68.",1.6],
    [6,"u11","¡Qué lindo lo del cuaderno! Yo uso una hoja de cálculo pero es lo mismo.",1],[6,"u29","Igual que yo. Reinvertir sin pensarlo mucho.",3],
    [7,"u30","El punto 3 debería estar en todas partes.",2],[7,"u7","Gracias, Cami. El punto 2 no lo sabía 🙏",3],[7,"u26","Guardado 🔖",5],
    [8,"u21","Ojalá lo hubiera aprendido antes 😅",2],[8,"u3","Eso: una parte chica y no mirar.",4],
    [9,"u8","Lo de no tocarlo es lo más difícil, totalmente.",3],[9,"u23","Paciencia, Pablo. Los primeros años son los más raros.",10],
    [10,"u6","Bien dicho lo de los recortes. Me pasó con una empresa en 2020.",5],
    [11,"u20","Es normal, Fer. A mí me ayudó mirar menos y recordar para qué estoy invirtiendo.",.5],[11,"u7","Somos dos 🫂",.8],[11,"u17","Diez años y todavía me pasa. Con el tiempo pesa menos.",1.5],[11,"u24","¿Tienes fondo de emergencia? A mí me tranquilizó mucho.",2.2],
    [12,"u9","Las voy a usar con mi hermana, gracias profe.",6],[12,"u14","La primera me dolió 😬 Estoy pagando la tarjeta primero.",9],
    [13,"u10","Gracias por contarlo. Sirve más que mil videos.",4],[13,"u3","Te admiro por compartirlo.",8],
    [14,"u28","¡Vamos que falta poco! 💪",2],[14,"u12","Diciembre es el jefe final 😂",3],
    [16,"u19","Igual yo. El hábito primero 🙌",3],[16,"u2","Así empecé. Lo pequeño suma.",6],
    [17,"u13","Tu papá sabía 😄",8],
    [18,"u5","Jaja la mitad ya es mucho. Yo entendí un tercio la primera vez.",4],
    [19,"u20","¡Eso es lo más importante! Felicitaciones, Karen.",1],[19,"u15","Qué bonito ejemplo para tus hijos.",3],[19,"u16","Yo estoy en eso, me falta un mes 💪",5],
    [20,"u1","Gracias por la honestidad sobre los nervios.",10],
    [22,"u12","Ídolo, José Manuel 🙌",12],[22,"u8","La constancia no sale en las noticias, pero es lo que más pesa.",20],
    [23,"u2","Una vez al mes, cuando hago el aporte. Nada más.",.6],[23,"u8","Una vez al año 😅",1],[23,"u16","Todos los días… estoy intentando dejarlo.",1.8],
    [24,"u9","Yo empecé con muy poquito, lo que no me dolía perder, solo para aprender cómo se siente.",.3],[24,"u22","Te entiendo. A mí me ayudó primero tener ahorro para emergencias.",.6],[24,"u20","No hay apuro. Leer está bien; ponte una fecha para decidir y que no sea eterno 😉",1],
    [25,"u22","¡Idea robada! 😂",6],
    [27,"u7","Lo de volatilidad nunca lo había entendido así. Gracias Clara.",3],[27,"u4","Lo voy a copiar en mis notas.",5],
    [28,"u24","¡Qué lindo, Inés! Saludos a su nieta.",4],[28,"u6","Bienvenida al club de los que anotamos todo 📒",6],
    [29,"u5","Me gusta que primero quisiste entender la empresa.",2],[29,"u14","También la tengo, poquito.",3],
    [32,"u1","Exacto. Ayer era la misma empresa.",2],[32,"u16","Esto me ayudó hoy, gracias.",4],
    [33,"u30","«Padre rico, padre pobre» es fácil también, aunque no estoy de acuerdo con todo.",10],[33,"u11","El de Babilonia se lo regalé a mi hijo.",30],
    [34,"u9","¡Qué buena clase! Me hubiera encantado tenerla en el colegio.",3],
    [36,"u29","Terco y constante, como yo 😄",20]];
  const comments=COM.map(([pi,user_id,texto,dh],i)=>({id:"c"+i,post_id:"d"+pi,user_id,texto,h:Math.max(.05,POSTS[pi][3]-dh)}));

  /* ---------- Reacciones: repartidas de forma fija (no cambian entre visitas) ---------- */
  const R=["util","util","util","util","fuego","aplauso","cerebro","abrazo","ups","❤️","🙌","😂"];
  const likes=[];{let s=7;const rnd=()=>(s=(s*9301+49297)%233280)/233280;
    posts.forEach((p,i)=>{const n=2+Math.floor(rnd()*(p.h<48?14:9)),pool=people.map(x=>x.user_id).filter(u=>u!==p.user_id).sort(()=>rnd()-.5).slice(0,n);
      pool.forEach(u=>{let e=R[Math.floor(rnd()*R.length)];if(/miedo|nerviosa|rojo|perdí|tiembl/i.test(p.texto)&&rnd()<.5)e="abrazo";if(/aprend|resumen|concepto|pregunta/i.test(p.texto)&&rnd()<.4)e="cerebro";likes.push([p.id,u,e])})})}

  /* ---------- Historias (24 h): [persona, texto, movimiento, hace cuántas horas] ---------- */
  const STORIES=[["u1","Nvidia me tiene feliz, pero ya pesa mucho. Pensando en repartir.",{s:"NVDA",k:"bien",g:310.4},2],["u1","Mi aporte de cada mes, puntual.",{s:"VOO",k:"compre",g:38.2},1],
    ["u3","Compré Ethereum justo en el pico. Qué error, pero aguanto.",{s:"ETH-USD",k:"mal",g:-12.4},4],["u5","Microsoft sigue firme.",{s:"MSFT",k:"compre",g:41.7},7],["u2","Ni miro el precio.",{s:"VOO",k:"aguanto",g:22.1},10],
    ["u7","¡Mi primera compra! 🥹",{s:"VOO",k:"compre"},2.5],["u10","Día movido. Respiro y sigo.",{s:"BTC-USD",k:"aguanto",g:64},5],["u6","Reinvertí los dividendos.",{s:"KO",k:"compre",g:31},7.5],
    ["u16","Bajó todo hoy. Cierro la app y salgo a caminar.",{s:"VOO",k:"mal",g:-2.1},11],["u24","Primer aporte después del fondo de emergencia ✅",{s:"VOO",k:"compre"},3],
    ["u20","Ni compro ni vendo: aguanto.",{s:"VOO",k:"aguanto",g:26},9],["u26","Aporte del mes, domingo como siempre.",{s:"VEA",k:"compre",g:9},13],["u9","Me fue bien este año, pero sé que no siempre será así.",{s:"VT",k:"bien",g:12.3},16],
    ["u12","Aporte automático hecho. Ni lo pienso.",{s:"VT",k:"compre",g:21.4},6],["u19","Primera acción de una empresa que uso.",{s:"MELI",k:"compre",g:6},8]];
  const stories=STORIES.map(([user_id,texto,mov,h],i)=>({id:"h"+i,user_id,texto,simbolo:mov.s,mov,h}));

  /* ---------- Amistades de "yo" y solicitudes ---------- */
  const amigos=[["u1","yo","cercano"],["yo","u1","amigo"],["u2","yo","amigo"],["yo","u2","amigo"],...["u6","u7","u9","u12","u20","u24","u26","u8","u10","u16"].flatMap(u=>[[u,"yo","amigo"],["yo",u,"amigo"]])];
  const sol=[["u4","yo"],["u27","yo"]];
  /* Constancia: quiénes ya anotaron una compra este mes (los demás la anotaron hasta el mes pasado) e invitaciones a "racha juntos" */
  const mes=["u1","u7","u12","u26","u23","u13"],parSol=[["u26","yo"]];

  /* ---------- Chats (con "yo") y grupos donde hablan entre ellas ----------
     [de, a, texto, hace cuántas horas, leído?, adjunto] — "yo" es la persona que usa la app */
  const DM=[
    ["u1","yo","¡Hola! Vi que empezaste con VOO 🙌 ¿Cada cuánto vas a meterle?",26,1],["yo","u1","Cada mes, poquito. ¿Tú también?",25.5,1],["u1","yo","Sí, el mismo día siempre. Así no lo pienso mucho.",25,1],
    ["u1","yo","Mira esto:",3,0],["u1","yo","",3,0,{t:"asset",s:"VOO"}],
    ["u2","yo","Lo aburrido funciona 😄",30,1],["yo","u2","Jajaja ese debería ser tu lema",29.8,1,null,5],["u2","yo","Ya es mi bio 😎",29.5,1],
    ["u7","yo","Holaa, perdón que te escriba 🙈 ¿Tú también te asustaste la primera vez que bajó?",1.2,0],["u7","yo","Hoy hice mi primera compra y ya estoy mirando el precio cada 5 minutos 😅",1.1,0],
    ["u9","yo","Te dejo el resumen que hice del libro de Babilonia, por si te sirve 📚",50,1],["yo","u9","¡Gracias Cami! Lo leo esta semana",49,1],["u9","yo","Cuéntame qué te pareció 😊",48.5,1],
    ["u6","yo","Buenas. Vi su pregunta sobre los dividendos. Yo los anoto en un cuaderno: fecha, empresa y cuánto. Así veo si alguna los recorta.",120,1],["yo","u6","¡Muchas gracias don Hernán! Voy a empezar a hacerlo",118,1],["u6","yo","A la orden. Despacito y con calma.",117,1],
    ["u24","yo","¡Hola! ¿Cuántos meses de gastos tienes en tu fondo de emergencia?",7,1],["yo","u24","Como dos, quiero llegar a tres",6.5,1],["u24","yo","¡Vas muy bien! Yo tardé un año y medio 💪",5.2,0],["u24","yo","",5.1,0,{t:"post",id:"d19",u:"karen_finanzas",x:"Primer paso cumplido: fondo de emergencia de 3 meses ✅"}],
    ["u12","yo","",72,1,{t:"post",id:"d9",u:"pablo_madrid",x:"En España también se puede ir poco a poco con fondos indexados…",s:"VT"}],["u12","yo","Esto que escribí te puede servir 🙂",72,1],["yo","u12","¡Gracias Pablo!",70,1],
    ["yo","u20","Profe, ¿me pasas el ejercicio del simulador que hicieron en clase?",40,1],["u20","yo","¡Claro! Es simple: pones lo que aportas al mes y miras 10 años hacia atrás. Lo importante es ver cómo pesan los años, no el número final.",39,1],
    ["u26","yo","¿Tú revisas la cartera todos los días? 😅",4.5,1],["yo","u26","Intento que no jaja",4.3,1],["u26","yo","Domingo, solo domingo. Nos vigilamos 👀",4.1,1]];
  const GROUPS=[{id:"g1",usuario:"g_constantes",nombre:"Constantes 🌱",miembros:["u1","u2","u8","u26","yo"],ilus:[0,0,0,0,140,140]},
    {id:"g2",usuario:"g_aprendiendo",nombre:"Aprendiendo juntos 📚",miembros:["u7","u9","u20","u16","yo"],ilus:[0,0,0,0,45,45]}];
  const GM=[
    ["u8","g1","Recordatorio de los 5 de cada mes: aporte hecho ✅",28,1],["u2","g1","Hecho ✅",27.5,1],["u26","g1","Hecho, y sin mirar el precio 😇",27,1],["u1","g1","¡Hecho! ¿Alguien más se dio cuenta de que Nvidia pesa demasiado en mi cartera? 😂",26,1],
    ["u8","g1","Pasa. Yo una vez al año miro si algo se fue muy arriba del reparto que quiero.",25.5,1,3],["u2","g1","Yo ni toco, pero yo solo tengo dos cosas 😄",25,1],["u26","g1","Me encanta este grupo, es lo opuesto a los grupos de \"señales\" jajaja",2.4,0],["u1","g1","Aquí nadie promete nada 😂",2.2,0],
    ["u20","g2","Les dejo la tarea de la semana: anotar en una línea por qué tienen cada inversión 📝",48,1],["u7","g2","Uy, la mía sería \"porque la vi en un video\" 🙈",47,1],["u9","g2","Jaja por algo se empieza. Después le agregas qué hace la empresa",46.5,1],
    ["u16","g2","Hoy bajó todo y casi vendo. Al final no hice nada.",9,1],["u20","g2","¡Bien, Fer! Lo importante es que lo pensaste antes de actuar.",8.8,1],["u7","g2","Yo hice lo mismo 🫂",8.5,1],
    ["u9","g2","¿Alguien quiere que hagamos un resumen de conceptos en simple? Yo me ofrezco con «interés compuesto»",.9,0]];
  /* Comunidad de ejemplo: un tema con varios grupos. Ya estás en "General"; a los otros te puedes unir. */
  GROUPS.push({id:"g3",usuario:"g_col_general",nombre:"General",emoji:"📣",comunidad:"c1",descripcion:"Bienvenida y avisos",miembros:["u1","u3","u5","u6","u24","yo"]},
    {id:"g4",usuario:"g_col_primeros",nombre:"Primeros pasos",emoji:"🌱",comunidad:"c1",descripcion:"Dudas de quien empieza",miembros:["u7","u9","u16","u24","u3"]},
    {id:"g5",usuario:"g_col_dividendos",nombre:"Dividendos y CDT",emoji:"📚",comunidad:"c1",descripcion:"Cómo funcionan, sin recomendaciones",miembros:["u6","u5","u12","u20"]});
  Object.assign(GTX,{g3:[["General","General","Geral","Général","Allgemein"],["Bienvenida y avisos de la comunidad Invertir desde Colombia.","Welcome and notices of the Investing from Colombia community.","Boas-vindas e avisos da comunidade Investir da Colômbia.","Accueil et annonces de la communauté Investir depuis la Colombie.","Willkommen und Hinweise der Community Investieren aus Kolumbien."]],
    g4:[["Primeros pasos","First steps","Primeiros passos","Premiers pas","Erste Schritte"],["Dudas de quien empieza.","Questions from beginners.","Dúvidas de quem começa.","Questions de débutants.","Fragen von Einsteigern."]],
    g5:[["Dividendos y CDT","Dividends and CDs","Dividendos e CDB","Dividendes et dépôts à terme","Dividenden und Festgeld"],["Cómo funcionan, sin recomendaciones.","How they work, no recommendations.","Como funcionam, sem recomendações.","Comment ça marche, sans recommandations.","Wie sie funktionieren, ohne Empfehlungen."]]});
  const COMMS=[{id:"c1",nombre:"Invertir desde Colombia",emoji:"🌎",descripcion:"Para quienes invierten desde Colombia: brókers, impuestos y dudas del día a día. Aquí nadie recomienda qué comprar.",miembros:248,admin:false}];
  GM.push(["u24","g3","¡Bienvenidos! Aquí compartimos dudas sobre invertir desde Colombia. Nada de señales ni promesas 🙌",70,1],["u6","g3","Recuerden: la declaración de renta se hace con calma y con los certificados del bróker.",30,1],
    ["u3","g3","¿Alguien sabe si el certificado de retención llega solo o hay que pedirlo?",6,1],["u1","g3","A mí me llegó al correo, pero lo pedí por la app del bróker 😊",5.8,1,17],
    ["u7","g4","¿Cuánto tiempo se demoran en aparecer las acciones después de comprar?",20,1],["u9","g4","Un par de días hábiles, tranqui 🙂",19.5,1],
    ["u6","g5","Un CDT paga una tasa fija; una acción puede o no pagar dividendos. Son cosas distintas.",40,1],["u20","g5","Exacto. Y ninguna es mejor para todos: depende de lo que cada uno necesite.",39,1]);
  /* Instantánea de ejemplo (una foto que se ve una vez): dibujo de una matera con una semilla, sin cifras */
  const SNAP_SRC="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200"><rect width="900" height="1200" fill="#f3efe6"/><rect y="820" width="900" height="380" fill="#e4dccb"/><path d="M330 760h240l-30 230H360z" fill="#b5562e"/><rect x="315" y="735" width="270" height="44" rx="10" fill="#c96a3d"/><path d="M450 740c0-120 10-200 0-300" stroke="#2f7a3a" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M450 560c-90-10-150-70-160-150 90 0 150 60 160 150z" fill="#3f9a4b"/><path d="M452 500c80-20 140-90 140-170-80 10-140 80-140 170z" fill="#4fb35b"/><text x="450" y="230" font-family="sans-serif" font-size="64" font-weight="700" text-anchor="middle" fill="#1a1a1a">Mi primera matera</text><text x="450" y="300" font-family="sans-serif" font-size="40" text-anchor="middle" fill="#555">día 1 de ahorrar</text></svg>');
  DM.push(["u7","yo","",.9,0,{t:"snap",src:SNAP_SRC,w:900,h:1200}]);
  /* Seguir: quién te sigue y quién pidió seguirte (ejemplo) */
  const fol={meSiguen:["u13","u22","u28","u5","u11"],piden:["u19"]};
  const msgs=[...DM.map(([de,a,texto,h,leido,adj,rp],i)=>({id:"d"+i,de,a,texto,h,leido:!!leido,adjunto:adj||null,reply_to:rp!=null?"d"+rp:null})),...GM.map(([de,a,texto,h,leido,rp],i)=>({id:"gm"+i,de,a,texto,h,leido:!!leido,adjunto:null,reply_to:rp!=null?"gm"+rp:null}))];

  /* Respuestas automáticas en el chat de ejemplo (amables, nunca consejos de compra) */
  const REPLY=["¡Gracias! Lo miro con calma 👀","Uy, interesante 🤔","Jajaja sí 😂","Qué buen dato, gracias 🙌","Lo voy a leer con calma 📚","👏👏","Totalmente de acuerdo","¿Y tú cómo lo ves?","Me sirvió, gracias 🫂","Anotado 📝"];
  const REPLY_IMG=["¡Qué buena imagen! 👀","Uy, se ve muy ordenado 👏","Me gusta cómo se ve tu reparto 🍩","Gracias por compartirlo 🙌"];
  /* Alguien escribe solo cuando abres los chats (una vez por visita) */
  const SPONT={de:"u26",texto:"¿Viste lo que se movió hoy? Yo cerré la app y salí a caminar 😂"};

  return{url,svg,people,C,TOT,RA,mes,parSol,posts,comments,likes,stories,amigos,sol,msgs,comms:COMMS,fol,groups:GROUPS,GTX,postsFor,REPLY,REPLY_IMG,SPONT}})();
