# Grupos de chat

En **Mensajes** ahora se pueden crear grupos de verdad con tus amigos:

- **Crear grupo**: en Mensajes toca el lápiz ✏️ (arriba a la derecha) → **👥 Nuevo grupo**. Le pones nombre, un ícono y eliges amigos.
- Dentro del grupo se ve **quién escribe** (nombre y foto), **"Ana está escribiendo…"** en vivo y los ✓✓ cuando todos leyeron.
- Se pueden mandar **fotos y adjuntos** (publicaciones, noticias, empresas) igual que en los chats 1 a 1.
- Tocando el **nombre del grupo** (arriba) se abre la info: miembros, **Salir del grupo** y, si eres admin,
  **Agregar amigos**, **Editar grupo**, **Hacer/Quitar admin**, **Quitar del grupo** y **Enlace para unirse**.

Reglas (las pone la base de datos, no solo la app):

- Solo los miembros ven el grupo y sus mensajes (y solo desde que entraron).
- Solo se puede agregar a **amigos**, máximo **100 personas** por grupo.
- Máximo 20 mensajes por minuto por persona y 10 grupos nuevos por día.
- Se bloquean contactos externos, "señales" y referidos (mismo filtro de Comunidad).
- Si bloqueaste a alguien, no ves sus mensajes en los grupos.
- Si sale el último admin, el miembro más antiguo pasa a ser admin. Si sale el último, el grupo se borra.

Sin cuenta (modo de ejemplo) todo sigue igual que antes: los grupos "Constantes 🌱" y "Aprendiendo juntos 📚" de ejemplo.

---

## Qué pegar y en qué orden

Ya pegaste `social.sql`, `mensajes.sql`, `imagenes.sql` y `bots.sql`. Faltan **dos** archivos:

### 1) `supabase/grupos.sql` (los grupos de verdad; se queda al lanzar la app)

1. Supabase → tu proyecto → **SQL Editor** → **New query**.
2. Abre `supabase/grupos.sql`, copia **todo**, pégalo y pulsa **Run**.
   Si avisa de operaciones "destructivas", acepta (son los `drop policy if exists` para poder correrlo varias veces).
3. Abajo sale una tabla. Debería decir:

   | que | cuantos |
   |---|---|
   | Grupos | 0 (o los que ya haya) |
   | Reglas RLS de grupos (deben ser 8) | 8 |
   | Reglas de imágenes de grupo (deben ser 3) | 3 |
   | Realtime de mensajes de grupo (1 = sí) | 1 |
   | "Escribiendo…" en grupos (2 = sí) | 2 |

   Si "Escribiendo…" sale en **0**, tu proyecto no tiene "Realtime Authorization": los grupos funcionan igual, solo no aparece "escribiendo…".

### 2) `supabase/grupos-bots.sql` (solo para probar con los bots)

1. **New query**, pega **todo** `supabase/grupos-bots.sql` y pulsa **Run**.
2. Debería decir:

   | que | cuantos |
   |---|---|
   | Grupos de bots (deben ser 2) | 2 |
   | Miembros de "Constantes 🌱" | 7 + las personas reales con perfil |
   | Personas reales en "Constantes 🌱" | 1 o más (tú) |
   | Miembros de "Aprendiendo juntos 📚" | 6 |
   | Mensajes en los grupos de bots | 17 o más |
   | Frases de grupos | 28 |
   | Tarea pg_cron "seed-bots" (debe ser 1) | 1 |

Si sale un **error**, no se guardó nada (todo va en una sola transacción). Copia el mensaje y pásaselo a Claude.
Los dos se pueden correr otra vez sin problema.

Qué hacen los bots en grupos (cada 10 minutos, con la misma tarea de siempre):

- Te agregan **una sola vez** a "Constantes 🌱" y te dan la bienvenida. Si sales, no te vuelven a meter.
- Si escribes en un grupo donde hay un bot (también uno tuyo al que agregaste bots amigos), **un bot te responde** en la siguiente vuelta.
- En sus 2 grupos, a veces sacan un tema o se contestan entre ellos (de 7:00 a 23:00, hora de Colombia).
- Nunca dicen qué comprar ni prometen ganancias.

> ⚠️ Antes de lanzar la app: `supabase/bots-borrar.sql` ya borra también los 2 grupos de bots y todo lo de `grupos-bots.sql`.
> Los grupos de personas reales **no** se borran (solo salen de ellos los bots). `grupos.sql` se queda.

## Cómo probarlo en la app

1. Abre la app con tu sesión y ve a **Comunidad → Mensajes**. Arriba debería aparecer **Constantes 🌱** con mensajes sin leer.
2. Entra, escribe algo (por ejemplo "hola, ¿cómo van?") y espera hasta 10 minutos: un bot responde.
3. Toca el nombre del grupo arriba para ver los miembros y **Salir del grupo**.
4. Para crear uno tuyo: ✏️ → **👥 Nuevo grupo** → nombre, ícono, elige amigos (bots que ya sean tus amigos sirven) → **Crear grupo**.
5. Para ver "escribiendo…" de verdad: abre el mismo grupo en dos teléfonos/cuentas y escribe en uno.
6. Enlace para unirse: info del grupo → **🔗 Enlace para unirse** → **Activar enlace** → **Copiar enlace**. Quien lo abra con su cuenta ve el grupo y el botón **Unirme al grupo**.

## Consultas cortas para revisar

¿Qué grupos hay y cuántos miembros tienen?

```sql
select g.nombre, count(m.*) as miembros from public.social_grupos g
left join public.social_grupo_miembros m on m.grupo_id = g.id group by g.id order by g.creado;
```

¿Qué hicieron los bots en la última vuelta? (busca "grupo" en el texto)

```sql
select start_time, status, return_message from cron.job_run_details
where jobid = (select jobid from cron.job where jobname = 'seed-bots') order by start_time desc limit 5;
```

## Detalles técnicos (para Claude)

- Tablas: `social_grupos` (nombre, emoji, descripcion, creador, con_enlace/codigo), `social_grupo_miembros`
  (rol admin/miembro, `leido_hasta` = leídos, `creado` = desde cuándo ve mensajes), `social_grupo_mensajes` (como `social_mensajes` pero con `grupo_id`).
- Agregar gente solo por RPC: `grupo_crear`, `grupo_agregar`, `grupo_unirse` (revisan amistad, bloqueos, perfil y cupo). También `grupo_admin`, `grupo_enlace`, `grupo_por_enlace`, `grupo_no_leidos`.
- Salir/quitar: `delete` directo con RLS. Editar nombre/ícono/descripción: `update` directo (solo admin, solo esas columnas).
- Triggers: `sellar` (fechas del servidor), `filtro` (`private.grupo_filtro`, copia de la regla de `private.social_filtro` + descripción),
  `limite` (`private.grupo_limite`, 20/min; no toca `private.social_limite`), `cupo` (100) y `tras_salir` (admin automático / borrar grupo vacío).
- Imágenes: bucket `chat-imagenes`, ruta `grupos/<grupo>/<quien envía>/<hora>.webp`.
- "Escribiendo…": Realtime broadcast en canales privados `grupo:<id>`, con políticas sobre `realtime.messages` (`private.grupo_topic_ok`).
- Realtime de `social_grupo_miembros` NO se publica a propósito (los DELETE de Realtime no pasan por RLS).
- App: `app/grupos.js` (datos + hojas), `app/grupos.css`; `app/mensajes.js` solo delega: los grupos reales tienen clave `g-<uuid>`
  (los de ejemplo siguen siendo `g1`, `g2`). Enlace para unirse: `#chat?unirse-<código>`.
- `private.bots_tick` (en `bots.sql` y copiada igual en `grupos-bots.sql`) tiene el paso (h): llama a `private.bots_grupos_tick()` solo si existe.
