# Precios y noticias casi en tiempo real (gratis)

Seed tiene tres ritmos, todos sin pagar:

| Qué | Cada cuánto | Quién lo hace |
|---|---|---|
| Precios de todo el universo (812 símbolos) | **5 min** de lunes a viernes, de ~3:00 a ~21:00 de Nueva York (antes de abrir, sesión y después del cierre); **30 min** el resto | GitHub Actions (`.github/workflows/precios.yml`) |
| Cripto (BTC, ETH, SOL) | al instante | la app, por el canal público de Coinbase (`app/vivo.js`) |
| Titulares nuevos | **1–2 min** | la base de Supabase (`supabase/vivo.sql`: pg_cron + pg_net) |
| Noticias con resumen y traducción | 3 h | GitHub Actions (`noticias.yml`), sigue igual como respaldo |

## Precios

- El workflow tiene dos ritmos: **COMPLETO** cada 30 min (precios + series de 5 años + monedas; guarda en `main`)
  y **RÁPIDO** cada 5 min en horario extendido (solo `pipeline/cotizaciones.py`, 1-2 min; publica la página sin hacer commit).
- El repo es público, así que los minutos de GitHub Actions no tienen tope (comprobado: `gh repo view --json visibility` → `PUBLIC`).
  Si algún día el repo pasa a privado, cambia los dos crons de `*/5` a `*/30` (el plan gratis privado trae 2.000 min/mes).
- GitHub a veces atrasa o se salta un cron cuando está muy cargado: por eso la app muestra siempre **de cuándo es cada precio**.
- La app vuelve a pedir `cotizaciones.json` cada 5 minutos mientras está abierta (y al volver a la pestaña).

Lo que se ve en la app (una sola regla, en `app/mercado.js`):

| Estado | Cuándo (hora de Nueva York) | Precio grande |
|---|---|---|
| Abierto | 9:30–16:00 en días hábiles | el de ahora, con "Precio de hace 3 min" |
| Antes de abrir | 4:00–9:30 | cierre oficial de ayer + línea aparte "Antes de abrir: … · hace 2 min" |
| Después del cierre | 16:00–20:00 | cierre oficial de hoy + línea aparte "Después del cierre: …" |
| Sesión nocturna | 20:00–4:00 | solo si la fuente trae ese precio (Yahoo hoy **no** lo da; queda listo para cuando haya una fuente) |
| Cerrado | noches, fines de semana y festivos | último cierre oficial, con su fecha y hora |
| Abierto 24 h | cripto | "en vivo" o "Precio de hace X min" |
| Futuros (=F) | dom 18:00 – vie 17:00, pausa 17:00–18:00 | el de ahora con su hora (Yahoo va ~10 min atrasado) |

Si el mercado está abierto pero el dato tiene más de 25 min (40 en futuros), sale en ámbar: **"Sin datos nuevos desde…"**.

Probar en el PC: `python3 pipeline/cotizaciones.py` (rehace `app/data/cotizaciones.json` en ~1 min).

## Noticias casi en tiempo real (Supabase)

### Qué pegar

1. Supabase → **SQL Editor** → New query → pega **todo** `supabase/vivo.sql` → **Run**.
   - Es una sola transacción con comprobaciones: si algo no cuadra, sale un error en español y no queda nada a medias.
   - Se puede correr varias veces (no duplica nada).
2. Abajo aparece una tabla de control. Espera 2–3 minutos y vuelve a correr **solo el último `select`** del archivo:
   "Noticias guardadas" debería subir (unas 20-40 en los primeros minutos).
3. No hay que tocar la app: `app/noticias-vivo.js` lee la tabla y se suscribe por Realtime solo.
   Las nuevas salen arriba en Inicio y en Noticias ("Recién llegadas · Nueva · hace 1 min"), y si tienes ese símbolo
   te sale un aviso dentro de la app. Los titulares llegan en inglés (así los publica el medio) y lo dice.

### Cómo funciona

- `pg_cron` corre `private.vivo_tick()` **cada minuto**:
  1. **Leer**: toma las respuestas del minuto anterior de `net._http_response` (pg_net es asíncrono: el pedido sale
     al terminar la transacción, por eso existe `private.vivo_pendientes`), saca los titulares del XML con
     `xmltable('/rss/channel/item' …)` y guarda los nuevos en `public.noticias_vivo` (sin repetir URL ni título por símbolo).
  2. **Pedir**: como mucho `tope_por_minuto` pedidos (5): 1 feed general (CNBC ×3, MarketWatch) y 4 de Yahoo Finance
     por símbolo (44 símbolos populares, rotando: cada uno ~cada 11 min). Si las respuestas no llegan, no se acumulan
     más de 15 pedidos.
  3. **Limpiar**: borra noticias de más de 3 días y pedidos sin respuesta de más de 10 min.
- Si un feed responde 403/429 o falla 3 veces seguidas, se pausa solo 15–120 min.
- `public.noticias_vivo` es de **solo lectura** para la app (RLS + `grant select`); nadie puede escribir desde fuera.

### Ajustes útiles (en el SQL Editor)

```sql
-- ver cómo va
select simbolo, nombre, ultima, fallos, pausa_hasta, nuevas_total from private.vivo_fuentes order by nuevas_total desc;
select * from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'seed-noticias-vivo')
order by start_time desc limit 5;

-- más o menos pedidos por minuto (1 a 20)
update private.vivo_ajustes set tope_por_minuto = 3;

-- agregar un símbolo
insert into private.vivo_fuentes (simbolo, nombre, url)
values ('NKE', 'Yahoo Finance', 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=NKE&region=US&lang=en-US')
on conflict (url) do nothing;
```

### Cómo apagarlo

- **Pausa** (deja todo como está, no pide nada): `update private.vivo_ajustes set activo = false;`
  (volver: `... set activo = true;`)
- **Apagar la tarea**: `select cron.unschedule('seed-noticias-vivo');`
- **Borrar todo**:
  ```sql
  select cron.unschedule('seed-noticias-vivo');
  drop table if exists public.noticias_vivo, private.vivo_pendientes, private.vivo_fuentes, private.vivo_ajustes;
  drop function if exists private.vivo_tick(), private.vivo_pedir(), private.vivo_leer(), private.vivo_items(text), private.vivo_fecha(text);
  ```
  La app no se rompe: si la tabla no existe, simplemente no muestra "Recién llegadas".

### Límites y riesgos

- Es gratis: pg_cron y pg_net vienen en el plan gratis de Supabase; 5 pedidos por minuto son ~7.200 al día, livianos.
- Los RSS de Yahoo, CNBC y MarketWatch son públicos pero no oficiales para apps: pueden cambiar o bloquear sin aviso.
  Si un feed deja de servir, se pausa solo; las noticias del bot de GitHub (cada 3 h) siguen de respaldo.
- Realtime del plan gratis aguanta 200 conexiones a la vez; cada titular nuevo se manda a todas.
