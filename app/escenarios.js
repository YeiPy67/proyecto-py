/* Seed — Simular, una sola entrada con tres pestañas:
   · "Tu plan": laboratorio de escenarios. Toma tu plan (con cuánto empiezas, cuánto aportas, cuántos años) y lo pasa por
     TODOS los periodos reales de la historia (S&P 500 desde 1871 y cada inversión desde que existe), con supuestos que tú armas:
     una crisis real en el año N, sacar dinero en el año N, compararlo con otras opciones, de una vez o de a poco, inflación y dólar.
   · "Una inversión": el simulador de una empresa (simular.js).
   · "Crisis reales": tu dinero de hoy pasado por crisis que sí ocurrieron (estres.js).
   "Compartir esta simulación" dibuja una tarjeta en Canvas (sin montos si están ocultos).
   Se carga después de simular.js y estres.js, antes de app.js: aquí solo hay funciones y textos. Nada predice ni aconseja. */
"use strict";
Object.assign(TXT,{
"more.what":["Tu plan en 150 años de historia, crisis reales y empresas","Your plan across 150 years of history, real crises and companies","Seu plano em 150 anos de história, crises reais e empresas","Votre plan sur 150 ans d’histoire, crises réelles et entreprises","Dein Plan über 150 Jahre Geschichte, echte Krisen und Unternehmen"],
"lb.tabPlan":["Tu plan","Your plan","Seu plano","Votre plan","Dein Plan"],
"lb.tabInv":["Una inversión","One investment","Um investimento","Un placement","Eine Anlage"],
"lb.tabCr":["Crisis reales","Real crises","Crises reais","Crises réelles","Echte Krisen"],
"lb.sPlan":["Arma un plan y pruébalo en toda la historia real de la bolsa: no un solo número, sino lo que pasó en cada periodo.","Build a plan and test it against the whole real history of the market: not one number, but what happened in every period.","Monte um plano e teste em toda a história real da bolsa: não um número só, mas o que aconteceu em cada período.","Construisez un plan et testez-le sur toute l’histoire réelle de la Bourse : pas un seul chiffre, mais ce qui s’est passé à chaque période.","Bau einen Plan und teste ihn mit der gesamten echten Börsengeschichte: nicht eine Zahl, sondern was in jedem Zeitraum geschah."],
"lb.sInv":["Una sola empresa: cuánto se ha movido, qué tan probable es ganar y qué noticias la mueven.","One company: how much it has moved, how likely gains are and which news moves it.","Uma empresa: quanto se moveu, qual a chance de ganhar e que notícias a movem.","Une seule entreprise : ses mouvements, la probabilité de gagner et les nouvelles qui la font bouger.","Ein Unternehmen: wie stark es sich bewegte, wie wahrscheinlich Gewinne sind und welche Nachrichten es bewegen."],
"lb.sCr":["Tu dinero de hoy pasado por crisis que sí ocurrieron, con los precios reales de cada inversión.","Your money today run through crises that really happened, with each investment’s real prices.","Seu dinheiro de hoje passado por crises que realmente aconteceram, com os preços reais.","Votre argent d’aujourd’hui face à des crises qui ont vraiment eu lieu, avec les vrais prix.","Dein heutiges Geld in echten Krisen, mit den echten Kursen jeder Anlage."],
"lb.build":["Arma tu escenario","Build your scenario","Monte seu cenário","Construisez votre scénario","Bau dein Szenario"],
"lb.with":["¿En qué?","In what?","Em quê?","Dans quoi ?","Worin?"],
"lb.mine":["Mi cartera","My portfolio","Minha carteira","Mon portefeuille","Mein Portfolio"],
"lb.other":["Otra…","Other…","Outra…","Autre…","Andere …"],
"lb.p0":["Empiezas con","You start with","Você começa com","Vous commencez avec","Du startest mit"],
"lb.c":["Aportas cada mes","You add each month","Você aporta por mês","Vous ajoutez chaque mois","Du legst monatlich dazu"],
"lb.years":["Durante {n} años","For {n} years","Durante {n} anos","Pendant {n} ans","{n} Jahre lang"],
"lb.sup":["¿Y si…?","What if…?","E se…?","Et si… ?","Was wäre, wenn …?"],
"lb.supS":["Agrega lo que te preocupa y mira cómo cambia todo.","Add what worries you and see how everything changes.","Adicione o que te preocupa e veja como tudo muda.","Ajoutez ce qui vous inquiète et voyez ce qui change.","Füg hinzu, was dich beunruhigt, und sieh, was sich ändert."],
"lb.addCr":["Llega una crisis","A crisis hits","Vem uma crise","Une crise arrive","Eine Krise kommt"],
"lb.addWd":["Saco dinero","I take money out","Eu tiro dinheiro","Je retire de l’argent","Ich hebe Geld ab"],
"lb.which":["¿Cuál?","Which one?","Qual?","Laquelle ?","Welche?"],
"lb.inYear":["En el año","In year","No ano","L’année","Im Jahr"],
"lb.amtWd":["Cuánto","How much","Quanto","Combien","Wie viel"],
"lb.c29":["Gran Depresión (1929)","Great Depression (1929)","Grande Depressão (1929)","Grande Dépression (1929)","Weltwirtschaftskrise (1929)"],
"lb.c73":["Crisis del petróleo (1973)","Oil crisis (1973)","Crise do petróleo (1973)","Choc pétrolier (1973)","Ölkrise (1973)"],
"lb.c00":["Burbuja de internet (2000)","Dot-com bubble (2000)","Bolha da internet (2000)","Bulle internet (2000)","Dotcom-Blase (2000)"],
"lb.c08":["Crisis financiera (2008)","Financial crisis (2008)","Crise financeira (2008)","Crise financière (2008)","Finanzkrise (2008)"],
"lb.c20":["Covid (2020)","Covid (2020)","Covid (2020)","Covid (2020)","Covid (2020)"],
"lb.c22":["Inflación y tasas (2022)","Inflation and rates (2022)","Inflação e juros (2022)","Inflation et taux (2022)","Inflation und Zinsen (2022)"],
"lb.saved":["Mis escenarios","My scenarios","Meus cenários","Mes scénarios","Meine Szenarien"],
"lb.save":["Guardar con nombre","Save with a name","Salvar com nome","Enregistrer avec un nom","Mit Namen speichern"],
"lb.nameQ":["¿Cómo lo llamas?","What do you call it?","Como você chama?","Quel nom lui donner ?","Wie soll es heißen?"],
"lb.namePh":["Ej.: Plan casa con crisis","E.g. House plan with a crisis","Ex.: Plano casa com crise","Ex. : Plan maison avec crise","Z. B. Hausplan mit Krise"],
"lb.savedOk":["Escenario guardado","Scenario saved","Cenário salvo","Scénario enregistré","Szenario gespeichert"],
"lb.del":["Borrar {n}","Delete {n}","Apagar {n}","Supprimer {n}","{n} löschen"],
"lb.loading":["Cargando 150 años de historia…","Loading 150 years of history…","Carregando 150 anos de história…","Chargement de 150 ans d’histoire…","150 Jahre Geschichte werden geladen …"],
"lb.resT":["Así le habría ido a tu plan","How your plan would have done","Como teria ido seu plano","Ce qu’aurait donné votre plan","So wäre dein Plan gelaufen"],
"lb.resS":["Lo probamos en {k} periodos reales de {y} años: uno empezando cada mes desde {d}.","We tested it in {k} real {y}-year periods: one starting every month since {d}.","Testamos em {k} períodos reais de {y} anos: um começando a cada mês desde {d}.","Testé sur {k} périodes réelles de {y} ans : une commençant chaque mois depuis {d}.","Getestet in {k} echten Zeiträumen von {y} Jahren: einer pro Monat seit {d}."],
"lb.band":["8 de cada 10 casos","8 in 10 cases","8 em cada 10 casos","8 cas sur 10","8 von 10 Fällen"],
"lb.typ":["Lo típico","Typical","O típico","Le cas typique","Typisch"],
"lb.put":["Lo que pones","What you put in","O que você põe","Ce que vous versez","Was du einzahlst"],
"lb.crL":["Con la crisis","With the crisis","Com a crise","Avec la crise","Mit der Krise"],
"lb.worst":["El peor periodo","The worst period","O pior período","La pire période","Der schlechteste Zeitraum"],
"lb.best":["El mejor periodo","The best period","O melhor período","La meilleure période","Der beste Zeitraum"],
"lb.from":["si empezabas en {d}","if you started in {d}","se começasse em {d}","en commençant en {d}","bei Start {d}"],
"lb.midS":["la mitad de las veces fue mejor","half the time it was better","metade das vezes foi melhor","la moitié du temps c’était mieux","in der Hälfte der Fälle besser"],
"lb.putTot":["Pondrías {v} en total.","You would put in {v} in total.","Você colocaria {v} no total.","Vous verseriez {v} au total.","Du würdest insgesamt {v} einzahlen."],
"lb.win":["En {k} de cada 10 casos terminaste con más de lo que pusiste.","In {k} of 10 cases you ended with more than you put in.","Em {k} de cada 10 casos você terminou com mais do que pôs.","Dans {k} cas sur 10, vous finissiez avec plus que versé.","In {k} von 10 Fällen hattest du am Ende mehr als eingezahlt."],
"lb.win2":["En {k} de cada 10 casos terminaste con más de los {v} que pusiste.","In {k} of 10 cases you ended with more than the {v} you put in.","Em {k} de cada 10 casos você terminou com mais do que os {v} que pôs.","Dans {k} cas sur 10, vous finissiez avec plus que les {v} versés.","In {k} von 10 Fällen hattest du am Ende mehr als die eingezahlten {v}."],
"lb.ask1":["Si pones {p} una sola vez y lo dejas {yy} {m}…","If you put in {p} once and leave it {yy} {m}…","Se você colocar {p} uma vez só e deixar {yy} {m}…","Si vous placez {p} une seule fois pendant {yy} {m}…","Wenn du einmalig {p} für {yy} {m} anlegst …"],
"lb.askM":["Si pones {c} al mes durante {yy} {m}…","If you put in {c} a month for {yy} {m}…","Se você colocar {c} por mês durante {yy} {m}…","Si vous placez {c} par mois pendant {yy} {m}…","Wenn du {yy} lang monatlich {c} {m} anlegst …"],
"lb.askPM":["Si empiezas con {p} y pones {c} al mes durante {yy} {m}…","If you start with {p} and add {c} a month for {yy} {m}…","Se você começar com {p} e colocar {c} por mês durante {yy} {m}…","Si vous commencez avec {p} et ajoutez {c} par mois pendant {yy} {m}…","Wenn du mit {p} startest und {yy} lang monatlich {c} {m} anlegst …"],
"lb.inSP":["en el S&P 500","in the S&P 500","no S&P 500","dans le S&P 500","im S&P 500"],
"lb.inMine":["en tu cartera","in your portfolio","na sua carteira","dans votre portefeuille","in deinem Portfolio"],
"lb.inX":["en {s}","in {s}","em {s}","dans {s}","in {s}"],
"lb.yrN":["{n} años","{n} years","{n} anos","{n} ans","{n} Jahre"],
"lb.amt":["Cuánto","How much","Quanto","Combien","Wie viel"],
"lb.freq":["Cada cuánto","How often","Com que frequência","À quelle fréquence","Wie oft"],
"lb.f1":["Una vez","Once","Uma vez","Une fois","Einmal"],
"lb.fm":["Cada mes","Every month","Todo mês","Chaque mois","Jeden Monat"],
"lb.share1":["Compartir","Share","Compartilhar","Partager","Teilen"],
"lb.wbT":["Lo peor y lo mejor que pasó","The worst and the best that happened","O pior e o melhor que aconteceu","Le pire et le meilleur","Das Schlechteste und das Beste"],
"lb.worstS":["Lo peor: si empezabas en {d}, terminabas con {v}.","The worst: starting in {d}, you ended with {v}.","O pior: começando em {d}, você terminava com {v}.","Le pire : en commençant en {d}, vous finissiez avec {v}.","Am schlechtesten: Start {d}, am Ende {v}."],
"lb.midS2":["Lo típico: la mitad de las veces terminaste con más de {v} y la otra mitad con menos.","Typical: half the time you ended with more than {v}, half the time with less.","O típico: metade das vezes você terminou com mais de {v} e a outra metade com menos.","Typique : la moitié du temps vous finissiez avec plus de {v}, l’autre moitié avec moins.","Typisch: in der Hälfte der Fälle mehr als {v}, in der anderen Hälfte weniger."],
"lb.bestS":["Lo mejor: si empezabas en {d}, terminabas con {v}.","The best: starting in {d}, you ended with {v}.","O melhor: começando em {d}, você terminava com {v}.","Le meilleur : en commençant en {d}, vous finissiez avec {v}.","Am besten: Start {d}, am Ende {v}."],
"lb.x":["×{x} lo que pusiste","×{x} what you put in","×{x} o que você pôs","×{x} ce que vous avez versé","×{x} des Eingezahlten"],
"lb.stretch":["{s} tiene poca historia para {y} años: para los años de antes usamos el S&P 500, así que el rango es menos fiable.","{s} has too little history for {y} years: for earlier years we use the S&P 500, so the range is less reliable.","{s} tem pouca história para {y} anos: para os anos anteriores usamos o S&P 500, então a faixa é menos confiável.","{s} a trop peu d’historique pour {y} ans : avant, on utilise le S&P 500, la fourchette est donc moins fiable.","{s} hat zu wenig Historie für {y} Jahre: davor nehmen wir den S&P 500, die Spanne ist daher weniger verlässlich."],
"lb.proxy":["Para los años antes de que existiera {s}, usamos el S&P 500.","For the years before {s} existed, we use the S&P 500.","Antes de existirem {s} usamos o S&P 500 no lugar.","Avant l’existence de {s}, on utilise le S&P 500.","Bevor es {s} gab, nehmen wir den S&P 500."],
"lb.share":["Compartir esta simulación","Share this simulation","Compartilhar esta simulação","Partager cette simulation","Diese Simulation teilen"],
"lb.crK":["Si pasa esto","If this happens","Se isso acontecer","Si cela arrive","Wenn das passiert"],
"lb.crT":["Año {y}: {c}","Year {y}: {c}","Ano {y}: {c}","Année {y} : {c}","Jahr {y}: {c}"],
"lb.crS":["Metemos los meses reales de esa crisis en tu periodo típico.","We put that crisis’s real months into your typical period.","Colocamos os meses reais dessa crise no seu período típico.","On insère les vrais mois de cette crise dans votre période typique.","Wir setzen die echten Monate dieser Krise in deinen typischen Zeitraum."],
"lb.crDrop":["Tu plan cae","Your plan falls","Seu plano cai","Votre plan baisse","Dein Plan fällt"],
"lb.crMkt":["{s} sola cayó {x}","{s} alone fell {x}","{s} sozinha caiu {x}","{s} seul a baissé de {x}","{s} allein fiel {x}"],
"lb.crBack":["Vuelves a donde estabas en","You’re back where you were in","Você volta ao ponto em","Vous revenez au point de départ en","Zurück auf dem alten Stand nach"],
"lb.crAsset":["{s} sola tardó {d}","{s} alone took {d}","{s} sozinha levou {d}","{s} seul a mis {d}","{s} allein brauchte {d}"],
"lb.crNoBack":["no vuelve antes de que acabe tu plan","not before your plan ends","não volta antes do fim do plano","pas avant la fin de votre plan","nicht vor Ende deines Plans"],
"lb.crWhy":["Tu plan se recupera antes que la inversión sola porque sigues aportando: en la caída compras más barato.","Your plan recovers faster than the investment alone because you keep adding: in the fall you buy cheaper.","Seu plano se recupera antes que o investimento sozinho porque você continua aportando: na queda compra mais barato.","Votre plan récupère plus vite que le placement seul car vous continuez à verser : dans la baisse, vous achetez moins cher.","Dein Plan erholt sich schneller als die Anlage allein, weil du weiter einzahlst: im Fall kaufst du billiger."],
"lb.crEndUp":["Al final: {a} frente a {b}. En tu periodo típico esos años tampoco fueron buenos, así que la crisis casi no cambia el final.","At the end: {a} vs {b}. In your typical period those years weren’t good either, so the crisis barely changes the end.","No fim: {a} contra {b}. No seu período típico esses anos também não foram bons, então a crise quase não muda o final.","À la fin : {a} contre {b}. Dans votre période typique, ces années n’étaient pas bonnes non plus : la crise change peu la fin.","Am Ende: {a} gegenüber {b}. In deinem typischen Zeitraum waren diese Jahre auch nicht gut, die Krise ändert das Ende kaum."],
"lb.crStop":["Si dejas de aportar mientras dura, terminas con {v} menos (y eso que pones {p} menos).","If you stop adding while it lasts, you end with {v} less (while putting in only {p} less).","Se parar de aportar enquanto dura, termina com {v} a menos (pondo só {p} a menos).","Si vous arrêtez de verser pendant la crise, vous finissez avec {v} de moins (pour seulement {p} de moins versé).","Wenn du währenddessen nicht einzahlst, hast du am Ende {v} weniger (bei nur {p} weniger eingezahlt)."],
"lb.crEnd":["Al final: {a} en vez de {b}.","At the end: {a} instead of {b}.","No fim: {a} em vez de {b}.","À la fin : {a} au lieu de {b}.","Am Ende: {a} statt {b}."],
"lb.crProxy":["No hay datos de {s} para esos meses: usamos el S&P 500 en su lugar.", "No data for {s} for those months: we use the S&P 500 instead.", "Não há dados de {s} para esses meses: usamos o S&P 500 no lugar.", "Pas de données pour {s} sur ces mois : on utilise le S&P 500 à la place.", "Keine Daten zu {s} für diese Monate: stattdessen nehmen wir den S&P 500."],

"lb.crCut":["Tu plan termina antes de que esa crisis acabe.","Your plan ends before that crisis is over.","Seu plano termina antes de a crise acabar.","Votre plan se termine avant la fin de cette crise.","Dein Plan endet vor dem Ende dieser Krise."],
"lb.wdT":["Si sacas {v} en el año {y}","If you take out {v} in year {y}","Se tirar {v} no ano {y}","Si vous retirez {v} l’année {y}","Wenn du in Jahr {y} {v} abhebst"],
"lb.wdCost":["Te cuesta {v} al final: {x} veces lo que sacaste, porque ese dinero deja de crecer.","It costs you {v} at the end: {x} times what you took out, because that money stops growing.","Custa {v} no fim: {x} vezes o que você tirou, porque esse dinheiro para de crescer.","Cela vous coûte {v} à la fin : {x} fois ce que vous avez retiré, car cet argent cesse de croître.","Es kostet dich am Ende {v}: das {x}-Fache des Abgehobenen, weil dieses Geld nicht mehr wächst."],
"lb.wdLow":["En {k} de cada 10 periodos, justo ese año ibas perdiendo: habrías vendido barato.","In {k} of 10 periods you were down exactly that year: you would have sold cheap.","Em {k} de cada 10 períodos, justo nesse ano você estava perdendo: teria vendido barato.","Dans {k} périodes sur 10, vous étiez en perte cette année-là : vous auriez vendu bas.","In {k} von 10 Zeiträumen lagst du genau in dem Jahr im Minus: Du hättest billig verkauft."],
"lb.wdNo":["No alcanza: en el año {y} lo típico es tener {v}.","Not enough: in year {y} you typically have {v}.","Não dá: no ano {y} o típico é ter {v}.","Pas assez : l’année {y}, vous avez typiquement {v}.","Reicht nicht: In Jahr {y} hast du typischerweise {v}."],
"lb.cmpT":["¿Y si lo pusieras en otra cosa?","What if you put it elsewhere?","E se colocasse em outra coisa?","Et si vous le placiez ailleurs ?","Und wenn du es anders anlegst?"],
"lb.cmpS":["Mismo plan, mismos años. La raya va del peor 10 % al mejor 10 %; el punto es lo típico.","Same plan, same years. The bar goes from the worst 10% to the best 10%; the dot is typical.","Mesmo plano, mesmos anos. A barra vai do pior 10% ao melhor 10%; o ponto é o típico.","Même plan, mêmes années. La barre va des 10 % pires aux 10 % meilleurs ; le point est le cas typique.","Gleicher Plan, gleiche Jahre. Der Balken reicht von den schlechtesten 10 % bis zu den besten 10 %; der Punkt ist typisch."],
"lb.cash":["Todo en ahorro al {r} %","All in savings at {r}%","Tudo na poupança a {r} %","Tout en épargne à {r} %","Alles im Sparkonto zu {r} %"],
"lb.noTop":["Tu cartera sin {s}","Your portfolio without {s}","Sua carteira sem {s}","Votre portefeuille sans {s}","Dein Portfolio ohne {s}"],
"lb.this":["Tu plan","Your plan","Seu plano","Votre plan","Dein Plan"],
"lb.rate":["Interés del ahorro al año","Savings interest per year","Juros da poupança ao ano","Intérêt de l’épargne par an","Sparzins pro Jahr"],
"lb.beat":["{a} terminó por encima de {b} en {k} de cada 10 periodos.","{a} ended above {b} in {k} of 10 periods.","{a} terminou acima de {b} em {k} de cada 10 períodos.","{a} a fini au-dessus de {b} dans {k} périodes sur 10.","{a} lag in {k} von 10 Zeiträumen über {b}."],
"lb.lumpT":["¿Todo de una vez o de a poco?","All at once or little by little?","Tudo de uma vez ou aos poucos?","Tout d’un coup ou petit à petit ?","Alles auf einmal oder nach und nach?"],
"lb.lumpS":["Si hoy tuvieras {v}: ponerlo todo ya o repartirlo en 12 meses.","If you had {v} today: put it all in now or spread it over 12 months.","Se hoje tivesse {v}: pôr tudo já ou dividir em 12 meses.","Si vous aviez {v} aujourd’hui : tout placer maintenant ou étaler sur 12 mois.","Wenn du heute {v} hättest: alles sofort oder verteilt auf 12 Monate."],
"lb.once":["De una vez","All at once","De uma vez","D’un coup","Auf einmal"],
"lb.spread":["En 12 meses","Over 12 months","Em 12 meses","Sur 12 mois","Über 12 Monate"],
"lb.lumpWin":["De una vez terminó mejor en {k} de cada 10 periodos.","All at once ended better in {k} of 10 periods.","De uma vez terminou melhor em {k} de cada 10 períodos.","D’un coup a fini mieux dans {k} périodes sur 10.","Auf einmal war in {k} von 10 Zeiträumen besser."],
"lb.lumpW":["Pero en su peor momento ({d}), de una vez terminaste en {a} y de a poco en {b}.","But at its worst moment ({d}), all at once ended at {a} and little by little at {b}.","Mas no pior momento ({d}), de uma vez terminou em {a} e aos poucos em {b}.","Mais au pire moment ({d}), d’un coup finissait à {a} et petit à petit à {b}.","Aber im schlechtesten Moment ({d}) endete „auf einmal“ bei {a} und „nach und nach“ bei {b}."],
"lb.lumpWhy":["De una vez suele ganar porque la bolsa sube más veces de las que baja; de a poco duele menos si justo llega una caída.","All at once usually wins because markets rise more often than they fall; little by little hurts less if a fall comes right away.","De uma vez costuma ganhar porque a bolsa sobe mais vezes do que cai; aos poucos dói menos se vier uma queda logo.","D’un coup gagne souvent car la Bourse monte plus souvent qu’elle ne baisse ; petit à petit fait moins mal si une baisse arrive tout de suite.","Auf einmal gewinnt meist, weil Börsen öfter steigen als fallen; nach und nach schmerzt weniger, wenn gleich ein Absturz kommt."],
"lb.infT":["Inflación y dólar","Inflation and the dollar","Inflação e dólar","Inflation et dollar","Inflation und Dollar"],
"lb.inf":["Inflación que supones al año","Inflation you assume per year","Inflação que você supõe ao ano","Inflation supposée par an","Angenommene Inflation pro Jahr"],
"lb.infR":["Con {i} % de inflación, {a} dentro de {y} años compran lo que hoy {b}.","At {i}% inflation, {a} in {y} years buys what {b} buys today.","Com {i} % de inflação, {a} daqui a {y} anos compram o que hoje {b}.","Avec {i} % d’inflation, {a} dans {y} ans achètent ce que {b} achètent aujourd’hui.","Bei {i} % Inflation kaufen {a} in {y} Jahren so viel wie heute {b}."],
"lb.infS":["Los precios de la historia no descuentan la inflación: este número sí.","Historical prices don’t remove inflation: this number does.","Os preços da história não descontam a inflação: este número sim.","Les prix historiques n’enlèvent pas l’inflation : ce chiffre, si.","Historische Kurse sind nicht inflationsbereinigt: diese Zahl schon."],
"lb.fx5":["Desde {d} el dólar pasó de {a} a {b} en {c} ({x}).","Since {d} the dollar went from {a} to {b} in {c} ({x}).","Desde {d} o dólar passou de {a} para {b} em {c} ({x}).","Depuis {d}, le dollar est passé de {a} à {b} en {c} ({x}).","Seit {d} stieg/fiel der Dollar von {a} auf {b} {c} ({x})."],
"lb.fxUp":["Lo que tienes en dólares valió más en {c}, aparte de lo que ganó.","What you hold in dollars was worth more in {c}, on top of what it earned.","O que você tem em dólares valeu mais em {c}, além do que rendeu.","Ce que vous avez en dollars valait plus en {c}, en plus de ce qu’il a rapporté.","Was du in Dollar hältst, war in {c} mehr wert, zusätzlich zum Ertrag."],
"lb.fxDn":["Lo que tienes en dólares valió menos en {c}, aunque haya ganado.","What you hold in dollars was worth less in {c}, even if it earned.","O que você tem em dólares valeu menos em {c}, mesmo se rendeu.","Ce que vous avez en dollars valait moins en {c}, même s’il a rapporté.","Was du in Dollar hältst, war in {c} weniger wert, auch wenn es Ertrag brachte."],
"lb.fxR":["Si el dólar se mueve como en su peor y su mejor año ({a} / {b}), tu resultado típico iría de {lo} a {hi}.","If the dollar moves like in its worst and best year ({a} / {b}), your typical result would go from {lo} to {hi}.","Se o dólar se mover como no pior e no melhor ano ({a} / {b}), seu resultado típico iria de {lo} a {hi}.","Si le dollar bouge comme lors de sa pire et meilleure année ({a} / {b}), votre résultat typique irait de {lo} à {hi}.","Bewegt sich der Dollar wie in seinem schlechtesten und besten Jahr ({a} / {b}), läge dein typisches Ergebnis zwischen {lo} und {hi}."],
"lb.fxNo":["Los resultados de arriba no incluyen el cambio del dólar.","The results above don’t include the dollar exchange rate.","Os resultados acima não incluem o câmbio do dólar.","Les résultats ci-dessus n’incluent pas le change du dollar.","Die Ergebnisse oben enthalten keinen Dollarkurs."],
"lb.tm":["Mirar atrás: Máquina del tiempo","Look back: Time machine","Olhar para trás: Máquina do tempo","Regarder en arrière : machine à remonter le temps","Rückblick: Zeitmaschine"],
"lb.tmS":["¿Y si hubieras empezado hace 30 años? Y metas con tasas fijas.","What if you had started 30 years ago? Plus goals with fixed rates.","E se tivesse começado há 30 anos? E metas com taxas fixas.","Et si vous aviez commencé il y a 30 ans ? Et des objectifs à taux fixe.","Was, wenn du vor 30 Jahren angefangen hättest? Plus Ziele mit festen Zinsen."],
"lb.disc":["Es lo que pasó, no lo que va a pasar. No es consejo de inversión.","This is what happened, not what will happen. Not investment advice.","É o que aconteceu, não o que vai acontecer. Não é conselho de investimento.","C’est ce qui s’est passé, pas ce qui va se passer. Pas un conseil en investissement.","Das ist Vergangenheit, keine Vorhersage. Keine Anlageberatung."],
"lb.shT":["Compartir simulación","Share simulation","Compartilhar simulação","Partager la simulation","Simulation teilen"],
"lb.shFriend":["Enviar a un amigo","Send to a friend","Enviar a um amigo","Envoyer à un ami","An einen Freund senden"],
"lb.shOut":["Guardar o compartir fuera","Save or share outside","Salvar ou compartilhar fora","Enregistrer ou partager ailleurs","Speichern oder extern teilen"],
"lb.shLock":["Guardar la imagen o mandarla fuera de Seed es de Premium. Enviarla a un amigo dentro de Seed es gratis.","Saving the image or sending it outside Seed is Premium. Sending it to a friend inside Seed is free.","Salvar a imagem ou mandar para fora do Seed é Premium. Enviar a um amigo dentro do Seed é grátis.","Enregistrer l’image ou l’envoyer hors de Seed est Premium. L’envoyer à un ami dans Seed est gratuit.","Bild speichern oder außerhalb von Seed senden ist Premium. An Freunde in Seed senden ist kostenlos."],
"lb.shSeePr":["Ver Premium","See Premium","Ver Premium","Voir Premium","Premium ansehen"],
"lb.shHid":["Tienes los montos ocultos: la tarjeta muestra solo porcentajes.","Your amounts are hidden: the card only shows percentages.","Seus valores estão ocultos: o cartão mostra só porcentagens.","Vos montants sont masqués : la carte n’affiche que des pourcentages.","Deine Beträge sind verborgen: Die Karte zeigt nur Prozente."],
"lb.cardT":["Mi plan a {y} años","My {y}-year plan","Meu plano de {y} anos","Mon plan sur {y} ans","Mein {y}-Jahres-Plan"],
"lb.cardSub":["{p0} para empezar + {c} al mes · {m}","{p0} to start + {c} a month · {m}","{p0} para começar + {c} por mês · {m}","{p0} au départ + {c} par mois · {m}","{p0} Start + {c} pro Monat · {m}"],
"lb.cardSubH":["Aportando cada mes · {m}","Adding every month · {m}","Aportando todo mês · {m}","En versant chaque mois · {m}","Monatlich einzahlen · {m}"],
"lb.cardFoot":["Probado en {k} periodos reales desde {d}. Es el pasado, no una predicción.","Tested in {k} real periods since {d}. It’s the past, not a prediction.","Testado em {k} períodos reais desde {d}. É o passado, não uma previsão.","Testé sur {k} périodes réelles depuis {d}. C’est le passé, pas une prévision.","Getestet in {k} echten Zeiträumen seit {d}. Vergangenheit, keine Prognose."],
"lb.cardCr":["Con {c} en el año {y}: cae {x} y vuelve en {d}","With {c} in year {y}: falls {x} and recovers in {d}","Com {c} no ano {y}: cai {x} e volta em {d}","Avec {c} l’année {y} : baisse de {x}, retour en {d}","Mit {c} in Jahr {y}: fällt {x}, zurück nach {d}"],
"lb.shTxt":["Mira cómo le habría ido a este plan en {k} periodos reales.","See how this plan would have done in {k} real periods.","Veja como este plano teria ido em {k} períodos reais.","Voyez ce qu’aurait donné ce plan sur {k} périodes réelles.","So wäre dieser Plan in {k} echten Zeiträumen gelaufen."],
"lb.attK":["Simulación","Simulation","Simulação","Simulation","Simulation"],
"lb.attS":["Típico {a} · peor {b} · mejor {c}","Typical {a} · worst {b} · best {c}","Típico {a} · pior {b} · melhor {c}","Typique {a} · pire {b} · meilleur {c}","Typisch {a} · schlechtester {b} · bester {c}"],
"lb.dl":["Imagen guardada","Image saved","Imagem salva","Image enregistrée","Bild gespeichert"],
"lb.year":["Año {n}","Year {n}","Ano {n}","Année {n}","Jahr {n}"],
"lb.today":["Hoy","Today","Hoje","Aujourd’hui","Heute"],
"lb.zero":["Escribe con cuánto empiezas o cuánto aportas al mes.","Enter what you start with or add each month.","Escreva com quanto começa ou quanto aporta por mês.","Indiquez votre départ ou votre versement mensuel.","Gib Startbetrag oder Monatsbetrag ein."]
});

const PyLab=(()=>{
  const E=(tag,a,...k)=>{const x=el(tag,a||{});k.forEach(z=>{if(z!=null&&z!=="")x.append(z)});return x};
  /* Crisis: mes del máximo antes de la caída (datos mensuales con dividendos de data/historia.json) */
  /* [máximo antes de la caída, texto, hasta cuándo buscar el fondo] */
  const CRS=[["1929-09","lb.c29","1932-12"],["1973-01","lb.c73","1975-06"],["2000-03","lb.c00","2003-06"],["2007-10","lb.c08","2009-12"],["2020-02","lb.c20","2020-09"],["2022-01","lb.c22","2023-03"]];
  const dur=m=>m<12?t(m===1?"u.m1":"u.mN",{n:Math.max(1,m)}):(()=>{const y=Math.floor(m/12),r=m%12;return t(y===1?"u.y1":"u.yN",{n:y})+(r?" "+t("u.and")+" "+t(r===1?"u.m1":"u.mN",{n:r}):"")})();
  const mon=s=>fD(s+"-01",{month:"short",year:"numeric"});
  const xf=v=>"×"+fix(v,v<10?1:0);
  const pq=(s,q)=>{const i=(s.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return s[lo]+(s[hi]-s[lo])*(i-lo)};
  const hid=()=>document.documentElement.classList.contains("hide-money");
  const M=(v,f)=>E("span",{class:"lab-money"},(f||money)(v));
  /* Montos que escribe la persona: sin ",00" si son enteros */
  const m0=v=>Number.isInteger(v)?new Intl.NumberFormat(loc(),{style:"currency",currency:CUR,maximumFractionDigits:0,minimumFractionDigits:0,useGrouping:"always"}).format(v):money(v);
  /* ---------- Datos: series mensuales y rendimientos ---------- */
  let MS={},RS={},AX=null,SQ={};
  const reset=()=>{MS={};RS={};AX=null;SQ={}};
  function mser(s){if(MS[s])return MS[s];const m=new Map();if(D.precios[s]){const sr=typeof tmSerie==="function"?tmSerie(s).sr:serie(s);sr.forEach(([d,v])=>{if(v>0)m.set(d.slice(0,7),v)})}return MS[s]=m}
  function rets(s){if(RS[s])return RS[s];const m=mser(s),ks=[...m.keys()].sort(),r=new Map();for(let i=1;i<ks.length;i++)r.set(ks[i],m.get(ks[i])/m.get(ks[i-1])-1);return RS[s]=r}
  const axis=()=>AX||(AX=[...mser("VOO").keys()].sort());
  /* Pesos de "Mi cartera" (solo inversiones, por valor de hoy) */
  function weightsOf(mix){if(mix==="mine"){const by={};holdings.forEach(h=>{const p=D.precios[h.s];if(p&&h.q>0)by[h.s]=(by[h.s]||0)+h.q*p.precio});const tot=Object.values(by).reduce((a,b)=>a+b,0);
      return tot?Object.entries(by).map(([s,v])=>[s,v/tot]).sort((a,b)=>b[1]-a[1]):[["VOO",1]]}return[[D.precios[mix]?mix:"VOO",1]]}
  /* Rendimiento mensual de una mezcla; donde una inversión aún no existía se usa el S&P 500 (se avisa) */
  function seqOf(w){const key=w.map(([s,q])=>s+":"+q.toFixed(4)).join("|");if(SQ[key])return SQ[key];const ax=axis(),vo=rets("VOO"),n=ax.length-1,r=new Float64Array(n),starts={};
    w.forEach(([s])=>{const k=[...rets(s).keys()].sort();starts[s]=k[0]||null});
    for(let i=0;i<n;i++){const mo=ax[i+1];let x=0;for(const[s,q]of w){let v=rets(s).get(mo);if(v==null)v=vo.get(mo)??0;x+=q*v}r[i]=x}
    const top=w[0][0],j=starts[top]?ax.indexOf(starts[top]):1;return SQ[key]={r,first:Math.max(0,j-1),starts}}
  function cashSeq(rate){const n=axis().length-1,g=Math.pow(1+rate/100,1/12)-1;return{r:new Float64Array(n).fill(g),first:0,starts:{}}}
  /* Un periodo: valor mes a mes con aporte al final de cada mes y retiro opcional */
  function run(r,i0,n,P0,C,wd,stop){let v=P0;const p=new Float64Array(n+1);p[0]=v;for(let m=1;m<=n;m++){v=v*(1+r[i0+m-1])+(stop&&m>stop[0]&&m<=stop[1]?0:C);if(wd&&m===wd.m)v=Math.max(0,v-wd.a);p[m]=v}return p}
  function fin(r,i0,n,P0,C,wd){let v=P0;for(let m=1;m<=n;m++){v=v*(1+r[i0+m-1])+C;if(wd&&m===wd.m)v=Math.max(0,v-wd.a)}return v}
  /* Recorre una crisis real: desde su máximo, el fondo (hasta "bEnd") y la vuelta a ese máximo (máx. 20 años) */
  function crisisSeq(w,start){const cr=CRS.find(x=>x[0]===start),bEnd=cr?cr[2]:"9999",ax=axis(),j=ax.indexOf(start);if(j<0)return null;const S=seqOf(w),P=[1];let bI=0;const all=[];
    for(let k=j;k<S.r.length&&all.length<240;k++){all.push(S.r[k]);P.push(P.at(-1)*(1+S.r[k]));if(ax[k+1]<=bEnd)bI=all.length}
    const z=ddBack(P,0,bI,P.length-1),seq=z.b?all.slice(0,z.b):all;
    return{seq,dd:z.dd,rec:z.b||null,proxy:w.filter(([s])=>!S.starts[s]||S.starts[s]>start).map(([s])=>s)}}
  /* Peor caída de un camino desde su máximo previo dentro de [a,b] y cuándo vuelve a ese máximo (meses desde a) */
  function ddBack(pp,a,b,n){let pk=pp[a],dd=0,pkT=pp[a],mT=a;for(let m=a;m<=b;m++){if(pp[m]>pk)pk=pp[m];const d=pp[m]/pk-1;if(d<dd){dd=d;pkT=pk;mT=m}}
    let back=null;if(dd<-.001)for(let m=mT+1;m<=n;m++)if(pp[m]>=pkT){back=m-a;break}return{dd,b:dd<-.001?back:0}}
  /* ---------- El cálculo completo de un escenario ---------- */
  function compute(c){const n=c.y*12,w=weightsOf(c.mix),S=seqOf(w),L=S.r.length,ax=axis();
    let lo=S.first,stretched=false;if(L-n-lo<24){lo=0;stretched=true}
    const wd=c.wd&&c.wd.a>0?{a:c.wd.a,m:Math.min(n,Math.max(1,c.wd.y)*12)}:null;
    const step=Math.max(1,Math.ceil(n/72)),ms=[];for(let m=0;m<=n;m+=step)ms.push(m);if(ms.at(-1)!==n)ms.push(n);
    const cols=ms.map(()=>[]),fins=[],idx=[],atWd=[];
    for(let i=lo;i+n<=L;i++){const p=run(S.r,i,n,c.p0,c.c,wd);ms.forEach((m,k)=>cols[k].push(p[m]));fins.push(p[n]);idx.push(i);if(wd)atWd.push(p[wd.m-1])}
    const K=fins.length,band=cols.map(a=>{const s=a.sort((x,y)=>x-y);return[pq(s,.1),pq(s,.5),pq(s,.9)]});
    const ord=fins.map((v,k)=>k).sort((a,b)=>fins[a]-fins[b]),kW=ord[0],kB=ord.at(-1),kM=ord[Math.floor((K-1)/2)];
    const put=c.p0+c.c*n,out=wd?wd.a:0,wins=fins.filter(v=>v>put-out).length/K;
    const medR=Array.from(S.r.slice(idx[kM],idx[kM]+n)),medP=run(medR,0,n,c.p0,c.c,wd);
    const R={c,n,w,S,ms,band,K,fins,idx,put,wins,wd,stretched,from:ax[idx[0]],
      worst:{v:fins[kW],d:ax[idx[kW]]},mid:{v:fins[kM],d:ax[idx[kM]]},best:{v:fins[kB],d:ax[idx[kB]]},medP,
      putAt:m=>c.p0+c.c*m-(wd&&m>=wd.m?wd.a:0),
      proxy:w.length>1||w[0][0]!=="VOO"?w.filter(([s])=>S.starts[s]&&S.starts[s]>ax[idx[0]+1]||!S.starts[s]).map(([s])=>s):[]};
    // Retiro: cuánto cuesta al final y si ese año ibas perdiendo
    if(wd){const noWd=fin(medR,0,n,c.p0,c.c,null),putW=c.p0+c.c*(wd.m-1);R.wdCost=noWd-medP[n];R.wdLow=atWd.filter(v=>v<putW).length/K;R.wdHave=run(medR,0,n,c.p0,c.c,null)[wd.m]}
    // Crisis real en el año N, dentro del periodo típico
    if(c.cr){const cs=crisisSeq(w,c.cr.k);if(cs){const m0=Math.min(n-1,(Math.max(1,c.cr.y)-1)*12),len=Math.min(cs.seq.length,n-m0),r2=medR.slice();for(let k=0;k<len;k++)r2[m0+k]=cs.seq[k];
      const p=run(r2,0,n,c.p0,c.c,wd),pS=run(r2,0,n,c.p0,c.c,wd,[m0,m0+len]),pre=p[m0];
      const rec=pp=>ddBack(pp,m0,Math.min(n,m0+len),n);
      const a=rec(p),b=rec(pS);R.cr={...cs,assetDd:cs.dd,m0,len,path:p,dd:a.dd,back:a.b,backStop:b.b,endStop:pS[n],putStop:c.c*Math.max(0,Math.min(len,n-m0)),cut:len<cs.seq.length||(cs.rec==null),key:CRS.find(x=>x[0]===c.cr.k)[1]}}}
    // Comparar con otras opciones en los mismos periodos
    const alts=[];const stat=r=>{const f=idx.map(i=>fin(r,i,n,c.p0,c.c,wd)),s=f.slice().sort((a,b)=>a-b);return{p:[pq(s,.1),pq(s,.5),pq(s,.9)],f}};
    const me={k:"me",l:t("lb.this"),p:[pq(fins.slice().sort((a,b)=>a-b),.1),pq(fins.slice().sort((a,b)=>a-b),.5),pq(fins.slice().sort((a,b)=>a-b),.9)],f:fins};alts.push(me);
    if(c.mix!=="VOO")alts.push({k:"VOO",l:"S&P 500",...stat(seqOf([["VOO",1]]).r)});
    if(c.mix!=="mine"&&holdings.length)alts.push({k:"mine",l:t("lb.mine"),...stat(seqOf(weightsOf("mine")).r)});
    if(c.mix==="mine"&&w.length>1){const top=w[0][0],rest=w.slice(1),tt=rest.reduce((a,x)=>a+x[1],0);alts.push({k:"noTop",l:t("lb.noTop",{s:lab(top)}),...stat(seqOf(rest.map(([s,q])=>[s,q/tt])).r)})}
    alts.push({k:"cash",l:t("lb.cash",{r:fix(c.rate,c.rate%1?1:0)}),...stat(cashSeq(c.rate).r)});
    alts.forEach(a=>{if(a!==me)a.beat=a.f.filter((v,k)=>fins[k]>v).length/K});R.alts=alts;
    // De una vez vs. repartido en 12 meses
    {const Sx=c.p0>0?c.p0:c.c*12;if(Sx>0){let lw=0,wk=-1,wl=Infinity,ws=0;idx.forEach(i=>{let l=Sx,s=0;for(let m=0;m<n;m++){if(m<12)s+=Sx/12;const g=1+S.r[i+m];l*=g;s*=g}if(l>s)lw++;if(l<wl){wl=l;ws=s;wk=i}});
      R.lump={S:Sx,wins:lw/K,worst:{l:wl,s:ws,d:ax[wk]}}}}
    return R}
  /* ---------- Estado ---------- */
  const def=()=>{const fx=fxNow(),r=v=>{if(!(v>0))return 0;const m=Math.pow(10,Math.max(0,Math.floor(Math.log10(v))-1));return Math.round(v/m)*m};
    const inv=holdings.reduce((a,h)=>a+(D.precios[h.s]?h.q*D.precios[h.s].precio:0),0)*fx,rates=cash.filter(x=>x.rate>0&&(x.cur||CUR)===CUR);
    return{mix:holdings.length?"mine":"VOO",p0:r(inv)||r(1000*fx),c:(typeof planMonthly==="function"&&planMonthly())||r(100*fx),y:10,cr:null,wd:null,rate:rates.length?Math.round(rates.reduce((a,x)=>a+x.rate,0)/rates.length*10)/10:4,inf:3}};
  let ST=null;const st=()=>ST||(ST=Object.assign(def(),store.get("lab",{})));
  const save=()=>store.set("lab",ST);
  let TAB=null,LAST=null;
  /* ---------- Pestañas de Simular ---------- */
  function tabs(){const v=$("v-what");let bar=$("smTabs");if(!bar){bar=E("div",{class:"seg lab-tabs",id:"smTabs",role:"tablist"});const sub=E("p",{class:"note lab-tabsub",id:"smTabSub"});
      const disc=v.querySelector(".sm-disc.first");disc.before(bar,sub);const lb=E("div",{id:"labBody",class:"lab-body"});$("whatBody").after(lb)}
    bar.innerHTML="";[["plan","lb.tabPlan"],["inv","lb.tabInv"],["cr","lb.tabCr"]].forEach(([k,l])=>{const b=E("button",{type:"button",role:"tab","aria-selected":String(TAB===k),"aria-pressed":String(TAB===k)},t(l));
      b.onclick=()=>{if(TAB===k)return;TAB=k;store.set("lab.tab",k);const arg=k==="plan"?"plan":k==="cr"?"crisis":(SM&&SM.s?encodeURIComponent(SM.s):"");ROUTE_ARG=arg;tabs.arg=arg;history.replaceState(null,"","#what"+(arg?"?"+arg:""));rWhat()};bar.append(b)});
    $("smTabSub").textContent=t(TAB==="plan"?"lb.sPlan":TAB==="cr"?"lb.sCr":"lb.sInv");$("smTabSub").hidden=true}
  const _rWhat=rWhat;
  function wrap(soft){const a=(ROUTE_ARG||"").split("&")[0];if(a!==tabs.arg){tabs.arg=a;if(a==="plan")TAB="plan";else if(a==="crisis")TAB="cr";else if(a&&D.precios[safeDec(a)])TAB="inv"}
    if(!TAB)TAB=store.get("lab.tab","plan");tabs();
    $("esWhat").hidden=TAB!=="cr";$("whatBody").hidden=TAB!=="inv";$("labBody").hidden=TAB!=="plan";
    /* app.js vuelve a pintar todo al cambiar el tamaño (en el celular, también al abrir el teclado): ahí solo se redibuja el gráfico */
    if(TAB==="plan"&&!soft&&LAST&&$("labBody").querySelector(".lab-q")&&typeof ROUTE_T==="number"&&performance.now()-ROUTE_T>400){const fb=$("labBody").querySelector(".lab-fan");if(fb&&fb.clientWidth!==fb.dataset.w*1)fan(fb,LAST);return}
    if(TAB==="inv")_rWhat(soft);else if(TAB==="cr")$("esWhat").replaceChildren(PyEstres.card());else render(soft)}
  /* ---------- Pantalla "Tu plan" ----------
     Nivel 1 (siempre a la vista): una pregunta, tres controles (cuánto, cada cuánto, cuántos años) y la respuesta en grande con su gráfico.
     Nivel 2 "Ver qué podría salir mal": peor y mejor caso con fecha, una crisis en el año que elijas y sacar dinero.
     Nivel 3 "Más opciones": en qué, con cuánto empiezas, comparar, de una vez o en partes, inflación y dólar, escenarios guardados.
     La crisis y el retiro solo cuentan si el nivel 2 está abierto: nada escondido cambia el resultado que se ve. */
  const once=c=>!(c.c>0);
  const eff=c=>PyLv.is("plan2")?c:Object.assign({},c,{cr:null,wd:null});
  const yrs=n=>n===1?t("u.y1"):t("lb.yrN",{n});
  const mixIn=c=>c.mix==="mine"?t("lb.inMine"):c.mix==="VOO"?t("lb.inSP"):t("lb.inX",{s:nm(c.mix)});
  function render(soft){const box=$("labBody"),c=st();
    if(typeof HIST!=="undefined"&&!HIST&&!render.tried){render.tried=true;box.replaceChildren(E("p",{class:"card pad muted lab-load"},t("lb.loading")));loadHist().then(()=>{reset();if(VIEW==="what"&&TAB==="plan")render()});return}
    const y0=soft?scrollY:null;box.style.minHeight=box.offsetHeight+"px";box.innerHTML="";
    if(c.mix==="mine"&&!holdings.length)c.mix="VOO";
    const lv2=PyLv.is("plan2"),lv3=PyLv.is("plan3"),fmtN=v=>(+v||0).toLocaleString(loc(),{maximumFractionDigits:NODEC.includes(CUR)?0:2});
    // ===== Nivel 1 =====
    const q=E("section",{class:"card pad lab-q lv1"}),ask=E("h2",{class:"lab-ask"}),l1=E("div",{class:"lab-l1"}),a1=E("div",{class:"lab-a1","aria-live":"polite"});
    q.append(E("div",{class:"lab-qL"},ask,l1),a1);box.append(q);
    {const f=E("label",{class:"field lv-big"},E("span",{},t("lb.amt")));const i=E("input",{id:"labAmt",type:"text",inputmode:"decimal",autocomplete:"off"});i.value=fmtN(once(c)?c.p0:c.c);
      i.addEventListener("change",()=>{const n=PyParse.num(i.value),v=Number.isFinite(n)&&n>=0&&n<1e13?n:0;if(once(c))c.p0=v;else c.c=v;i.value=fmtN(v);save();draw()});f.append(i);
      const fq=E("div",{class:"field"});const seg=E("div",{class:"seg lv-seg",role:"group","aria-label":t("lb.freq")});
      [["1","lb.f1"],["m","lb.fm"]].forEach(([k,l])=>{const b=E("button",{type:"button","aria-pressed":String((k==="1")===once(c))},t(l));
        b.onclick=()=>{if((k==="1")===once(c))return;if(k==="1"){c.cPrev=c.c;if(!(c.p0>0))c.p0=c.c;c.c=0}else{const fx=fxNow();c.c=c.cPrev>0?c.cPrev:Math.round(100*fx)}save();render(true)};seg.append(b)});fq.append(seg);
      const yv=E("b",{class:"lab-yv"},yrs(c.y)),yr=E("input",{type:"range",min:"1",max:"40",step:"1",value:String(c.y),"aria-label":t("lb.years",{n:c.y})});
      yr.oninput=()=>{c.y=+yr.value;yv.textContent=yrs(c.y);yr.setAttribute("aria-label",t("lb.years",{n:c.y}));fixYears();save();draw()};
      l1.append(f,fq,E("div",{class:"lab-yrs"},yv,yr))}
    // ===== Nivel 2 =====
    const d2=PyLv.box("plan2","⚠️",t("lv.bad"),()=>render(true));box.append(d2);
    const r2=E("div",{class:"lab-r2"}),crRes=E("div"),wdRes=E("div");
    if(lv2){const B=d2.body;B.append(r2);
      const sup=E("div",{class:"lab-sup"});sup.append(E("span",{class:"lbl"},t("lb.sup")),E("p",{class:"note"},t("lb.supS")));
      const yearSel=(v,on)=>{const s=E("select",{"aria-label":t("lb.inYear")});for(let k=1;k<=c.y;k++)s.append(E("option",{value:String(k)},String(k)));s.value=String(Math.min(v,c.y));s.onchange=()=>on(+s.value);return s};
      const crBox=E("div",{class:"lab-opt"+(c.cr?" on":"")}),crT=E("button",{type:"button",class:"lab-tg","aria-pressed":String(!!c.cr)},(c.cr?"✓ ":"＋ ")+"📉 "+t("lb.addCr"));
      crT.onclick=()=>{c.cr=c.cr?null:{k:"2007-10",y:Math.min(3,c.y)};save();render(true)};crBox.append(crT);
      if(c.cr){const cs=E("select",{"aria-label":t("lb.which")});CRS.forEach(([d,k])=>cs.append(E("option",{value:d},t(k))));cs.value=c.cr.k;cs.onchange=()=>{c.cr.k=cs.value;save();draw()};
        crBox.append(E("div",{class:"lab-row"},E("label",{class:"field"},E("span",{},t("lb.which")),cs),E("label",{class:"field lab-yr"},E("span",{},t("lb.inYear")),yearSel(c.cr.y,v=>{c.cr.y=v;save();draw()}))),crRes)}
      const wdBox=E("div",{class:"lab-opt"+(c.wd?" on":"")}),wdT=E("button",{type:"button",class:"lab-tg","aria-pressed":String(!!c.wd)},(c.wd?"✓ ":"＋ ")+"💸 "+t("lb.addWd"));
      wdT.onclick=()=>{c.wd=c.wd?null:{a:Math.round((c.p0+c.c*12*Math.min(5,c.y))*.3/100)*100||100,y:Math.min(5,c.y)};save();render(true)};wdBox.append(wdT);
      if(c.wd){const f=E("label",{class:"field"},E("span",{},t("lb.amtWd")+" ("+CUR+")"));const i=E("input",{type:"text",inputmode:"decimal",autocomplete:"off"});i.value=c.wd.a.toLocaleString(loc(),{maximumFractionDigits:0});
        i.onchange=()=>{const n=PyParse.num(i.value);c.wd.a=Number.isFinite(n)&&n>0?n:0;i.value=c.wd.a.toLocaleString(loc(),{maximumFractionDigits:0});save();draw()};f.append(i);
        wdBox.append(E("div",{class:"lab-row"},f,E("label",{class:"field lab-yr"},E("span",{},t("lb.inYear")),yearSel(c.wd.y,v=>{c.wd.y=v;save();draw()}))),wdRes)}
      sup.append(crBox,wdBox);B.append(sup)}
    function fixYears(){if(c.cr&&c.cr.y>c.y)c.cr.y=c.y;if(c.wd&&c.wd.y>c.y)c.wd.y=c.y;box.querySelectorAll(".lab-yr select").forEach(s=>{const v=+s.value;s.innerHTML="";for(let j=1;j<=c.y;j++)s.append(E("option",{value:String(j)},String(j)));s.value=String(Math.min(v,c.y))})}
    // ===== Nivel 3 =====
    const d3=PyLv.box("plan3","⚙️",t("lv.more"),()=>render(true));box.append(d3);const r3=E("div",{class:"lab-r3"});
    if(lv3){const B=d3.body,ctl=E("div",{class:"lab-sec lab-ctl"});B.append(ctl);
      // ¿En qué?
      const opts=[...(holdings.length?[["mine",t("lb.mine")]]:[]),["VOO","S&P 500"]];
      const chips=E("div",{class:"chips lab-chips"});opts.forEach(([k,l])=>{const b=E("button",{type:"button",class:"chip","aria-pressed":String(c.mix===k)},l);b.onclick=()=>{c.mix=k;save();render(true)};chips.append(b)});
      const sel=E("select",{class:"sm-sel","aria-label":t("lb.other")});sel.append(E("option",{value:""},t("lb.other")));ALL.filter(x=>D.precios[x]&&!/^\^|=F$/.test(x)&&x!=="VOO").sort((a,b)=>nm(a).localeCompare(nm(b))).forEach(x=>sel.append(E("option",{value:x},`${nm(x)} · ${lab(x)}`)));
      if(!opts.some(o=>o[0]===c.mix))sel.value=c.mix;sel.onchange=()=>{if(sel.value){c.mix=sel.value;save();render(true)}};chips.append(sel);
      ctl.append(E("span",{class:"lbl"},t("lb.with")),chips);
      // Con cuánto empiezas (solo si aportas cada mes: "una vez" ya es lo que pones al empezar)
      if(!once(c)){const f=E("label",{class:"field lab-p0"},E("span",{},t("lb.p0")+" ("+CUR+")"));const i=E("input",{id:"labP0",type:"text",inputmode:"decimal",autocomplete:"off"});i.value=fmtN(c.p0);
        i.addEventListener("change",()=>{const n=PyParse.num(i.value);c.p0=Number.isFinite(n)&&n>=0&&n<1e13?n:0;i.value=fmtN(c.p0);save();draw()});f.append(i);ctl.append(f)}
      B.append(r3);
      // Escenarios guardados
      const sv=E("div",{class:"lab-sec lab-saved"});const paintSaved=()=>{sv.innerHTML="";const L=store.get("lab.saved",[]);sv.append(E("span",{class:"lbl"},t("lb.saved")));const g=E("div",{class:"chips"});
        L.forEach((x,k)=>{const ch=E("span",{class:"chip lab-sv"}),b=E("button",{type:"button",class:"lab-svb"},x.n),d=E("button",{type:"button",class:"lab-svx","aria-label":t("lb.del",{n:x.n})},"×");
          b.onclick=()=>{ST=Object.assign(def(),x.cfg);if(ST.cr||ST.wd)PyLv.set("plan2",true);save();render(true)};d.onclick=()=>{const L2=store.get("lab.saved",[]);L2.splice(k,1);store.set("lab.saved",L2);paintSaved()};ch.append(b,d);g.append(ch)});
        const add=E("button",{type:"button",class:"chip lab-add"},"＋ "+t("lb.save"));add.onclick=()=>nameIt();g.append(add);sv.append(g)};paintSaved();B.append(sv);
      function nameIt(){sheet((sh,close)=>{sh.append(E("h2",{},t("lb.nameQ")));const i=E("input",{type:"text",maxlength:"40",placeholder:t("lb.namePh"),class:"lab-name"});const ok=E("button",{type:"button",class:"btn pri"},t("lb.save"));
        const go=()=>{const n=i.value.trim()||t("lb.namePh").replace(/^[^:]*:\s*/,"");const L=store.get("lab.saved",[]).filter(x=>x.n!==n);L.unshift({n,cfg:JSON.parse(JSON.stringify(eff(c)))});store.set("lab.saved",L.slice(0,10));close();paintSaved();toast(t("lb.savedOk"))};
        ok.onclick=go;i.onkeydown=e=>{if(e.key==="Enter")go()};sh.append(i,ok);setTimeout(()=>i.focus(),250)})}
      B.append(E("a",{class:"lab-tm",href:"#sim"},E("b",{},t("lb.tm")+" ›"),E("span",{class:"note"},t("lb.tmS"))))}
    function draw(){a1.innerHTML="";r2.innerHTML="";r3.innerHTML="";crRes.innerHTML="";wdRes.innerHTML="";
      const pv=once(c)?[c.p0]:c.p0>0?[c.p0,c.c]:[c.c];ask.replaceChildren(...fill(t(once(c)?"lb.ask1":c.p0>0?"lb.askPM":"lb.askM",{yy:yrs(c.y),m:mixIn(c),p:"\u0001",c:c.p0>0||once(c)?"\u0002":"\u0001"}),pv,m0));
      if(!(c.p0>0)&&!(c.c>0)){a1.append(E("p",{class:"muted"},t("lb.zero")));return}
      const R=compute(eff(c));LAST=R;paint1(a1,R,lv3);if(lv2)paint2(r2,crRes,wdRes,R);if(lv3)paint3(r3,R,draw)}
    draw();box.style.minHeight="";if(soft)scrollTo(0,y0);else rollIn(box)}
  /* ---------- Nivel 1: la respuesta ---------- */
  function paint1(a1,R,axis){const c=R.c,k10=Math.round(R.wins*10);
    a1.append(E("span",{class:"lbl lab-typk"},E("i",{class:"m"}),t("lb.typ")),E("b",{class:"lv-num lab-money","data-roll":""},money(R.mid.v)));
    const wt=R.wd?t("lb.win",{k:k10}):null,dots=E("div",{class:"sm-dots",role:"img","aria-label":wt||t("lb.win",{k:k10})});for(let i=0;i<10;i++)dots.append(E("i",{class:i<k10?"up":"dn"}));
    a1.append(E("div",{class:"lab-win"},dots,wt?E("p",{},wt):sent("lb.win2",{k:String(k10),v:R.put},"",m0)));
    const fb=E("div",{class:"chartbox lab-fan"+(axis?"":" simple")});a1.append(fb);
    a1.append(E("div",{class:"lab-lg"},axis?E("span",{},E("i",{class:"m"}),t("lb.typ")):null,E("span",{},E("i",{class:"p"}),t("lb.put")),E("span",{},E("i",{class:"b"}),t("lb.band")),R.cr?E("span",{},E("i",{class:"c"}),t("lb.crL")):null));
    const sh=E("button",{type:"button",class:"btn lab-share"},"⤴ "+t("lb.share1"));sh.onclick=()=>shareSheet(R);a1.append(sh);
    fb.dataset.axis=axis?"1":"";requestAnimationFrame(()=>fan(fb,R))}
  /* ---------- Nivel 2: lo que podría salir mal ---------- */
  function paint2(r2,crRes,wdRes,R){const c=R.c,mixN=c.mix==="mine"?t("lb.mine"):c.mix==="VOO"?"S&P 500":nm(c.mix);
    const ul=E("ul",{class:"lab-wb"});
    [["worst","📉","lb.worstS","dn"],["mid","🎯","lb.midS2",""],["best","📈","lb.bestS","up"]].forEach(([k,ic,key,cl])=>{const v=R[k].v;
      const li=E("li",{class:"lab-wbi"},E("span",{class:"lab-wbic","aria-hidden":"true"},ic),sent2(t(key,{d:mon(R[k].d),v:"\u0001"}),[v],""),E("span",{class:"chg "+cl},t("lb.x",{x:fix(R.put>0?v/R.put:1,v/R.put<10?1:0)})));ul.append(li)});
    r2.append(E("h3",{},t("lb.wbT")),ul,sent("lb.putTot",{v:R.put},"note"),E("p",{class:"note"},t("lb.resS",{k:R.K.toLocaleString(loc()),y:c.y,d:mon(R.from)})));
    if(R.stretched)r2.append(E("p",{class:"note lab-warn"},t("lb.stretch",{s:mixN,y:c.y})));else if(R.proxy.length)r2.append(E("p",{class:"note"},t("lb.proxy",{s:R.proxy.map(lab).join(", ")})));
    // Crisis
    if(R.cr){const k=R.cr,s=E("div",{class:"lab-cr"}),aN=k.proxy.length>=R.w.length?"S&P 500":c.mix==="mine"?t("lb.mine"):c.mix==="VOO"?"S&P 500":lab(c.mix);s.append(E("h3",{},t("lb.crT",{y:c.cr.y,c:t(k.key)})),E("p",{class:"note"},t("lb.crS")));
      const g=E("div",{class:"lab-kpis"});
      g.append(E("div",{class:"lab-kpi dn"},E("span",{class:"lbl"},"📉 "+t("lb.crDrop")),E("b",{},"−"+Math.abs(Math.round(k.dd*100))+" %"),E("span",{class:"note"},t("lb.crMkt",{s:aN,x:"−"+Math.abs(Math.round(k.assetDd*100))+" %"}))));
      g.append(E("div",{class:"lab-kpi"},E("span",{class:"lbl"},"⏱ "+t("lb.crBack")),E("b",{},k.back!=null?dur(k.back):"—"),E("span",{class:"note"},k.back==null?t("lb.crNoBack"):k.rec!=null?t("lb.crAsset",{s:aN,d:dur(k.rec)}):t("lb.crNoBack"))));
      s.append(g);
      if(k.back!=null&&k.rec!=null&&k.back<k.rec&&c.c>0)s.append(E("p",{class:"lab-tip"},"💡 "+t("lb.crWhy")));
      const endN=k.path[R.n],noCr=R.medP[R.n];s.append(sent(endN>=noCr?"lb.crEndUp":"lb.crEnd",{a:endN,b:noCr},"lab-line"));
      if(c.c>0&&endN>k.endStop){s.append(sent("lb.crStop",{v:endN-k.endStop,p:k.putStop},"lab-line"))}
      if(k.proxy.length)s.append(E("p",{class:"note"},t("lb.crProxy",{s:k.proxy.map(lab).join(", ")})));if(k.cut)s.append(E("p",{class:"note"},t("lb.crCut")));
      crRes.append(s)}
    // Retiro
    if(R.wd){const s=E("div",{class:"lab-wd"});const h=E("h3");h.append(...fill(t("lb.wdT",{v:"\u0001",y:c.wd.y}),[R.wd.a]));s.append(h);
      if(R.wdHave!=null&&R.wdHave<R.wd.a)s.append(sent("lb.wdNo",{y:String(c.wd.y),v:R.wdHave},"lab-line"));
      else{const x=R.wdCost/R.wd.a;s.append(sent2("💸 "+t("lb.wdCost",{v:"\u0001",x:fix(x,1)}),[R.wdCost],"lab-line"));
        const kk=Math.round(R.wdLow*10);s.append(E("p",{class:"note"},t("lb.wdLow",{k:kk})))}wdRes.append(s)}}
  /* ---------- Nivel 3: más opciones ---------- */
  function paint3(res,R,redraw){const c=R.c,ST0=st();
    // Comparar
    {const s=E("section",{class:"lab-sec lab-cmp"});s.append(E("h3",{},t("lb.cmpT")),E("p",{class:"note"},t("lb.cmpS")));
      const mx=Math.max(...R.alts.map(a=>a.p[2]),R.put)*1.04||1,L=E("div",{class:"lab-bars"});
      R.alts.forEach(a=>{const row=E("div",{class:"lab-br"+(a.k==="me"?" me":"")}),tr=E("div",{class:"lab-tr"}),rg=E("i",{class:"rg"}),dt=E("i",{class:"dt"}),pl=E("i",{class:"pl"});
        rg.style.left=a.p[0]/mx*100+"%";rg.style.width=Math.max(1,(a.p[2]-a.p[0])/mx*100)+"%";dt.style.left=a.p[1]/mx*100+"%";pl.style.left=R.put/mx*100+"%";tr.append(pl,rg,dt);
        row.append(E("span",{class:"lab-bl"},a.l),tr,E("b",{class:"lab-money num"},short(a.p[1])));L.append(row)});
      s.append(L,E("p",{class:"note lab-putk"},"┆ "+t("lb.put")));if(CUR!=="USD"&&D.fx[CUR])s.append(E("p",{class:"note"},t("lb.fxNo")));
      const ul=E("ul",{class:"sx-facts"});
      R.alts.filter(a=>a.k!=="me").forEach(a=>{const k=Math.round(a.beat*10);ul.append(E("li",{},t("lb.beat",{a:t("lb.this"),b:LANG!=="de"&&a.k!=="VOO"?a.l.charAt(0).toLowerCase()+a.l.slice(1):a.l,k})))});s.append(ul);
      const rf=E("label",{class:"field lab-rate"},E("span",{},t("lb.rate")));const ri=E("input",{type:"number",min:"0",max:"60",step:"0.5",value:String(c.rate)});ri.onchange=()=>{ST0.rate=Math.max(0,Math.min(60,+ri.value||0));save();redraw()};rf.append(ri);s.append(rf);res.append(s)}
    // De una vez o de a poco
    if(R.lump){const s=E("section",{class:"lab-sec lab-lump"}),l=R.lump;s.append(E("h3",{},t("lb.lumpT")),sent("lb.lumpS",{v:l.S},"note"));
      const k=Math.round(l.wins*10),duel=E("div",{class:"lab-duel"});const a=E("i",{class:"lab-dw a"}),b=E("i",{class:"lab-dw b"});
      a.style.flexGrow=String(Math.max(.3,k));b.style.flexGrow=String(Math.max(.3,10-k));duel.append(a,b);
      const dl=E("div",{class:"lab-dl"},E("span",{},E("i",{class:"a"}),E("b",{},t("lb.once"))," "+k+"/10"),E("span",{},E("i",{class:"b"}),E("b",{},t("lb.spread"))," "+(10-k)+"/10"));s.append(duel,dl,E("p",{},t("lb.lumpWin",{k})));
      s.append(sent2(t("lb.lumpW",{d:mon(l.worst.d),a:"\u0001",b:"\u0002"}),[l.worst.l,l.worst.s],"note"),E("p",{class:"lab-tip"},"💡 "+t("lb.lumpWhy")));res.append(s)}
    // Inflación y dólar
    {const s=E("section",{class:"lab-sec lab-inf"});s.append(E("h3",{},t("lb.infT")));
      const f=E("label",{class:"field lab-rate"},E("span",{},t("lb.inf")));const ii=E("input",{type:"number",min:"0",max:"100",step:"0.5",value:String(c.inf)});f.append(ii);
      const out=E("div");const pi=()=>{out.innerHTML="";const real=R.mid.v/Math.pow(1+ST0.inf/100,c.y);
        const bars=E("div",{class:"sx-bars"});[[t("lb.typ"),R.mid.v,""],[t("lb.today"),real,"dn"]].forEach(([lb,v,cl])=>{const r=E("div",{class:"sx-bar"}),tr=E("span",{class:"sx-tr"}),fl=E("i",{class:cl});fl.style.width=Math.max(2,v/R.mid.v*100)+"%";tr.append(fl);r.append(E("span",{class:"note"},lb),tr,E("b",{class:"lab-money"},money(v)));bars.append(r)});
        out.append(sent2(t("lb.infR",{i:fix(ST0.inf,ST0.inf%1?1:0),y:c.y,a:"\u0001",b:"\u0002"}),[R.mid.v,real],"lab-line"),bars,E("p",{class:"note"},t("lb.infS")))};
      ii.onchange=()=>{ST0.inf=Math.max(0,Math.min(100,+ii.value||0));save();pi()};pi();s.append(f,out);
      const F=CUR!=="USD"&&D.fx[CUR]?.serie;if(F&&F.length>60){const a=F[0][1],b=D.fx[CUR].precio,ch=b/a-1;const yrs=[];for(let i=0;i<F.length;i++){const tt=T(F[i][0])+365*864e5;if(tt>T(F.at(-1)[0]))break;yrs.push(valAt(F,tt)/F[i][1]-1)}
        const lo=Math.min(...yrs),hi=Math.max(...yrs);s.append(E("hr"),E("p",{class:"lab-line"},t("lb.fx5",{d:mon(F[0][0].slice(0,7)),a:fix(a,a<20?2:0),b:fix(b,b<20?2:0),c:CUR,x:pctf(ch*100)})),E("p",{class:"note"},t(ch>=0?"lb.fxUp":"lb.fxDn",{c:CUR})));
        s.append(sent2(t("lb.fxR",{a:pctf(lo*100),b:pctf(hi*100),lo:"\u0001",hi:"\u0002"}),[R.mid.v*(1+lo),R.mid.v*(1+hi)],"lab-line"))}
      res.append(s)}}
  /* Frases con montos que se pueden ocultar: \u0001 y \u0002 marcan dónde va cada monto */
  function fill(txt,vals,f){const parts=txt.split(/([\u0001\u0002])/),out=[];parts.forEach(p=>{if(p==="\u0001")out.push(M(vals[0],f));else if(p==="\u0002")out.push(M(vals[1],f));else if(p)out.push(document.createTextNode(p))});return out}
  function sent2(txt,vals,cls,f){const p=E("p",{class:cls});p.append(...fill(txt,vals,f));return p}
  function sent(key,v,cls,f){const keys=Object.keys(v).filter(k=>typeof v[k]==="number"),vv={},vals=[];keys.forEach((k,i)=>{vv[k]=i?"\u0002":"\u0001";vals.push(v[k])});Object.keys(v).forEach(k=>{if(!keys.includes(k))vv[k]=v[k]});return sent2(t(key,vv),vals,cls,f)}
  /* ---------- Abanico en SVG ---------- */
  function fan(box,R){if(!box.isConnected)return;box.innerHTML="";box.dataset.w=box.clientWidth;const AX=box.dataset.axis==="1",W=Math.max(280,box.clientWidth),H=W<520?220:270,m={l:6,r:AX?58:8,t:12,b:24};
    const svg=sv("svg",{viewBox:`0 0 ${W} ${H}`,class:"big",role:"img","aria-label":t("lb.resT")}),tip=E("div",{class:"tip lab-money",hidden:""});box.append(svg,tip);
    const n=R.n,ys=[...R.band.map(b=>b[2]),...R.medP,R.put];if(R.cr)ys.push(...R.cr.path);const y1=Math.max(...ys)*1.06||1;
    const X=mm=>m.l+(W-m.l-m.r)*mm/n,Y=v=>m.t+(H-m.t-m.b)*(1-Math.max(0,v)/y1);
    for(let k=0;k<=4;k++){const v=y1*k/4,y=Y(v);svg.append(sv("line",{x1:m.l,x2:W-m.r,y1:y,y2:y,stroke:"var(--line)","stroke-dasharray":k?"2 4":"none"}));if(AX)svg.append(svt({x:W-m.r+6,y:y+4,"font-size":"11",fill:"var(--faint)",class:"lab-money","font-family":"Seed Grotesca, system-ui, sans-serif"},short(v)))}
    const yrs=R.c.y,mxL=W<520?3:5,stepY=[1,2,5,10,20].find(s=>yrs/s<=mxL)||20;for(let yv=0;yv<=yrs;yv+=stepY){if(yv&&yrs-yv<stepY*.6&&yv!==yrs)continue;if(!AX&&yv&&yv!==yrs)continue;const x=X(yv*12);svg.append(svt({x,y:H-6,"text-anchor":yv===0?"start":yv===yrs?"end":"middle","font-size":"11",fill:"var(--faint)"},yv?t("lb.year",{n:yv}):t("lb.today")))}if(yrs%stepY)svg.append(svt({x:X(n),y:H-6,"text-anchor":"end","font-size":"11",fill:"var(--faint)"},t("lb.year",{n:yrs})));
    const up=R.ms.map((mm,k)=>[X(mm),Y(R.band[k][2])]),dn=R.ms.map((mm,k)=>[X(mm),Y(R.band[k][0])]).reverse();
    svg.append(sv("path",{d:"M"+[...up,...dn].map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join("L")+"Z",fill:"var(--accent)","fill-opacity":".14",stroke:"none"}));
    const line=(pts,a)=>sv("path",Object.assign({d:"M"+pts.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join("L"),fill:"none","stroke-linejoin":"round"},a));
    svg.append(line(Array.from({length:n+1},(_,mm)=>[X(mm),Y(R.putAt(mm))]),{stroke:"var(--muted)","stroke-width":"1.4","stroke-dasharray":"4 4"}));
    if(R.cr){svg.append(sv("rect",{x:X(R.cr.m0),y:m.t,width:Math.max(2,X(R.cr.m0+R.cr.len)-X(R.cr.m0)),height:H-m.t-m.b,fill:"var(--down)","fill-opacity":".06"}));svg.append(line(Array.from(R.cr.path,(v,mm)=>[X(mm),Y(v)]),{stroke:"var(--down)","stroke-width":"2.2"}))}
    svg.append(line(Array.from(R.medP,(v,mm)=>[X(mm),Y(v)]),{stroke:"var(--fg)","stroke-width":"2.6"}));
    const g=sv("g",{opacity:"0"}),vl=sv("line",{y1:m.t,y2:H-m.b,stroke:"var(--faint)","stroke-dasharray":"3 3"}),dt=sv("circle",{r:"4",fill:"var(--fg)"});g.append(vl,dt);svg.append(g);
    svg.onpointermove=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,mm=Math.max(0,Math.min(n,Math.round((x-m.l)/(W-m.l-m.r)*n))),k=R.ms.reduce((b,v,i)=>Math.abs(v-mm)<Math.abs(R.ms[b]-mm)?i:b,0);
      g.setAttribute("opacity","1");vl.setAttribute("x1",X(mm));vl.setAttribute("x2",X(mm));dt.setAttribute("cx",X(mm));dt.setAttribute("cy",Y(R.medP[mm]));
      tip.hidden=false;tip.innerHTML="";tip.append(E("b",{},mm?t("lb.year",{n:fix(mm/12,mm%12?1:0)}):t("lb.today")),E("span",{},t("lb.typ")+": "+money(R.medP[mm])),R.cr?E("span",{class:"dn"},t("lb.crL")+": "+money(R.cr.path[mm])):null,E("span",{class:"note"},t("lb.band")+": "+short(R.band[k][0])+" – "+short(R.band[k][2])),E("span",{class:"note"},t("lb.put")+": "+money(R.putAt(mm))));
      const tx=X(mm)/W*r.width;tip.style.left=Math.min(r.width-170,Math.max(0,tx+10))+"px";tip.style.top="8px"};
    svg.onpointerleave=()=>{g.setAttribute("opacity","0");tip.hidden=true}}
  /* ---------- Tarjeta para compartir (Canvas 2D, sin librerías) ---------- */
  function card(R){const Wc=1080,Hc=1350,cv=document.createElement("canvas");cv.width=Wc;cv.height=Hc;const x=cv.getContext("2d"),c=R.c,H=hid();
    const F=(w,s,f)=>`${w} ${s}px ${f||'"Seed Grotesca", system-ui, sans-serif'}`;
    const bg=x.createLinearGradient(0,0,0,Hc);bg.addColorStop(0,"#121418");bg.addColorStop(1,"#08090b");x.fillStyle=bg;x.fillRect(0,0,Wc,Hc);
    const RED="#ff4d4f",GRN="#3ddc84",WHT="#f5f5f2",MUT="#9aa0a8",FNT="#5d636b";
    // marca
    x.fillStyle=RED;x.beginPath();x.arc(92,104,22,0,7);x.fill();x.fillStyle="#08090b";x.beginPath();x.ellipse(92,104,8,14,.6,0,7);x.fill();
    x.fillStyle=WHT;x.font=F(800,46);x.textBaseline="middle";x.fillText("Seed",128,106);x.fillStyle=MUT;x.font=F(500,26);x.textAlign="right";x.fillText(t("lb.attK"),Wc-72,106);x.textAlign="left";
    // título
    const mixN=c.mix==="mine"?t("lb.mine"):c.mix==="VOO"?"S&P 500":nm(c.mix);x.textBaseline="alphabetic";
    x.fillStyle=WHT;x.font=F(800,70);x.fillText(t("lb.cardT",{y:c.y}),72,236);
    x.fillStyle=MUT;x.font=F(500,32);const sub=H?t("lb.cardSubH",{m:mixN}):t("lb.cardSub",{p0:money(c.p0),c:money(c.c),m:mixN});wrapText(x,sub,72,290,Wc-144,40,2);
    // gráfico
    const gx=72,gy=370,gw=Wc-144,gh=370,n=R.n,ys=[...R.band.map(b=>b[2]),...R.medP,R.put];if(R.cr)ys.push(...R.cr.path);const y1=Math.max(...ys)*1.06||1;
    const X=mm=>gx+gw*mm/n,Y=v=>gy+gh*(1-Math.max(0,v)/y1);
    x.strokeStyle="#262a31";x.lineWidth=2;for(let k=0;k<=4;k++){const y=gy+gh*k/4;x.beginPath();x.moveTo(gx,y);x.lineTo(gx+gw,y);x.stroke()}
    x.fillStyle="rgba(255,255,255,.10)";x.beginPath();R.ms.forEach((mm,k)=>{const p=[X(mm),Y(R.band[k][2])];k?x.lineTo(...p):x.moveTo(...p)});[...R.ms].reverse().forEach((mm,k)=>x.lineTo(X(mm),Y(R.band[R.ms.length-1-k][0])));x.closePath();x.fill();
    const L=(pts,col,w,dash)=>{x.strokeStyle=col;x.lineWidth=w;x.setLineDash(dash||[]);x.lineJoin="round";x.beginPath();pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke();x.setLineDash([])};
    L(Array.from({length:n+1},(_,mm)=>[X(mm),Y(R.putAt(mm))]),FNT,3,[10,10]);
    if(R.cr){x.fillStyle="rgba(255,77,79,.08)";x.fillRect(X(R.cr.m0),gy,Math.max(3,X(R.cr.m0+R.cr.len)-X(R.cr.m0)),gh);L(Array.from(R.cr.path,(v,mm)=>[X(mm),Y(v)]),RED,5)}
    L(Array.from(R.medP,(v,mm)=>[X(mm),Y(v)]),WHT,6);
    x.fillStyle=FNT;x.font=F(500,24);x.fillText(t("lb.today"),gx,gy+gh+38);x.textAlign="right";x.fillText(t("lb.year",{n:c.y}),gx+gw,gy+gh+38);x.textAlign="left";
    // leyenda
    let lx=gx;const leg=(col,txt,dash)=>{x.fillStyle=col;if(dash){for(let k=0;k<3;k++)x.fillRect(lx+k*12,gy+gh+76,7,4)}else x.fillRect(lx,gy+gh+72,32,dash===0?20:8);x.fillStyle=MUT;x.font=F(500,24);x.fillText(txt,lx+44,gy+gh+84);lx+=44+x.measureText(txt).width+36};
    leg(WHT,t("lb.typ"));leg("rgba(255,255,255,.35)",t("lb.band"));leg(FNT,t("lb.put"),true);if(R.cr)leg(RED,t("lb.crL"));
    // tres resultados
    const ty=gy+gh+124,tw=(gw-40)/3;[["worst",RED],["mid",WHT],["best",GRN]].forEach(([k,col],i)=>{const tx=gx+i*(tw+20);x.fillStyle="#16191e";rr(x,tx,ty,tw,170,22);x.fill();x.fillStyle=col;x.fillRect(tx+24,ty,tw-48,5);
      x.fillStyle=MUT;x.font=F(600,22);x.fillText(t(k==="mid"?"lb.typ":k==="worst"?"lb.worst":"lb.best").toUpperCase(),tx+24,ty+48);
      const v=R[k].v,mult=R.put>0?v/R.put:1;x.fillStyle=WHT;x.font=F(800,H?54:fit(x,money(v),tw-48,46));x.fillText(H?xf(mult):money(v),tx+24,ty+112);
      x.fillStyle=col===WHT?MUT:col;x.font=F(600,24);x.fillText(H?(mult>=1?"+":"−")+Math.abs(Math.round((mult-1)*100))+" %":xf(mult),tx+24,ty+150)});
    let fy=ty+226;
    if(R.cr){x.fillStyle=RED;x.font=F(600,28);fy=wrapText(x,"▼ "+t("lb.cardCr",{c:t(R.cr.key),y:c.cr.y,x:"−"+Math.abs(Math.round(R.cr.dd*100))+" %",d:R.cr.back!=null?dur(R.cr.back):"—"}),gx,fy,gw,36,2)+20}
    x.fillStyle=WHT;x.font=F(600,30);fy=wrapText(x,t("lb.win",{k:Math.round(R.wins*10)}),gx,fy,gw,38,2)+8;
    x.fillStyle=FNT;x.font=F(500,22);wrapText(x,t("lb.cardFoot",{k:R.K.toLocaleString(loc()),d:mon(R.from)})+" "+t("lb.disc"),gx,Math.max(fy+4,Hc-92),gw,30,2);
    return cv}
  function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
  function fit(x,txt,w,s){let z=s;x.font=`800 ${z}px "Seed Grotesca", sans-serif`;while(z>22&&x.measureText(txt).width>w){z-=2;x.font=`800 ${z}px "Seed Grotesca", sans-serif`}return z}
  function wrapText(x,txt,a,b,w,lh,max){const words=String(txt).split(" ");let line="",n=0,y=b;for(const wd of words){const tt=line?line+" "+wd:wd;if(x.measureText(tt).width>w&&line){x.fillText(line,a,y);y+=lh;n++;line=wd}else line=tt}if(line){x.fillText(line,a,y)}return y+lh}
  /* ---------- Compartir ---------- */
  function attOf(R){const c=R.c,H=hid(),r=v=>R.put>0?Math.round(v/R.put*100)/100:1;
    const a={t:"sim",m:c.mix,y:c.y,mid:r(R.mid.v),lo:r(R.worst.v),hi:r(R.best.v),w:Math.round(R.wins*10),k:R.K};if(c.cr)a.cr=c.cr;if(!H){a.p0=c.p0;a.c=c.c;a.cur=CUR;if(c.wd)a.wd=c.wd}return a}
  function shareSheet(R){const cv=card(R),url=cv.toDataURL("image/png");PyMedir?.ev?.("sim_compartir",R.c.mix);
    sheet((sh,close)=>{sh.classList.add("lab-sheet");sh.append(E("h2",{},t("lb.shT")));const im=E("img",{src:url,alt:t("lb.cardT",{y:R.c.y}),class:"lab-prev"});sh.append(im);
      if(hid())sh.append(E("p",{class:"note"},t("lb.shHid")));
      const txt=t("lb.shTxt",{k:R.K.toLocaleString(loc())});const blobP=new Promise(res=>cv.toBlob(b=>res(b),"image/png"));
      const fr=E("button",{type:"button",class:"btn pri"},"➤ "+t("lb.shFriend"));fr.onclick=async()=>{const b=await blobP;
        if(window.PyMsg?.sendImage)window.PyMsg.sendImage(b,txt,attOf(R));else window.PyMsg?.share?.(attOf(R))};
      const acts=E("div",{class:"lab-acts"},fr);
      if(premium){const o=E("button",{type:"button",class:"btn"},"↗ "+t("lb.shOut"));o.onclick=async()=>{const b=await blobP,f=new File([b],"seed-simulacion.png",{type:"image/png"});
          try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:"Seed",text:txt});return}}catch(e){if(e&&e.name==="AbortError")return}
          const a=E("a",{href:url,download:"seed-simulacion.png"});document.body.append(a);a.click();a.remove();toast(t("lb.dl"))};acts.append(o)}
      else{const o=E("button",{type:"button",class:"btn lab-lock lk","aria-disabled":"true"},t("lb.shOut"));o.onclick=()=>{close();setTimeout(()=>location.hash="#premium",220)};acts.append(o)}
      sh.append(acts);if(!premium)sh.append(E("p",{class:"note lab-lockS"},"★ "+t("lb.shLock")))})}
  /* Adjunto "sim" en el chat: se muestra como tarjeta y abre el escenario */
  window.PyAtt=Object.assign(window.PyAtt||{},{sim(a,c){c.classList.add("sim");const mx=a.m==="mine"?t("lb.mine"):a.m==="VOO"?"S&P 500":(D.precios[a.m]?nm(a.m):a.m);
    c.append(E("span",{class:"m-att-k"},"📈 "+t("lb.attK")),E("b",{},t("lb.cardT",{y:a.y})+" · "+mx),E("span",{class:"note"},t("lb.attS",{a:xf(a.mid||1),b:xf(a.lo||1),c:xf(a.hi||1)})));
    c.onclick=()=>{const cur=st(),cfg={mix:D.precios[a.m]||a.m==="mine"?a.m:"VOO",y:Math.max(1,Math.min(40,+a.y||10)),cr:a.cr||null,wd:a.wd||null};if(a.p0!=null&&a.cur===CUR){cfg.p0=+a.p0||0;cfg.c=+a.c||0}
      ST=Object.assign(cur,cfg);if(cfg.cr||cfg.wd)PyLv.set("plan2",true);save();TAB="plan";store.set("lab.tab","plan");location.hash="#what?plan"};return c}});
  return{wrap,compute,card,st,attOf}})();
rWhat=PyLab.wrap;
