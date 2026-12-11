"use strict";
/* Seed — Comunidades (varios grupos sobre un tema) + textos nuevos de Mensajes (responder, instantáneas) y de Seguir.
   • PyComunidades.api(sb,uid): datos reales (supabase/comunidad2.sql). Si faltan las tablas devuelve null y no aparece nada roto.
   • En el modo de ejemplo los datos viven en el teléfono (mensajes.js → A.C), con la comunidad de ejemplo de gente.js.
   • Interfaz: lista (chip "Comunidades" en Mensajes), info (grupos, miembros, enlace, salir), crear y unirse por enlace (#chat?comunidad-<código>).
   Nunca se muestra dinero: solo nombres, temas y cuántas personas hay. */
Object.assign(window.TXT,{
/* Mensajes: responder */
"m.reply":["Responder","Reply","Responder","Répondre","Antworten"],
"m.replyTo":["Respondiendo a {n}","Replying to {n}","Respondendo a {n}","Réponse à {n}","Antwort an {n}"],
"m.replyX":["Cancelar respuesta","Cancel reply","Cancelar resposta","Annuler la réponse","Antwort abbrechen"],
"m.quoteGone":["Mensaje no disponible","Message not available","Mensagem indisponível","Message indisponible","Nachricht nicht verfügbar"],
"m.jump":["Ir al mensaje citado","Go to quoted message","Ir para a mensagem citada","Aller au message cité","Zur zitierten Nachricht"],
"m.more":["Más opciones del mensaje","More message options","Mais opções da mensagem","Plus d'options","Weitere Optionen"],
"m.copy":["Copiar texto","Copy text","Copiar texto","Copier le texte","Text kopieren"],
"m.copied":["Texto copiado","Text copied","Texto copiado","Texte copié","Text kopiert"],
"m.swipeTip":["Desliza un mensaje a la derecha para responderlo","Swipe a message right to reply","Deslize uma mensagem para a direita para responder","Glissez un message vers la droite pour répondre","Wische eine Nachricht nach rechts, um zu antworten"],
/* Mensajes: adjuntar e instantáneas */
"m.aCam":["Cámara","Camera","Câmera","Appareil photo","Kamera"],
"m.aCamD":["Toma una foto ahora","Take a photo now","Tire uma foto agora","Prenez une photo","Jetzt ein Foto machen"],
"m.aSnap":["Instantánea","Snap","Instantânea","Photo éphémère","Einmal-Foto"],
"m.aSnapD":["Una foto que se ve una sola vez","A photo that can be viewed once","Uma foto que se vê uma só vez","Une photo visible une seule fois","Ein Foto, das man nur einmal sieht"],
"m.once":["Ver una vez","View once","Ver uma vez","Voir une fois","Einmal ansehen"],
"m.onceOn":["Se verá una sola vez. Después desaparece del chat.","It can be viewed once. Then it disappears from the chat.","Será vista uma só vez. Depois some do chat.","Visible une seule fois, puis elle disparaît du chat.","Nur einmal sichtbar, danach verschwindet es aus dem Chat."],
"m.snap":["Instantánea","Snap","Instantânea","Photo éphémère","Einmal-Foto"],
"m.snapTap":["Foto · toca para verla","Photo · tap to view","Foto · toque para ver","Photo · touchez pour voir","Foto · zum Ansehen tippen"],
"m.snapSeen":["Instantánea vista","Snap viewed","Instantânea vista","Photo vue","Einmal-Foto angesehen"],
"m.snapSent":["Instantánea enviada","Snap sent","Instantânea enviada","Photo envoyée","Einmal-Foto gesendet"],
"m.snapOpened":["Instantánea abierta","Snap opened","Instantânea aberta","Photo ouverte","Einmal-Foto geöffnet"],
"m.snapOnce":["Solo se ve esta vez. Al cerrarla desaparece.","You can only see it now. It disappears when you close it.","Só dá para ver agora. Some ao fechar.","Visible maintenant seulement. Elle disparaît à la fermeture.","Nur jetzt sichtbar. Verschwindet beim Schließen."],
"m.snapGone":["Esta instantánea ya no está disponible","This snap is no longer available","Esta instantânea não está mais disponível","Cette photo n'est plus disponible","Dieses Einmal-Foto ist nicht mehr verfügbar"],
"m.newChat":["Nuevo chat","New chat","Nova conversa","Nouvelle discussion","Neuer Chat"],
"m.fComm":["Comunidades","Communities","Comunidades","Communautés","Communitys"],
"m.read2":["Leído","Read","Lido","Lu","Gelesen"],
/* Comunidades */
"c.title":["Comunidades","Communities","Comunidades","Communautés","Communitys"],
"c.new":["Nueva comunidad","New community","Nova comunidade","Nouvelle communauté","Neue Community"],
"c.newD":["Varios grupos sobre un mismo tema","Several groups about one topic","Vários grupos sobre um tema","Plusieurs groupes sur un même thème","Mehrere Gruppen zu einem Thema"],
"c.name":["Nombre de la comunidad","Community name","Nome da comunidade","Nom de la communauté","Name der Community"],
"c.namePh":["Ej.: Invertir desde Colombia","E.g. Investing from Colombia","Ex.: Investir do Brasil","Ex. : Investir depuis la France","z. B. Investieren aus Deutschland"],
"c.desc":["Descripción","Description","Descrição","Description","Beschreibung"],
"c.descPh":["¿De qué se habla y qué reglas tiene?","What is it about and what are the rules?","Sobre o que se fala e quais as regras?","De quoi parle-t-on et quelles sont les règles ?","Worum geht es und welche Regeln gibt es?"],
"c.create":["Crear comunidad","Create community","Criar comunidade","Créer la communauté","Community erstellen"],
"c.needName":["Ponle un nombre a la comunidad","Give the community a name","Dê um nome à comunidade","Donnez un nom à la communauté","Gib der Community einen Namen"],
"c.created":["Comunidad creada con su grupo General","Community created with its General group","Comunidade criada com o grupo Geral","Communauté créée avec son groupe Général","Community mit Gruppe „Allgemein“ erstellt"],
"c.general":["General","General","Geral","Général","Allgemein"],
"c.members":["{n} miembros","{n} members","{n} membros","{n} membres","{n} Mitglieder"],
"c.groupsN":["{n} grupos","{n} groups","{n} grupos","{n} groupes","{n} Gruppen"],
"c.groups":["Grupos de la comunidad","Groups in this community","Grupos da comunidade","Groupes de la communauté","Gruppen der Community"],
"c.joinG":["Unirme","Join","Entrar","Rejoindre","Beitreten"],
"c.openG":["Abrir","Open","Abrir","Ouvrir","Öffnen"],
"c.joinedG":["Te uniste a {n}","You joined {n}","Você entrou em {n}","Vous avez rejoint {n}","Du bist {n} beigetreten"],
"c.newGroup":["Nuevo grupo en la comunidad","New group in the community","Novo grupo na comunidade","Nouveau groupe dans la communauté","Neue Gruppe in der Community"],
"c.link":["Invitar con enlace","Invite with link","Convidar com link","Inviter avec un lien","Mit Link einladen"],
"c.linkD":["Quien tenga el enlace puede unirse a la comunidad y a su grupo General.","Anyone with the link can join the community and its General group.","Quem tiver o link pode entrar na comunidade e no grupo Geral.","Toute personne ayant le lien peut rejoindre la communauté et son groupe Général.","Wer den Link hat, kann der Community und ihrer Gruppe „Allgemein“ beitreten."],
"c.linkNew":["Cambiar enlace","Reset link","Trocar link","Changer le lien","Link erneuern"],
"c.leave":["Salir de la comunidad","Leave community","Sair da comunidade","Quitter la communauté","Community verlassen"],
"c.leaveQ":["¿Salir de {n}? También sales de sus grupos.","Leave {n}? You will also leave its groups.","Sair de {n}? Você também sai dos grupos.","Quitter {n} ? Vous quitterez aussi ses groupes.","{n} verlassen? Du verlässt auch ihre Gruppen."],
"c.left":["Saliste de la comunidad","You left the community","Você saiu da comunidade","Vous avez quitté la communauté","Du hast die Community verlassen"],
"c.joinT":["Invitación a una comunidad","Community invitation","Convite para uma comunidade","Invitation à une communauté","Einladung in eine Community"],
"c.join":["Unirme a la comunidad","Join the community","Entrar na comunidade","Rejoindre la communauté","Der Community beitreten"],
"c.open":["Ver la comunidad","View community","Ver a comunidade","Voir la communauté","Community ansehen"],
"c.joinBad":["Este enlace no sirve o la comunidad ya no existe.","This link doesn't work or the community no longer exists.","Este link não funciona ou a comunidade não existe mais.","Ce lien ne fonctionne pas ou la communauté n'existe plus.","Dieser Link funktioniert nicht oder die Community existiert nicht mehr."],
"c.joinAcct":["Para unirte a comunidades necesitas una cuenta.","You need an account to join communities.","Você precisa de uma conta para entrar em comunidades.","Il faut un compte pour rejoindre des communautés.","Du brauchst ein Konto, um Communitys beizutreten."],
"c.demo":["Comunidad de ejemplo: así se verá con personas reales.","Sample community: this is how it will look with real people.","Comunidade de exemplo: assim ficará com pessoas reais.","Communauté d'exemple : voici à quoi elle ressemblera.","Beispiel-Community: So sieht es mit echten Menschen aus."],
"c.rules":["Sin montos ni señales: aquí se aprende y nadie promete ganancias.","No amounts or tips: here people learn and no one promises returns.","Sem valores nem sinais: aqui se aprende e ninguém promete ganhos.","Ni montants ni signaux : on apprend et personne ne promet de gains.","Keine Beträge, keine Signale: Hier lernt man, niemand verspricht Gewinne."],
"c.empty":["Aún no estás en ninguna comunidad","You're not in any community yet","Você ainda não está em nenhuma comunidade","Vous n'êtes dans aucune communauté","Du bist noch in keiner Community"],
"c.emptyS":["Una comunidad reúne varios grupos sobre un tema, por ejemplo «Invertir desde Colombia».","A community gathers several groups about one topic, like “Investing from Colombia”.","Uma comunidade reúne vários grupos sobre um tema, como «Investir do Brasil».","Une communauté réunit plusieurs groupes sur un thème, comme « Investir depuis la France ».","Eine Community bündelt mehrere Gruppen zu einem Thema, z. B. „Investieren aus Deutschland“."],
"c.onlyAdmin":["Solo los admin crean grupos aquí","Only admins create groups here","Só os admins criam grupos aqui","Seuls les admins créent des groupes ici","Nur Admins erstellen hier Gruppen"],
"c.admin":["Eres admin","You're an admin","Você é admin","Vous êtes admin","Du bist Admin"],
"c.in":["En la comunidad {n}","In the community {n}","Na comunidade {n}","Dans la communauté {n}","In der Community {n}"],
"c.tooMany":["Espera un rato antes de crear otra comunidad","Wait a while before creating another community","Espere um pouco antes de criar outra comunidade","Attendez un peu avant d'en créer une autre","Warte etwas, bevor du eine weitere erstellst"],
/* Seguir */
"so.follow":["Seguir","Follow","Seguir","Suivre","Folgen"],
"so.followingB":["Siguiendo","Following","Seguindo","Abonné","Folge ich"],
"so.followReq":["Solicitado","Requested","Solicitado","Demandé","Angefragt"],
"so.followers":["Seguidores","Followers","Seguidores","Abonnés","Follower"],
"so.folLine":["{a} seguidores · {b} siguiendo","{a} followers · {b} following","{a} seguidores · {b} seguindo","{a} abonnés · {b} abonnements","{a} Follower · folgt {b}"],
"so.followingN":["Siguiendo","Following","Seguindo","Abonnements","Folge ich"],
"so.tabFollowing":["Siguiendo","Following","Seguindo","Abonnements","Folge ich"],
"so.emptyFollowing":["Aún no sigues a nadie. Sigue a personas desde su perfil para ver aquí lo que publican.","You don't follow anyone yet. Follow people from their profile to see their posts here.","Você ainda não segue ninguém. Siga pessoas pelo perfil para ver as publicações aqui.","Vous ne suivez personne. Suivez des personnes depuis leur profil pour voir leurs publications ici.","Du folgst noch niemandem. Folge Leuten über ihr Profil, um hier ihre Beiträge zu sehen."],
"so.followedT":["Ahora sigues a {n}","You now follow {n}","Agora você segue {n}","Vous suivez {n}","Du folgst jetzt {n}"],
"so.followAsk":["Su perfil es privado: le pedimos permiso. Verás sus publicaciones si acepta.","Their profile is private: we asked for permission. You'll see their posts if they accept.","O perfil é privado: pedimos permissão. Você verá as publicações se aceitar.","Profil privé : nous avons demandé l'autorisation. Vous verrez ses publications si la personne accepte.","Privates Profil: Wir haben um Erlaubnis gebeten. Du siehst die Beiträge, wenn die Person zustimmt."],
"so.unfollow":["Dejar de seguir","Unfollow","Deixar de seguir","Ne plus suivre","Nicht mehr folgen"],
"so.unfollowed":["Ya no sigues a {n}","You unfollowed {n}","Você deixou de seguir {n}","Vous ne suivez plus {n}","Du folgst {n} nicht mehr"],
"so.followNote":["Seguir solo muestra sus publicaciones en tu feed. Nunca su dinero ni su cartera.","Following only shows their posts in your feed. Never their money or portfolio.","Seguir só mostra as publicações no seu feed. Nunca o dinheiro nem a carteira.","Suivre affiche seulement ses publications. Jamais son argent ni son portefeuille.","Folgen zeigt nur Beiträge in deinem Feed. Nie Geld oder Portfolio."],
"so.followReqs":["Quieren seguirte","Want to follow you","Querem seguir você","Veulent vous suivre","Möchten dir folgen"],
"so.followAccepted":["Ahora {n} te sigue","{n} now follows you","Agora {n} segue você","{n} vous suit","{n} folgt dir jetzt"],
"so.followPend":["Solicitud pendiente: toca para cancelarla","Pending request: tap to cancel","Solicitação pendente: toque para cancelar","Demande en attente : touchez pour annuler","Anfrage ausstehend: zum Abbrechen tippen"]
});
window.PyComunidades=(()=>{
  const E=(tag,attrs,...kids)=>{const x=el(tag,attrs||{});kids.forEach(k=>{if(k!=null&&k!=="")x.append(k)});return x};
  const S=()=>PySocial,EMOS=["🏘️","🌎","🌱","📚","💰","🏠","🎓","👨‍👩‍👧","🎯","📈","🐷","⭐","🤝","🧭","☕","💡"];
  const errMsg=e=>{const m=String(e?.message||"");return t(/espera un rato/.test(m)?"c.tooMany":/no permitido/.test(m)?"g.badText":/perfil/.test(m)?"g.needProfile":/admin/.test(m)?"c.onlyAdmin":/lleno/.test(m)?"g.full":"so.err")};
  const linkUrl=c=>location.origin+location.pathname+"#chat?comunidad-"+c;
  /* ---------- Datos reales (supabase/comunidad2.sql) ---------- */
  function api(sb,uid,getG){const ok=r=>{if(r.error)throw r.error;return r.data};let list=[];
    const rpc=async(f,a)=>ok(await sb.rpc(f,a||{}));
    return{
      check:async()=>{list=await rpc("comunidad_mias");return true},
      list:()=>list,load:async()=>{list=await rpc("comunidad_mias");return list},
      get:id=>list.find(c=>c.id===id)||null,
      groups:async id=>(await rpc("comunidad_grupos",{p_comunidad:id})).map(g=>({...g,key:"g-"+g.id})),
      create:async o=>{const id=await rpc("comunidad_crear",{p_nombre:o.nombre,p_emoji:o.emoji,p_descripcion:o.descripcion||""});await getG()?.load();await sb.rpc("comunidad_mias").then(r=>{if(!r.error)list=r.data});return id},
      newGroup:async(id,o)=>{const g=await rpc("comunidad_grupo_crear",{p_comunidad:id,p_nombre:o.nombre,p_emoji:o.emoji,p_descripcion:o.descripcion||""});await getG()?.load();return"g-"+g},
      joinGroup:async(id,key)=>{await rpc("comunidad_grupo_unirse",{p_grupo:String(key).slice(2)});await getG()?.load();return key},
      leave:async id=>{ok(await sb.from("social_comunidad_miembros").delete().eq("comunidad_id",id).eq("user_id",uid));list=list.filter(c=>c.id!==id);await getG()?.load()},
      link:async(id,nuevo)=>rpc("comunidad_enlace",{p_comunidad:id,p_nuevo:!!nuevo}),
      byLink:async c=>(await rpc("comunidad_por_enlace",{p_codigo:c}))[0]||null,
      join:async c=>{const id=await rpc("comunidad_unirse",{p_codigo:c});await getG()?.load();list=await rpc("comunidad_mias");return id}}}
  /* ---------- Piezas ---------- */
  const cava=(c,cls="")=>E("span",{class:"so-ava grp emo co-ava "+cls,"aria-hidden":"true"},E("i",{},c.emoji||"🏘️"));
  function emojiRow(val,onPick){const row=E("div",{class:"gr-emos",role:"radiogroup","aria-label":t("g.icon")});
    EMOS.forEach(x=>{const b=E("button",{type:"button",class:"gr-emo",role:"radio","aria-checked":String(x===val),"aria-label":x},x);
      b.onclick=()=>{row.querySelectorAll(".gr-emo").forEach(y=>y.setAttribute("aria-checked","false"));b.setAttribute("aria-checked","true");onPick(x)};row.append(b)});return row}
  /* Fila "Nueva comunidad" (en «Nuevo chat» y en la lista de comunidades) */
  function newRow(A,close){if(!A?.C)return null;const r=E("button",{type:"button",class:"m-row gr-newrow"});
    r.append(E("span",{class:"so-ava grp gr-plus","aria-hidden":"true"},E("i",{},"🏘️")),E("span",{class:"stack0"},E("b",{},t("c.new")),E("span",{class:"note"},t("c.newD"))));
    r.onclick=()=>{close?.();setTimeout(()=>create(A),close?250:0)};return r}
  /* Lista dentro de Mensajes (chip "Comunidades") */
  function list(box,A){box.innerHTML="";const C=A?.C;if(!C){box.append(E("p",{class:"so-empty muted"},t("so.err")));return}
    const nr=newRow(A);if(nr)box.append(nr);const xs=C.list();
    if(!xs.length){box.append(E("div",{class:"so-empty co-empty"},E("div",{class:"so-onbart","aria-hidden":"true"},"🏘️"),E("b",{},t("c.empty")),E("p",{class:"muted small"},t("c.emptyS"))));return}
    xs.forEach(c=>{const r=E("button",{type:"button",class:"m-row co-row",role:"listitem"});
      r.append(cava(c),E("span",{class:"m-mid"},E("span",{class:"m-top"},E("b",{class:"m-name"},c.nombre)),E("span",{class:"m-bot"},E("span",{class:"m-prev"},t("c.members",{n:fmtN(c.miembros)})+(c.descripcion?" · "+c.descripcion:"")))));
      r.onclick=()=>info(c,A);box.append(r)})}
  const fmtN=n=>Number(n||0).toLocaleString(loc());
  /* ---------- Info de la comunidad: descripción, grupos, enlace y salir ---------- */
  function info(c,A){const C=A.C;sheet(async(s,close)=>{s.classList.add("gr-sheet","co-sheet");
    s.append(E("div",{class:"gr-head"},cava(c,"big"),E("h2",{},c.nombre),E("p",{class:"note"},t("c.members",{n:fmtN(c.miembros)})+(c.admin?" · "+t("c.admin"):""))));
    if(c.descripcion)s.append(E("p",{class:"gr-descr co-descr"},c.descripcion));
    if(A.demo)s.append(E("p",{class:"note gr-demo"},t("c.demo")));
    s.append(E("h3",{class:"co-h"},t("c.groups")));const gl=E("div",{class:"m-pick co-groups",role:"list"},E("p",{class:"muted small"},t("so.loading")));s.append(gl);
    const draw=async()=>{let gs=[];try{gs=await C.groups(c.id)}catch(e){console.warn(e);gl.innerHTML="";gl.append(E("p",{class:"muted small"},t("so.err")));return}gl.innerHTML="";
      gs.forEach(g=>{const r=E("div",{class:"m-row co-grow",role:"listitem"}),b=E("button",{type:"button",class:"btn sm"+(g.estoy?"":" pri")},t(g.estoy?"c.openG":"c.joinG"));
        r.append(S().ava({grupo:true,nombre:g.nombre,emoji:g.emoji,usuario:g.key}),E("span",{class:"stack0"},E("b",{},g.nombre),E("span",{class:"note"},t("g.members",{n:fmtN(g.miembros)})+(g.descripcion?" · "+g.descripcion:""))),b);
        b.onclick=async()=>{if(g.estoy){close();setTimeout(()=>{location.hash="#chat?"+encodeURIComponent(g.usuario||g.key)},250);return}
          b.disabled=true;try{const k=await C.joinGroup(c.id,g.key);toast(t("c.joinedG",{n:g.nombre}));navigator.vibrate?.(10);close();setTimeout(()=>{location.hash="#chat?"+encodeURIComponent(g.usuario||k)},250)}catch(e){console.warn(e);b.disabled=false;toast(errMsg(e))}};
        gl.append(r)})};
    draw();
    const acts=E("div",{class:"gr-acts co-acts"});
    if(c.admin){const ng=E("button",{type:"button",class:"btn gr-act"},E("span",{"aria-hidden":"true"},"➕"),E("span",{},t("c.newGroup")));ng.onclick=()=>{close();setTimeout(()=>groupSheet(c,A),260)};acts.append(ng)}
    const lk=E("button",{type:"button",class:"btn gr-act"},E("span",{"aria-hidden":"true"},"🔗"),E("span",{},t("c.link")));lk.onclick=()=>{close();setTimeout(()=>linkSheet(c,A),260)};acts.append(lk);s.append(acts);
    const lv=E("button",{type:"button",class:"btn gr-leave"},t("c.leave"));
    lv.onclick=()=>{close();setTimeout(()=>confirm(t("c.leaveQ",{n:c.nombre}),t("c.leave"),async()=>{await C.leave(c.id);toast(t("c.left"));refresh()}),260)};
    s.append(lv,E("p",{class:"note"},t("c.rules")))})}
  function confirm(q,label,fn){sheet((s,close)=>{s.append(E("h2",{},q));const y=E("button",{type:"button",class:"btn pri big gr-danger"},label),n=E("button",{type:"button",class:"btn"},t("g.cancel"));
    y.onclick=async()=>{y.disabled=true;try{await fn();close()}catch(e){console.warn(e);y.disabled=false;toast(errMsg(e))}};n.onclick=close;s.append(E("div",{class:"gr-acts"},n,y))})}
  function refresh(){if(typeof VIEW!=="undefined"&&VIEW==="msgs")PyMsg.rList(true)}
  /* Formulario común: crear comunidad o grupo dentro de ella */
  function form(s,o){let emo=o.emo;const nm=E("input",{type:"text",class:"m-note gr-in",maxlength:String(o.max||40),placeholder:t(o.ph),"aria-label":t(o.name),autocomplete:"off"});
    const ds=E("textarea",{class:"m-note gr-in co-ta",rows:"2",maxlength:String(o.dmax||200),placeholder:t(o.dph),"aria-label":t(o.desc)});
    const go=E("button",{type:"button",class:"btn pri big gr-go",disabled:""},t(o.go));
    s.append(E("span",{class:"gr-lbl"},t(o.name)),nm,E("span",{class:"gr-lbl"},t("g.icon")),(o.row||emojiRow)(emo,x=>{emo=x}),E("span",{class:"gr-lbl"},t(o.desc)),ds,E("p",{class:"note"},t("c.rules")),go);
    nm.oninput=()=>{go.disabled=!nm.value.trim()};setTimeout(()=>nm.focus(),300);
    return{go,val:()=>({nombre:nm.value.trim(),emoji:emo,descripcion:ds.value.trim()}),nm}}
  function create(A){if(S().needMe())return;if(!A?.C)return;sheet((s,close)=>{s.classList.add("gr-sheet");s.append(E("h2",{},t("c.new")),E("p",{class:"muted small"},t("c.emptyS")));
    const f=form(s,{emo:"🏘️",name:"c.name",ph:"c.namePh",desc:"c.desc",dph:"c.descPh",go:"c.create",max:50,dmax:300});
    f.go.onclick=async()=>{const v=f.val();if(!v.nombre){toast(t("c.needName"));f.nm.focus();return}f.go.disabled=true;
      try{const id=await A.C.create(v);toast(t("c.created"));navigator.vibrate?.(10);close();refresh();const c=A.C.get(id);if(c)setTimeout(()=>info(c,A),300)}catch(e){console.warn(e);f.go.disabled=false;toast(errMsg(e))}}})}
  function groupSheet(c,A){sheet((s,close)=>{s.classList.add("gr-sheet");s.append(E("h2",{},t("c.newGroup")),E("p",{class:"note"},t("c.in",{n:c.nombre})));
    const f=form(s,{emo:"💬",name:"g.name",ph:"g.namePh",desc:"g.desc",dph:"g.descPh",go:"g.create"});
    f.go.onclick=async()=>{const v=f.val();if(!v.nombre){toast(t("g.needName"));return}f.go.disabled=true;
      try{const k=await A.C.newGroup(c.id,v);close();navigator.vibrate?.(10);setTimeout(()=>{location.hash="#chat?"+encodeURIComponent(A.groups.find(g=>g.id===k)?.usuario||k)},260)}catch(e){console.warn(e);f.go.disabled=false;toast(errMsg(e))}}})}
  function linkSheet(c,A){sheet(async(s,close)=>{s.append(E("h2",{},t("c.link")),E("p",{class:"note"},t("c.linkD")));const body=E("div",{class:"gr-link"});s.append(body);
    const draw=async nuevo=>{body.innerHTML="";let code=null;try{code=await A.C.link(c.id,nuevo)}catch(e){console.warn(e);body.append(E("p",{class:"muted"},t("so.err")));return}
      const u=linkUrl(code);body.append(E("code",{class:"gr-url"},u));
      const cp=E("button",{type:"button",class:"btn pri big"},t("g.copy"));cp.onclick=async()=>{try{await navigator.clipboard.writeText(u);toast(t("g.copied"))}catch(e){toast(u)}};
      const sh=navigator.share?E("button",{type:"button",class:"btn"},t("m.outside")):null;if(sh)sh.onclick=()=>navigator.share({title:c.nombre,url:u}).catch(()=>{});
      body.append(...[cp,sh].filter(Boolean));
      if(c.admin){const nw=E("button",{type:"button",class:"btn"},t("c.linkNew"));nw.onclick=()=>draw(true);body.append(nw)}};
    draw(false)})}
  /* ---------- Unirse con enlace: #chat?comunidad-<código> ---------- */
  async function joinView(v,code,A){const card=E("div",{class:"gr-join"});v.append(E("div",{class:"m-chathd"},E("a",{class:"m-bk",href:"#msgs","aria-label":t("m.back")},"‹"),E("b",{},t("c.joinT"))),card);
    if(!A?.C){card.append(E("p",{class:"muted"},t(A?.demo?"c.joinAcct":"c.joinBad")));return}
    card.append(E("p",{class:"muted small"},t("so.loading")));let c=null;try{c=await A.C.byLink(code)}catch(e){console.warn(e)}card.innerHTML="";
    if(!c){card.append(E("p",{class:"muted"},t("c.joinBad")),E("a",{class:"btn",href:"#msgs"},t("m.title")));return}
    card.append(cava(c,"big"),E("h2",{},c.nombre),E("p",{class:"note"},t("c.members",{n:fmtN(c.miembros)})+" · "+t("c.groupsN",{n:fmtN(c.grupos)})));if(c.descripcion)card.append(E("p",{class:"gr-descr"},c.descripcion));
    const go=E("button",{type:"button",class:"btn pri big"},t(c.ya_estoy?"c.open":"c.join"));
    go.onclick=async()=>{if(S().needMe())return;go.disabled=true;try{const id=c.ya_estoy?c.id:await A.C.join(code);navigator.vibrate?.(10);location.replace("#msgs");const cc=A.C.get(id);if(cc)setTimeout(()=>info(cc,A),400)}catch(e){console.warn(e);go.disabled=false;toast(errMsg(e))}};
    card.append(go,E("p",{class:"note"},t("c.rules")))}
  return{api,list,info,create,newRow,joinView,cava}})();
