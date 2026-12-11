"use strict";
/* Seed — Grupos de chat de verdad (supabase/grupos.sql). Lo usa app/mensajes.js:
   • PyGrupos.api(sb,uid): datos (grupos, mensajes, leídos, "escribiendo…" por Realtime broadcast en canales privados "grupo:<id>").
     Cada grupo se ve en Mensajes como un chat con clave "g-<uuid>" (los de ejemplo siguen siendo "g1", "g2").
   • PyGrupos.create / info / joinView / newRow: crear grupo, info del grupo (miembros, salir, agregar, admin, enlace) y unirse con enlace.
   Sin cuenta o sin las tablas: no aparece nada nuevo y el modo de ejemplo sigue igual. */
Object.assign(window.TXT,{
"g.new":["Nuevo grupo","New group","Novo grupo","Nouveau groupe","Neue Gruppe"],
"g.newD":["Habla con varios amigos a la vez","Chat with several friends at once","Converse com vários amigos","Discutez avec plusieurs amis","Mit mehreren Freunden chatten"],
"g.name":["Nombre del grupo","Group name","Nome do grupo","Nom du groupe","Gruppenname"],
"g.namePh":["Ej.: Ahorro en familia","E.g. Family savings","Ex.: Poupança em família","Ex. : Épargne en famille","z. B. Familie spart"],
"g.icon":["Ícono","Icon","Ícone","Icône","Symbol"],
"g.desc":["Descripción (opcional)","Description (optional)","Descrição (opcional)","Description (facultatif)","Beschreibung (optional)"],
"g.descPh":["¿De qué se trata el grupo?","What is the group about?","Do que se trata o grupo?","De quoi parle le groupe ?","Worum geht es in der Gruppe?"],
"g.pick":["Elige amigos","Choose friends","Escolha amigos","Choisissez des amis","Freunde auswählen"],
"g.picked":["{n} elegidos","{n} selected","{n} escolhidos","{n} choisis","{n} ausgewählt"],
"g.create":["Crear grupo","Create group","Criar grupo","Créer le groupe","Gruppe erstellen"],
"g.needName":["Ponle un nombre al grupo","Give the group a name","Dê um nome ao grupo","Donnez un nom au groupe","Gib der Gruppe einen Namen"],
"g.needOne":["Elige al menos un amigo","Choose at least one friend","Escolha pelo menos um amigo","Choisissez au moins un ami","Wähle mindestens einen Freund"],
"g.members":["{n} miembros","{n} members","{n} membros","{n} membres","{n} Mitglieder"],
"g.admin":["Admin","Admin","Admin","Admin","Admin"],
"g.add":["Agregar amigos","Add friends","Adicionar amigos","Ajouter des amis","Freunde hinzufügen"],
"g.added":["Listo, ya están en el grupo","Done, they're in the group","Pronto, já estão no grupo","C'est fait, ils sont dans le groupe","Fertig, sie sind in der Gruppe"],
"g.allIn":["Todos tus amigos ya están en el grupo","All your friends are already in the group","Todos os seus amigos já estão no grupo","Tous vos amis sont déjà dans le groupe","Alle deine Freunde sind schon in der Gruppe"],
"g.leave":["Salir del grupo","Leave group","Sair do grupo","Quitter le groupe","Gruppe verlassen"],
"g.leaveQ":["¿Salir de {n}? Ya no verás sus mensajes.","Leave {n}? You won't see its messages anymore.","Sair de {n}? Você não verá mais as mensagens.","Quitter {n} ? Vous ne verrez plus ses messages.","{n} verlassen? Du siehst die Nachrichten dann nicht mehr."],
"g.left":["Saliste del grupo","You left the group","Você saiu do grupo","Vous avez quitté le groupe","Du hast die Gruppe verlassen"],
"g.remove":["Quitar del grupo","Remove from group","Remover do grupo","Retirer du groupe","Aus der Gruppe entfernen"],
"g.removeQ":["¿Quitar a {n} del grupo?","Remove {n} from the group?","Remover {n} do grupo?","Retirer {n} du groupe ?","{n} aus der Gruppe entfernen?"],
"g.removed":["Listo, ya no está en el grupo","Done, they're no longer in the group","Pronto, não está mais no grupo","C'est fait","Erledigt"],
"g.makeAdmin":["Hacer admin","Make admin","Tornar admin","Nommer admin","Zum Admin machen"],
"g.unAdmin":["Quitar admin","Remove admin","Remover admin","Retirer admin","Admin entfernen"],
"g.profile":["Ver perfil","View profile","Ver perfil","Voir le profil","Profil ansehen"],
"g.edit":["Editar grupo","Edit group","Editar grupo","Modifier le groupe","Gruppe bearbeiten"],
"g.save":["Guardar","Save","Salvar","Enregistrer","Speichern"],
"g.saved":["Guardado","Saved","Salvo","Enregistré","Gespeichert"],
"g.link":["Enlace para unirse","Invite link","Link para entrar","Lien d'invitation","Einladungslink"],
"g.linkD":["Quien tenga el enlace y cuenta en Seed puede entrar solo. Puedes apagarlo cuando quieras.","Anyone with the link and a Seed account can join. You can turn it off anytime.","Quem tiver o link e conta no Seed pode entrar. Você pode desligar quando quiser.","Toute personne avec le lien et un compte Seed peut rejoindre. Vous pouvez le désactiver à tout moment.","Wer den Link und ein Seed-Konto hat, kann beitreten. Du kannst ihn jederzeit abschalten."],
"g.linkOff0":["El grupo es privado: solo entra quien agrega un admin.","The group is private: only people added by an admin can join.","O grupo é privado: só entra quem um admin adicionar.","Le groupe est privé : seuls les ajouts d'un admin peuvent entrer.","Die Gruppe ist privat: Nur wen ein Admin hinzufügt, kommt rein."],
"g.linkOn":["Activar enlace","Turn on link","Ativar link","Activer le lien","Link aktivieren"],
"g.linkOff":["Apagar enlace","Turn off link","Desligar link","Désactiver le lien","Link abschalten"],
"g.copy":["Copiar enlace","Copy link","Copiar link","Copier le lien","Link kopieren"],
"g.copied":["Enlace copiado","Link copied","Link copiado","Lien copié","Link kopiert"],
"g.join":["Unirme al grupo","Join group","Entrar no grupo","Rejoindre le groupe","Gruppe beitreten"],
"g.joinT":["Te invitaron a un grupo","You've been invited to a group","Você foi convidado para um grupo","Vous êtes invité dans un groupe","Du wurdest in eine Gruppe eingeladen"],
"g.joinBad":["Este enlace ya no funciona. Pídele uno nuevo a quien te lo mandó.","This link no longer works. Ask for a new one.","Este link não funciona mais. Peça um novo.","Ce lien ne fonctionne plus. Demandez-en un nouveau.","Dieser Link funktioniert nicht mehr. Bitte um einen neuen."],
"g.joinAcct":["Para entrar a grupos necesitas tu cuenta de Seed.","You need your Seed account to join groups.","Você precisa da sua conta Seed para entrar em grupos.","Il vous faut un compte Seed pour rejoindre des groupes.","Für Gruppen brauchst du ein Seed-Konto."],
"g.open":["Abrir el grupo","Open group","Abrir o grupo","Ouvrir le groupe","Gruppe öffnen"],
"g.full":["El grupo está lleno (máximo 100 personas)","The group is full (100 people max)","O grupo está cheio (máximo 100)","Le groupe est complet (100 max.)","Die Gruppe ist voll (max. 100)"],
"g.onlyFriends":["Solo puedes agregar a tus amigos","You can only add your friends","Você só pode adicionar seus amigos","Vous ne pouvez ajouter que vos amis","Du kannst nur Freunde hinzufügen"],
"g.needProfile":["Primero entra a Comunidad para crear tu perfil","First open Community to create your profile","Primeiro entre na Comunidade para criar seu perfil","Ouvrez d'abord Communauté pour créer votre profil","Öffne zuerst Community, um dein Profil zu erstellen"],
"g.tooMany":["Creaste muchos grupos hoy. Espera un rato.","You created many groups today. Please wait a bit.","Você criou muitos grupos hoje. Espere um pouco.","Vous avez créé beaucoup de groupes aujourd'hui. Patientez.","Du hast heute viele Gruppen erstellt. Warte etwas."],
"g.needAdmin":["Eso solo lo puede hacer un admin del grupo","Only a group admin can do that","Só um admin do grupo pode fazer isso","Seul un admin du groupe peut faire ça","Das kann nur ein Gruppen-Admin"],
"g.oneAdmin":["El grupo necesita al menos un admin","The group needs at least one admin","O grupo precisa de pelo menos um admin","Le groupe a besoin d'au moins un admin","Die Gruppe braucht mindestens einen Admin"],
"g.badText":["Ese texto no se puede usar (contactos externos, señales o referidos)","That text isn't allowed (outside contacts, signals or referrals)","Esse texto não é permitido (contatos externos, sinais ou indicações)","Ce texte n'est pas autorisé (contacts externes, signaux ou parrainage)","Dieser Text ist nicht erlaubt (externe Kontakte, Signale oder Empfehlungen)"],
"g.info":["Info del grupo","Group info","Info do grupo","Infos du groupe","Gruppeninfo"],
"g.demo":["Grupo de ejemplo: así se ven los grupos. Con tu cuenta puedes crear los tuyos con tus amigos.","Sample group: this is how groups look. With your account you can create your own with friends.","Grupo de exemplo: assim ficam os grupos. Com sua conta você cria os seus com amigos.","Groupe d'exemple : voici à quoi ressemblent les groupes. Avec votre compte, créez les vôtres avec vos amis.","Beispielgruppe: So sehen Gruppen aus. Mit deinem Konto erstellst du eigene mit Freunden."],
"g.rules":["Aquí nadie dice qué comprar ni promete ganancias.","No one here says what to buy or promises returns.","Aqui ninguém diz o que comprar nem promete ganhos.","Ici, personne ne dit quoi acheter ni ne promet de gains.","Hier sagt niemand, was man kaufen soll, und niemand verspricht Gewinne."],
"g.confirm":["Sí, seguir","Yes, continue","Sim, continuar","Oui, continuer","Ja, weiter"],
"g.cancel":["Cancelar","Cancel","Cancelar","Annuler","Abbrechen"],
});
window.PyGrupos=(()=>{
  const E=(tag,attrs,...kids)=>{const x=el(tag,attrs||{});kids.forEach(k=>{if(k!=null&&k!=="")x.append(k)});return x};
  const S=()=>PySocial,BUCKET="chat-imagenes",EMOJIS=["💬","🌱","📚","💰","🏠","✈️","🎓","👨‍👩‍👧","💪","🧘","☕","🎯","📈","🐷","⭐","❤️"];
  const key=gid=>"g-"+gid,gidOf=k=>String(k).slice(2),isReal=k=>/^g-[0-9a-f-]{36}$/.test(String(k||""));
  /* ---------- Datos ---------- */
  function api(sb,uid){const GT=()=>sb.from("social_grupos"),MT=()=>sb.from("social_grupo_miembros"),XT=()=>sb.from("social_grupo_mensajes"),
      ok=r=>{if(r.error)throw r.error;return r.data};
    let groups=[],by={},tcb=null,chans={},sentAt={},offT={},loading=null;
    const toMsg=m=>{const g=by[m.grupo_id];let leido=null;
      if(g){if(m.de===uid){const o=g.miembros.filter(x=>x!==uid);if(o.length&&o.every(x=>(g.leidos[x]||"")>=m.creado))leido=m.creado}
        else if((g.leidos[uid]||"")>=m.creado)leido=g.leidos[uid]}
      return{id:"gm:"+m.id,de:m.de,a:key(m.grupo_id),texto:m.texto,adjunto:m.adjunto,creado:m.creado,leido,reply_to:m.reply_to!=null?"gm:"+m.reply_to:null}};
    async function load(){if(loading)return loading;loading=(async()=>{try{
      const[g,m]=await Promise.all([GT().select("id,nombre,emoji,descripcion,creador,con_enlace,codigo,creado"),MT().select("grupo_id,user_id,rol,leido_hasta,creado")]);
      const gs=ok(g),ms=ok(m);by={};
      groups=gs.map(x=>{const mm=ms.filter(y=>y.grupo_id===x.id).sort((a,b)=>a.creado.localeCompare(b.creado));
        const o={id:key(x.id),user_id:key(x.id),usuario:key(x.id),gid:x.id,nombre:x.nombre,emoji:x.emoji,descripcion:x.descripcion||"",creador:x.creador,
          con_enlace:x.con_enlace,codigo:x.codigo,grupo:true,real:true,mostrar:{},miembros:mm.map(y=>y.user_id),
          roles:Object.fromEntries(mm.map(y=>[y.user_id,y.rol])),leidos:Object.fromEntries(mm.map(y=>[y.user_id,y.leido_hasta]))};
        o.admin=o.roles[uid]==="admin";by[x.id]=o;return o});
      joinTyping();return groups}finally{loading=null}})();return loading}
    /* "Escribiendo…": un canal privado por grupo (Realtime Authorization, ver grupos.sql sección 7b) */
    function joinTyping(){if(!tcb)return;
      Object.keys(chans).forEach(g=>{if(!by[g]){try{sb.removeChannel(chans[g])}catch(e){}delete chans[g]}});
      groups.slice(0,30).forEach(o=>{if(chans[o.gid])return;try{
        chans[o.gid]=sb.channel("grupo:"+o.gid,{config:{private:true,broadcast:{self:false}}}).on("broadcast",{event:"typing"},({payload:p})=>{
          if(!p||p.u===uid||!by[o.gid]?.miembros.includes(p.u))return;const k=o.id,tk=k+p.u;clearTimeout(offT[tk]);tcb?.(k,!!p.on,p.u);
          if(p.on)offT[tk]=setTimeout(()=>tcb?.(k,false,p.u),6000)}).subscribe()}catch(e){console.warn("grupos: escribiendo",e)}})}
    function typing(k,on){if(!isReal(k))return;const g=gidOf(k),ch=chans[g];if(!ch)return;const now=Date.now();
      if(on&&now-(sentAt[g]||0)<2500)return;if(!on&&!sentAt[g])return;sentAt[g]=on?now:0;
      try{ch.send({type:"broadcast",event:"typing",payload:{u:uid,on:!!on}})}catch(e){}}
    const thirty=()=>new Date(Date.now()-30*864e5).toISOString();
    return{
      load,list:()=>groups,get:k=>by[gidOf(k)]||null,
      msgs:async()=>{if(!groups.length)return[];return ok(await XT().select("*").gte("creado",thirty()).order("creado",{ascending:false}).limit(500)).map(toMsg)},
      thread:async k=>ok(await XT().select("*").eq("grupo_id",gidOf(k)).order("creado",{ascending:false}).limit(300)).reverse().map(toMsg),
      send:async(k,texto,adjunto,reply)=>{typing(k,false);return toMsg(ok(await XT().insert({grupo_id:gidOf(k),de:uid,texto:texto||"",adjunto:adjunto||null,...(reply?{reply_to:reply}:{})}).select().single()))},
      /* Imagen: chat-imagenes/grupos/<grupo>/<mi id>/<hora>.webp (solo la ven los miembros). Instantánea: snapg/<grupo>/<mi id>/<hora>.webp */
      sendImg:async(k,img,texto,reply,once)=>{const g=gidOf(k),ext=img.blob.type==="image/webp"?"webp":"jpg",path=`${once?"snapg":"grupos"}/${g}/${uid}/${Date.now()}.${ext}`;
        const up=await sb.storage.from(BUCKET).upload(path,img.blob,{contentType:img.blob.type,upsert:false});if(up.error){const e=new Error("storage");e.storage=true;e.cause=up.error;throw e}
        return toMsg(ok(await XT().insert({grupo_id:g,de:uid,texto:once?"":texto||"",adjunto:{t:once?"snap":"img",path,w:img.w,h:img.h},...(reply?{reply_to:reply}:{})}).select().single()))},
      read:async k=>{const g=by[gidOf(k)],now=new Date().toISOString();if(g)g.leidos[uid]=now;await MT().update({leido_hasta:now}).eq("grupo_id",gidOf(k)).eq("user_id",uid)},
      unread:async()=>{if(!groups.length)return 0;const r=await sb.rpc("grupo_no_leidos");if(r.error)throw r.error;return(r.data||[]).reduce((s,x)=>s+(x.no_leidos||0),0)},
      del:async id=>{ok(await XT().delete().eq("id",Number(String(id).slice(3))).eq("de",uid))},
      listen:cb=>{try{sb.channel("py-gm-"+uid).on("postgres_changes",{event:"INSERT",schema:"public",table:"social_grupo_mensajes"},async x=>{const m=x.new;if(!m||m.de===uid)return;
        if(!by[m.grupo_id])await load().catch(()=>{});if(!by[m.grupo_id])return;cb(toMsg(m))}).subscribe()}catch(e){console.warn(e)}},
      onTyping:f=>{tcb=f;joinTyping()},typing,
      /* Acciones (las reglas de verdad están en la base: grupos.sql) */
      create:async(o)=>{const r=await sb.rpc("grupo_crear",{p_nombre:o.nombre,p_emoji:o.emoji,p_descripcion:o.descripcion||"",p_miembros:o.miembros});if(r.error)throw r.error;await load();return key(r.data)},
      add:async(k,ids)=>{const r=await sb.rpc("grupo_agregar",{p_grupo:gidOf(k),p_miembros:ids});if(r.error)throw r.error;await load();return r.data},
      leave:async k=>{ok(await MT().delete().eq("grupo_id",gidOf(k)).eq("user_id",uid));await load()},
      remove:async(k,u)=>{ok(await MT().delete().eq("grupo_id",gidOf(k)).eq("user_id",u));await load()},
      setAdmin:async(k,u,on)=>{const r=await sb.rpc("grupo_admin",{p_grupo:gidOf(k),p_user:u,p_admin:!!on});if(r.error)throw r.error;await load()},
      edit:async(k,o)=>{ok(await GT().update({nombre:o.nombre,emoji:o.emoji,descripcion:o.descripcion||""}).eq("id",gidOf(k)));await load()},
      link:async(k,on)=>{const r=await sb.rpc("grupo_enlace",{p_grupo:gidOf(k),p_activar:!!on});if(r.error)throw r.error;await load();return r.data},
      byLink:async c=>{const r=await sb.rpc("grupo_por_enlace",{p_codigo:c});if(r.error)throw r.error;return(r.data||[])[0]||null},
      join:async c=>{const r=await sb.rpc("grupo_unirse",{p_codigo:c});if(r.error)throw r.error;await load();return key(r.data)}}}
  /* ---------- Piezas de interfaz ---------- */
  const errMsg=e=>{const m=String(e?.message||"");return t(/lleno/.test(m)?"g.full":/amigos/.test(m)?"g.onlyFriends":/perfil/.test(m)?"g.needProfile":/espera un rato/.test(m)?"g.tooMany":
    /minuto/.test(m)?"m.slow":/no permitido/.test(m)?"g.badText":/al menos un admin/.test(m)?"g.oneAdmin":/admin/.test(m)?"g.needAdmin":"so.err")};
  const nameOf=p=>p?.nombre||"@"+(p?.usuario||"?");
  const linkUrl=c=>location.origin+location.pathname+"#chat?unirse-"+c;
  async function friends(){await S().start();return(await S()._api().profiles(S().friendIds()).catch(()=>[])).sort((a,b)=>nameOf(a).localeCompare(nameOf(b)))}
  function emojiRow(val,onPick){const row=E("div",{class:"gr-emos",role:"radiogroup","aria-label":t("g.icon")});
    EMOJIS.forEach(x=>{const b=E("button",{type:"button",class:"gr-emo",role:"radio","aria-checked":String(x===val),"aria-label":x},x);
      b.onclick=()=>{row.querySelectorAll(".gr-emo").forEach(y=>y.setAttribute("aria-checked","false"));b.setAttribute("aria-checked","true");onPick(x)};row.append(b)});return row}
  /* Lista de amigos con casillas (para crear y para agregar) */
  function friendPicker(list,skip,onChange){const chosen=new Set(),box=E("div",{class:"gr-friends",role:"group","aria-label":t("g.pick")});
    const q=E("input",{type:"search",class:"m-q",placeholder:t("m.search"),"aria-label":t("m.search"),autocomplete:"off"}),cnt=E("p",{class:"note gr-cnt","aria-live":"polite"});
    const draw=()=>{box.innerHTML="";const k=q.value.trim().toLowerCase();const xs=list.filter(p=>!skip.includes(p.user_id)&&(!k||((p.nombre||"")+" "+p.usuario).toLowerCase().includes(k)));
      if(!xs.length)box.append(E("p",{class:"muted small"},t(list.length?"m.noMatch":"m.noFriends")));
      xs.forEach(p=>{const id="gf-"+p.user_id,cb=E("input",{type:"checkbox",id,class:"gr-cb"});cb.checked=chosen.has(p.user_id);
        cb.onchange=()=>{cb.checked?chosen.add(p.user_id):chosen.delete(p.user_id);cnt.textContent=chosen.size?t("g.picked",{n:chosen.size}):"";onChange?.(chosen)};
        box.append(E("label",{class:"m-row gr-frow",for:id},S().ava(p),E("span",{class:"stack0"},E("b",{},nameOf(p)),E("span",{class:"note"},"@"+p.usuario)),cb))})};
    q.oninput=draw;draw();return{el:[q,cnt,box],chosen}}
  /* Fila "Nuevo grupo" arriba de la lista de amigos (solo con cuenta y con las tablas de grupos) */
  function newRow(A,close){if(!A?.G)return null;const r=E("button",{type:"button",class:"m-row gr-newrow"});
    r.append(E("span",{class:"so-ava grp gr-plus","aria-hidden":"true"},E("i",{},"👥")),E("span",{class:"stack0"},E("b",{},t("g.new")),E("span",{class:"note"},t("g.newD"))));
    r.onclick=()=>{close?.();setTimeout(()=>create(A),250)};return r}
  /* ---------- Crear grupo ---------- */
  function create(A){if(S().needMe())return;sheet(async(s,close)=>{s.classList.add("gr-sheet");s.append(E("h2",{},t("g.new")));
    let emo="💬";const nm=E("input",{type:"text",class:"m-note gr-in",maxlength:"40",placeholder:t("g.namePh"),"aria-label":t("g.name"),autocomplete:"off"});
    const ds=E("input",{type:"text",class:"m-note gr-in",maxlength:"200",placeholder:t("g.descPh"),"aria-label":t("g.desc"),autocomplete:"off"});
    const go=E("button",{type:"button",class:"btn pri big gr-go",disabled:""},t("g.create"));
    s.append(E("span",{class:"gr-lbl"},t("g.name")),nm,E("span",{class:"gr-lbl"},t("g.icon")),emojiRow(emo,x=>{emo=x}),E("span",{class:"gr-lbl"},t("g.desc")),ds,E("span",{class:"gr-lbl"},t("g.pick")));
    const wait=E("p",{class:"muted small"},t("so.loading"));s.append(wait);
    const fs=await friends();wait.remove();let pk=null;const upd=()=>{go.disabled=!nm.value.trim()||!pk?.chosen.size};
    pk=friendPicker(fs,[],upd);s.append(...pk.el);
    if(!fs.length)s.append(E("a",{class:"btn",href:"#friends"},t("so.nav.search")));
    s.append(E("p",{class:"note"},t("g.rules")),go);nm.oninput=upd;
    go.onclick=async()=>{const n=nm.value.trim();if(!n){toast(t("g.needName"));nm.focus();return}if(!pk.chosen.size){toast(t("g.needOne"));return}
      go.disabled=true;try{const k=await A.G.create({nombre:n,emoji:emo,descripcion:ds.value.trim(),miembros:[...pk.chosen]});close();navigator.vibrate?.(10);
        setTimeout(()=>{location.hash="#chat?"+encodeURIComponent(k)},260)}catch(e){console.warn(e);go.disabled=false;toast(errMsg(e))}};
    setTimeout(()=>nm.focus(),300)})}
  /* ---------- Info del grupo ---------- */
  async function info(p,A,profs){const real=!!p.real&&!!A?.G,uid=A?.uid;
    sheet(async(s,close)=>{s.classList.add("gr-sheet");const g=real?(A.G.get(p.id)||p):p,admin=real&&g.roles?.[uid]==="admin";
      const hd=E("div",{class:"gr-head"},S().ava(g,"big"),E("h2",{},g.nombre),E("p",{class:"note"},t("g.members",{n:g.miembros.length})));if(g.descripcion)hd.append(E("p",{class:"gr-descr"},g.descripcion));s.append(hd);
      if(!real)s.append(E("p",{class:"note gr-demo"},t("g.demo")));
      if(admin){const acts=E("div",{class:"gr-acts"});
        const b=(ic,k,fn)=>{const x=E("button",{type:"button",class:"btn gr-act"},E("span",{"aria-hidden":"true"},ic),E("span",{},t(k)));x.onclick=()=>{close();setTimeout(()=>fn(g),260)};acts.append(x)};
        b("➕","g.add",x=>addSheet(x,A));b("✏️","g.edit",x=>editSheet(x,A));if(!A.demo)b("🔗","g.link",x=>linkSheet(x,A));s.append(acts)}
      const list=E("div",{class:"m-pick gr-members",role:"list"});s.append(list);
      const ids=g.miembros,have=profs||{},miss=ids.filter(x=>!have[x]);
      const more=miss.length?Object.fromEntries((await S()._api().profiles(miss).catch(()=>[])).map(x=>[x.user_id,x])):{},all={...have,...more};
      [...ids].sort((a,b)=>(a===uid?-1:b===uid?1:0)||((g.roles?.[b]==="admin")-(g.roles?.[a]==="admin"))||nameOf(all[a]).localeCompare(nameOf(all[b]))).forEach(u=>{
        const pp=u===uid?(all[u]||S().getMe?.()||{nombre:t("m.you"),usuario:""}):all[u];if(!pp&&u!==uid)return;
        const r=E("button",{type:"button",class:"m-row gr-mrow",role:"listitem"});
        r.append(S().ava({...pp,user_id:null}),E("span",{class:"stack0"},E("b",{},u===uid?t("m.you"):nameOf(pp)),E("span",{class:"note"},pp?.usuario?"@"+pp.usuario:"")),g.roles?.[u]==="admin"?E("span",{class:"gr-tag"},t("g.admin")):"");
        r.onclick=()=>{if(u===uid){close();location.hash="#me";return}if(!admin){close();location.hash="#u?"+encodeURIComponent(pp.usuario);return}close();setTimeout(()=>memberSheet(g,u,pp,A),260)};list.append(r)});
      if(real){const lv=E("button",{type:"button",class:"btn gr-leave"},"🚪 "+t("g.leave"));
        lv.onclick=()=>{close();setTimeout(()=>confirmSheet(t("g.leaveQ",{n:g.nombre}),t("g.leave"),async()=>{await A.G.leave(g.id);toast(t("g.left"));location.hash="#msgs"}),260)};s.append(lv)}
      s.append(E("p",{class:"note"},t("g.rules")))})}
  function confirmSheet(q,label,fn){sheet((s,close)=>{s.append(E("h2",{},q));const y=E("button",{type:"button",class:"btn pri big gr-danger"},label),n=E("button",{type:"button",class:"btn"},t("g.cancel"));
    y.onclick=async()=>{y.disabled=true;try{await fn();close()}catch(e){console.warn(e);y.disabled=false;toast(errMsg(e))}};n.onclick=close;s.append(E("div",{class:"gr-acts"},n,y))})}
  function memberSheet(g,u,pp,A){sheet((s,close)=>{s.append(E("div",{class:"gr-head"},S().ava(pp,"mid"),E("h2",{},nameOf(pp))));const box=E("div",{class:"cr-opts"});
    const o=(ic,k,fn)=>{const b=E("button",{type:"button",class:"cr-opt"},E("span",{class:"cr-ic","aria-hidden":"true"},ic),E("b",{},t(k)));b.onclick=fn;box.append(b)};
    o("👤","g.profile",()=>{close();location.hash="#u?"+encodeURIComponent(pp.usuario)});
    const isA=g.roles?.[u]==="admin";
    o(isA?"⬇️":"⭐",isA?"g.unAdmin":"g.makeAdmin",async()=>{try{await A.G.setAdmin(g.id,u,!isA);toast(t("g.saved"));close();refreshChat()}catch(e){console.warn(e);toast(errMsg(e))}});
    o("🚫","g.remove",()=>{close();setTimeout(()=>confirmSheet(t("g.removeQ",{n:nameOf(pp)}),t("g.remove"),async()=>{await A.G.remove(g.id,u);toast(t("g.removed"));refreshChat()}),260)});
    s.append(box)})}
  function addSheet(g,A){sheet(async(s,close)=>{s.classList.add("gr-sheet");s.append(E("h2",{},t("g.add")));const wait=E("p",{class:"muted small"},t("so.loading"));s.append(wait);
    const fs=await friends();wait.remove();const left=fs.filter(p=>!g.miembros.includes(p.user_id));
    if(fs.length&&!left.length){s.append(E("p",{class:"muted"},t("g.allIn")));return}
    const go=E("button",{type:"button",class:"btn pri big gr-go",disabled:""},t("g.add"));const pk=friendPicker(fs,g.miembros,c=>{go.disabled=!c.size});s.append(...pk.el,go);
    go.onclick=async()=>{go.disabled=true;try{await A.G.add(g.id,[...pk.chosen]);toast(t("g.added"));close();refreshChat()}catch(e){console.warn(e);go.disabled=false;toast(errMsg(e))}}})}
  function editSheet(g,A){sheet((s,close)=>{s.classList.add("gr-sheet");s.append(E("h2",{},t("g.edit")));let emo=g.emoji||"💬";
    const nm=E("input",{type:"text",class:"m-note gr-in",maxlength:"40",value:g.nombre,"aria-label":t("g.name")}),ds=E("input",{type:"text",class:"m-note gr-in",maxlength:"200",value:g.descripcion||"",placeholder:t("g.descPh"),"aria-label":t("g.desc")});
    const go=E("button",{type:"button",class:"btn pri big gr-go"},t("g.save"));
    s.append(E("span",{class:"gr-lbl"},t("g.name")),nm,E("span",{class:"gr-lbl"},t("g.icon")),emojiRow(EMOJIS.includes(emo)?emo:"",x=>{emo=x}),E("span",{class:"gr-lbl"},t("g.desc")),ds,go);
    go.onclick=async()=>{const n=nm.value.trim();if(!n){toast(t("g.needName"));return}go.disabled=true;
      try{await A.G.edit(g.id,{nombre:n,emoji:emo,descripcion:ds.value.trim()});toast(t("g.saved"));close();refreshChat()}catch(e){console.warn(e);go.disabled=false;toast(errMsg(e))}}})}
  function linkSheet(g,A){sheet((s,close)=>{s.append(E("h2",{},t("g.link")));const body=E("div",{class:"gr-link"});s.append(body);
    const draw=gg=>{body.innerHTML="";if(gg.con_enlace&&gg.codigo){const u=linkUrl(gg.codigo);body.append(E("p",{class:"note"},t("g.linkD")),E("code",{class:"gr-url"},u));
        const cp=E("button",{type:"button",class:"btn pri big"},"📋 "+t("g.copy"));cp.onclick=async()=>{try{await navigator.clipboard.writeText(u);toast(t("g.copied"))}catch(e){toast(u)}};
        const sh=navigator.share?E("button",{type:"button",class:"btn"},"↗ "+t("m.outside")):null;if(sh)sh.onclick=()=>navigator.share({title:gg.nombre,url:u}).catch(()=>{});
        const off=E("button",{type:"button",class:"btn"},t("g.linkOff"));off.onclick=async()=>{off.disabled=true;try{await A.G.link(gg.id,false);draw(A.G.get(gg.id)||{...gg,con_enlace:false,codigo:null})}catch(e){off.disabled=false;toast(errMsg(e))}};
        body.append(...[cp,sh,off].filter(Boolean))}
      else{const on=E("button",{type:"button",class:"btn pri big"},"🔗 "+t("g.linkOn"));on.onclick=async()=>{on.disabled=true;try{const c=await A.G.link(gg.id,true);draw(A.G.get(gg.id)||{...gg,con_enlace:true,codigo:c})}catch(e){on.disabled=false;toast(errMsg(e))}};
        body.append(E("p",{class:"note"},t("g.linkOff0")),on)}};draw(g)})}
  /* Después de un cambio: vuelve a pintar el chat abierto con los datos nuevos */
  function refreshChat(){if(typeof VIEW!=="undefined"&&VIEW==="chat")PyMsg.rChat();else if(typeof VIEW!=="undefined"&&VIEW==="msgs")PyMsg.rList(true)}
  /* ---------- Unirse con enlace: #chat?unirse-<código> ---------- */
  async function joinView(v,code,A){const card=E("div",{class:"gr-join"});v.append(E("div",{class:"m-chathd"},E("a",{class:"m-bk",href:"#msgs","aria-label":t("m.back")},"‹"),E("b",{},t("g.joinT"))),card);
    if(!A?.G){card.append(E("p",{class:"muted"},t(A?.demo?"g.joinAcct":"g.joinBad")));return}
    if(A.demo){card.append(E("p",{class:"muted"},t("g.joinAcct")));return}
    card.append(E("p",{class:"muted small"},t("so.loading")));let g=null;try{g=await A.G.byLink(code)}catch(e){console.warn(e)}card.innerHTML="";
    if(!g){card.append(E("p",{class:"muted"},t("g.joinBad")),E("a",{class:"btn",href:"#msgs"},t("m.title")));return}
    card.append(S().ava({grupo:true,nombre:g.nombre,emoji:g.emoji,usuario:g.nombre},"big"),E("h2",{},g.nombre),E("p",{class:"note"},t("g.members",{n:g.miembros})));if(g.descripcion)card.append(E("p",{class:"gr-descr"},g.descripcion));
    const go=E("button",{type:"button",class:"btn pri big"},t(g.ya_estoy?"g.open":"g.join"));
    go.onclick=async()=>{if(g.ya_estoy){location.replace("#chat?"+encodeURIComponent(key(g.id)));return}go.disabled=true;
      try{const k=await A.G.join(code);navigator.vibrate?.(10);location.replace("#chat?"+encodeURIComponent(k))}catch(e){console.warn(e);go.disabled=false;toast(errMsg(e))}};
    card.append(go,E("p",{class:"note"},t("g.rules")))}
  return{api,create,info,joinView,newRow,isReal,emojiRow}})();
