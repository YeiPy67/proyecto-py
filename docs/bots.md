# Comunidad de prueba: 30 bots que se mueven solos

Sirve para ver cómo se vería Comunidad con gente de verdad mientras la pruebas.
Son las mismas 30 personas del modo de ejemplo (`app/gente.js`), pero ahora existen en Supabase:
tienen cuenta, perfil, foto dibujada, cartera en %, publicaciones, comentarios, reacciones, historias y amigos entre ellos.

Cada 10 minutos hacen de 1 a 3 cosas al azar: publicar, comentar, reaccionar, ver historias o subir una historia.
Además:

- Si les mandas solicitud de amistad, **la aceptan en la siguiente vuelta** (máximo 10 minutos).
- Si les escribes por chat (tienen que ser tus amigos), **te responden en la siguiente vuelta** con una frase según lo que escribiste
  (saludo, gracias, miedo, cripto, "¿qué compro?", etc.). Nunca dicen qué comprar ni prometen ganancias.
- Si comentas en una publicación de un bot, el bot te contesta con tu @usuario.
- A cada persona real nueva (que ya entró a Comunidad), **5 bots le mandan solicitud de amistad** una sola vez.
- Cuando se hacen amigos, el bot te saluda por chat.

En sus perfiles aparece una etiqueta discreta **🤖 Perfil de prueba**; si la tocas, explica qué es.

> ⚠️ Es solo para probar. **Antes de lanzar la app hay que borrarlos** con `supabase/bots-borrar.sql` (más abajo).

---

## Qué pegar y en qué orden

Ya pegaste `social.sql`, `mensajes.sql` e `imagenes.sql`. Falta solo esto:

1. Abre Supabase → tu proyecto → **SQL Editor** → **New query**.
2. Abre el archivo `supabase/bots.sql`, copia **todo** y pégalo.
3. Pulsa **Run**. Si Supabase avisa de que hay operaciones "destructivas", acepta (es por los `delete` y `drop` que hace para poder correrlo varias veces sin duplicar).
4. Abajo sale una tabla. Debería decir más o menos:

   | que | cuantos |
   |---|---|
   | Cuentas de prueba (auth.users) | 30 |
   | Perfiles de prueba | 30 |
   | Perfiles públicos de prueba | 28 |
   | Carteras en % de bots | 30 |
   | Publicaciones de bots | 68 o más |
   | Historias de bots (últimas 24 h) | 15 o más |
   | Comentarios de bots | 120 o más |
   | Reacciones de bots | 500 o más |
   | Amistades entre bots (filas) | unas 226 |
   | Solicitudes de bots a personas reales | 5 por cada persona real con perfil |
   | Tarea pg_cron "seed-bots" | 1 |

Si sale un **error**, no se guardó nada (todo va en una sola transacción). Copia el mensaje de error y pásaselo a Claude.

Se puede correr otra vez cuando quieras: no duplica nada y vuelve a subir historias nuevas si las de antes ya vencieron.

## Cómo verlo en la app

1. Abre la app con tu sesión de Google y entra a **Comunidad**.
2. Arriba verás las **historias** de los bots. En la pestaña **Descubrir** salen sus publicaciones y perfiles.
3. Toca **Buscar** (la lupa de abajo). Ahí están:
   - las **solicitudes de amistad** de 5 bots (botón **Aceptar**);
   - el buscador: escribe por ejemplo `valen`, `pablo` o `cripto`;
   - "Perfiles públicos": tarjetas con botón **Agregar**.
4. Si tienes menos de 3 amigos, en el inicio de Comunidad aparece un recuadro **🔍 Buscar personas y agregar amigos** que lleva ahí mismo.
5. Cuando seas amigo de un bot, entra a su perfil y toca **💬 Mensaje**. Escríbele "hola" y espera hasta 10 minutos.

¿No te llegaron las 5 solicitudes? Tu perfil de Comunidad se crea la primera vez que entras a Comunidad con sesión.
Si entraste después de correr `bots.sql`, llegan en la siguiente vuelta (máximo 10 minutos).

## Cómo comprobar que funciona (consultas cortas)

Pégalas en el SQL Editor y pulsa Run (una a la vez).

¿Están los 30?

```sql
select n, usuario, estilo from private.bots order by n;
```

¿Está programado el cron?

```sql
select jobname, schedule, active from cron.job where jobname = 'seed-bots';
```

¿Se está moviendo? (las últimas vueltas; `succeeded` = bien)

```sql
select status, start_time, return_message
from cron.job_run_details
where jobid = (select jobid from cron.job where jobname = 'seed-bots')
order by start_time desc limit 5;
```

Hacer una vuelta ahora mismo y ver qué hicieron:

```sql
select private.bots_tick();
```

Lo último que publicaron:

```sql
select p.creado, pf.usuario, p.tipo, left(p.texto, 60) as texto
from public.social_posts p join public.social_perfiles pf using (user_id)
where pf.mostrar->>'bot' = 'true'
order by p.creado desc limit 10;
```

Solicitudes y mensajes de bots hacia personas reales:

```sql
select pf.usuario as bot, s.creado from public.social_solicitudes s
join public.social_perfiles pf on pf.user_id = s.de where pf.mostrar->>'bot' = 'true';

select pf.usuario as bot, m.texto, m.creado from public.social_mensajes m
join public.social_perfiles pf on pf.user_id = m.de where pf.mostrar->>'bot' = 'true'
order by m.creado desc limit 10;
```

## Pausar sin borrar

Parar:

```sql
select cron.unschedule('seed-bots');
```

Volver a encender: corre otra vez `supabase/bots.sql` completo.

## Cómo borrarlo (obligatorio antes de lanzar)

1. SQL Editor → New query → pega **todo** `supabase/bots-borrar.sql` → **Run** (acepta el aviso de operación destructiva).
2. Abajo sale una tabla: todo tiene que estar en **0**.

Qué borra: la tarea del cron, las 30 cuentas `bot01…bot30@bots.seed.invalid` y, en cascada, todo lo suyo
(perfiles, carteras, publicaciones, historias, comentarios, reacciones, vistas, amistades, solicitudes y mensajes;
también lo que personas reales les escribieron o comentaron a ellos). Después quita sus funciones y tablas.
**No toca ninguna cuenta real** ni lo que las personas reales hicieron entre ellas.
Deja instalada la extensión pg_cron (no molesta).

## Cosas a tener en cuenta

- **auth.users es de Supabase.** El script crea las cuentas con solo las columnas básicas. No pueden iniciar sesión
  (sin contraseña, sin identidad de Google, correo `.invalid` que no existe, y bloqueadas). Aparecen en
  Authentication → Users; es normal. Si una versión futura de Supabase cambia esa tabla, el script falla sin dejar nada a medias.
- **Fechas pasadas:** para que el contenido parezca de los últimos 10 días, el script apaga por un momento (solo durante la carga)
  los triggers que ponen la fecha del servidor y el límite por minuto, y los vuelve a encender al final. Si algo falla, también se deshace eso.
  El filtro de textos (contactos, señales, referidos) sigue encendido y todo pasa por él.
- **Privacidad:** los bots respetan las mismas reglas que la app: solo comentan, reaccionan o ven historias de personas cuyo perfil es
  público o que son sus amigas, y nunca si hay bloqueo. Si bloqueas a un bot, no vuelve a tocarte.
- **Imágenes:** si le mandas una foto por chat a un bot, la imagen queda guardada en el bucket `chat-imagenes` aunque borres los bots.
  Se puede borrar a mano en Storage.
- **Costo:** nada. pg_cron viene en el plan gratis y cada vuelta tarda milisegundos.
- **Mientras existan, cualquier persona que entre a Comunidad los ve** y recibe las 5 solicitudes. Por eso hay que borrarlos antes de anunciar la app.

## Grupos de chat con bots

Para que los bots también hablen en grupos (y te agreguen a "Constantes 🌱"), pega `supabase/grupos.sql` y luego `supabase/grupos-bots.sql`. Todo está explicado en `docs/grupos.md`. `bots-borrar.sql` también borra lo de `grupos-bots.sql`.
