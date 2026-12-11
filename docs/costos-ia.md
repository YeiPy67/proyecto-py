# Cuánto cuesta el resumen con IA de las noticias

Este documento explica, en simple, cuánto dinero cuesta que cada noticia de Seed tenga un resumen
hecho con IA y un análisis de cómo puede afectar a las empresas. Todo está en **dólares (USD)**.

## ACTUALIZADO (11-dic-2026): tres niveles y lecturas a favor y en contra

Cada noticia sigue siendo **un solo pedido** (Haiku 5.5 en Batch, compartido por todos), pero ahora devuelve
los tres niveles de lectura (Básico, Normal y Avanzado), cada uno con su lectura a favor y su lectura en
contra, los términos explicados, quiénes ganan y quiénes pierden, lo que no se sabe y la certeza, en 5 idiomas.
Pedir los tres niveles juntos evita triplicar el costo: la noticia, las instrucciones y la lista de símbolos
se pagan una vez. Medido sin red con `python3 pipeline/prompts/probar.py --medir` (entrada, con un artículo de
6.000 caracteres, el tope) y `--validar` (salida de los 4 ejemplos escritos a mano de `pipeline/ia_ejemplos.json`):

| | Tokens entrada | Tokens salida | Costo |
|---|---|---|---|
| Noticia, 3 niveles (Haiku 5.5 + Batch, sin caché) | ≈ 18.400 (≈ 16.300 sin artículo) | ≈ 11.000 | **≈ 0,0037 USD** |
| Igual, con las instrucciones fijas en caché (≈ 11.000 tokens al 10 %) | | | **≈ 0,0032 USD** |
| Antes (desglose de un solo nivel) | ≈ 15.700 | ≈ 8.700 | ≈ 0,0030 USD |

Precios de Haiku 5.5: 0,10 USD por millón de tokens de entrada y 0,50 de salida; Batch a mitad de precio.
La salida pesa el 75 % del costo: por eso subió poco (≈ +20 %) aunque el contenido es tres veces más útil.

| Noticias nuevas al día | Al día | Al mes |
|---|---|---|
| 100 | 0,32-0,37 USD | **≈ 10-11 USD** |
| 300 | 0,96-1,10 USD | **≈ 29-33 USD** |

**Ojo con el tope:** `tope_usd_dia` sigue en 1 USD y la estimación previa al envío es conservadora
(≈ 0,0035 USD por noticia), así que con 300 noticias al día se cortaría cerca de las 280 y el resto queda para
el día siguiente. Si se quieren las 300, subir `tope_usd_dia` a 1,20 en `pipeline/config.json`.

## (10-dic-2026, reemplazado arriba para las noticias): noticia con desglose completo, informe y semana con IA

Desde esta versión cada noticia pide, en el mismo pedido de siempre (uno por noticia, compartido por todos
los usuarios, Haiku 5.5 en Batch), además del resumen, un **desglose**: qué pasó y contexto, datos clave,
hasta 10 afectados (quién gana o pierde, con flecha, intensidad, plazo y una línea de por qué), efectos en
cadena, qué vigilar con fecha, lo que no se sabe y nivel de certeza. Todo en 5 idiomas. Las tablas de más
abajo (0,0007 USD por noticia) quedan como referencia histórica: **los números vigentes son estos.**

Medido con `python3 pipeline/prompts/probar.py --medir` (6 noticias reales de `pipeline/prompts/pruebas/`,
sin red; se suma un artículo de 6.000 caracteres, el tope) y con las salidas de `pipeline/ia_ejemplos.json`:

| | Tokens entrada | Tokens salida | Costo |
|---|---|---|---|
| Noticia con desglose (Haiku 5.5 + Batch) | ≈ 15.700 (≈ 10.000 sin artículo) | ≈ 8.700 | **≈ 0,0030 USD** |
| "Tu informe" con IA, por usuario (Haiku, sin Batch, 1 idioma) | ≈ 3.700 + resúmenes de noticias ≈ 5.500 | ≈ 3.300 | **≈ 0,0022 USD** |
| "Tu semana" con IA, por usuario (Haiku, sin Batch, 1 idioma) | ≈ 1.800 + noticias ≈ 2.500 | ≈ 1.300 | **≈ 0,0009 USD** |

**Noticias (costo fijo, no depende de cuántos usuarios haya):**

| Noticias nuevas al día | Al día | Al mes |
|---|---|---|
| 100 | 0,30 USD | ≈ 9 USD |
| 200 | 0,60 USD | ≈ 18 USD |
| 300 (tope `tope_llamadas_dia`) | 0,89 USD | ≈ 27 USD |

Los topes **no cambian**: 300 llamadas y 1 USD por día (`tope_llamadas_dia`, `tope_usd_dia`). Con el desglose,
el de dólares queda justo por encima del de llamadas (300 × 0,003 = 0,89), así que sigue siendo imposible pasar
de ~1 USD al día. Hoy entran unas 80-100 noticias nuevas al día: **lo esperable es 7-9 USD al mes.**
Si se quiere bajar: `max_chars_articulo` 6000 → 3000 ahorra ~15 %; pedir el desglose solo en `es`+`en` y
traducir el resto con el traductor gratis de la app ahorraría ~50 % de la salida.

**Informe y semana con IA (por usuario Premium; ver `docs/informe-ia.md`):** topes por usuario de 1 informe al
día y 10 cada 30 días, y 1 semana cada 7 días. Peor caso: 10 × 0,0022 + 4,3 × 0,0009 ≈ **0,026 USD por usuario
al mes**; uso típico (3-4 informes y las semanas) ≈ **0,012 USD**. Con 1.000 Premium: 12-26 USD al mes. Tope
global diario por variable `INFORME_TOPE_USD_DIA` (2 USD por defecto).

**Cuántos Premium lo pagan (llega el 70 % del precio):** con 100 noticias al día (9 USD/mes) bastan 7 usuarios
a 1,99 USD o 3 a 4,99 USD; con el tope de 300 al día (27 USD/mes), 20 a 1,99 USD o 8 a 4,99 USD. Cada Premium
cubre de sobra su propio informe (0,026 USD frente a ≥ 1,39 USD que llegan).

## Cómo funciona (en 4 líneas)

1. Cada 3 horas, el robot de GitHub busca noticias nuevas (como hoy).
2. `pipeline/ia.py` le pide a Claude **una sola vez por noticia** un resumen, por qué importa, qué vigilar
   y el efecto posible en cada empresa (próximos días y meses/años), **ya en los 5 idiomas**.
3. El resultado se guarda (`pipeline/.ia.json`) para no pagar nunca dos veces la misma noticia, y se
   publica en `app/data/ia.json`, que leen **todos** los usuarios.
4. "Cómo afecta a tu cartera" (Premium) se calcula **en el teléfono de cada persona**, mezclando ese
   análisis con lo que tiene. No hace ninguna llamada extra: tener 10 o 10.000 usuarios cuesta lo mismo.

## Precios oficiales (consultados el 7 de diciembre de 2026)

Fuente: <https://platform.claude.com/docs/en/about-claude/pricing>. "MTok" = un millón de tokens
(un token es un pedacito de palabra).

| Modelo | Entrada normal | Entrada leída de la caché | Salida | Con Batch (50 % menos) |
|---|---|---|---|---|
| Claude Haiku 5.5 (`claude-haiku-5-5`) | 0,10 / MTok | 0,01 / MTok | 0,50 / MTok | 0,05 entrada · 0,25 salida |
| Claude Sonnet 5.5 (`claude-sonnet-5-5`) | 2,00 / MTok | 0,10 / MTok | 10,00 / MTok | 1,00 entrada · 5,00 salida |

- **Batch** (Message Batches): se mandan todas las noticias juntas y la respuesta llega en minutos
  (máximo 24 h). Cuesta **la mitad**. Es lo que usa Seed por defecto.
- **Caché de prompt**: las instrucciones fijas (iguales para todas las noticias) se cobran al 10 %
  (Haiku) o al 5 % (Sonnet) cuando se repiten. En Batch la caché funciona "cuando puede", así que es
  un ahorro probable, no seguro.
- Los modelos nuevos (4.7 en adelante, incluidos Haiku 5.5 y Sonnet 5.5) usan un tokenizador que da
  **~30 % más tokens** para el mismo texto. Ya está incluido en las cuentas de abajo.
- No hay plan gratis: la compra mínima de créditos es de 5 USD.

## Tokens medidos con los prompts reales

Medido con `python3 pipeline/ia.py --medir` sobre 30 noticias reales del 7-dic-2026 (22 con texto del
artículo accesible, 8 solo con título y descripción), y con las 5 respuestas de ejemplo
(`pipeline/ia_ejemplos.json`) para el tamaño de la salida:

| Parte | Caracteres | Tokens aprox.* |
|---|---|---|
| Instrucciones fijas (con la lista de 81 símbolos) | 4.796 | 1.683 (va a la caché) |
| Formato JSON pedido (esquema) | 2.725 | 956 |
| La noticia (promedio; con artículo 3.648, sin artículo 406) | 2.783 | 976 |
| **Entrada total por noticia** | 10.304 | **≈ 3.615** |
| Respuesta en 5 idiomas (promedio de los ejemplos) | 5.203 | 2.040 |
| "Pensamiento" del modelo con esfuerzo bajo (estimado) | — | ≈ 300 |
| **Salida total por noticia** | | **≈ 2.340** |

\* Tokens = caracteres ÷ 3,7 (entrada) o ÷ 3,3 (salida multilingüe) con el tokenizador anterior, × 1,3
por el tokenizador nuevo. Es una estimación conservadora (redondea hacia arriba). Cuando exista la clave,
el costo real queda anotado cada día en `pipeline/.ia.json` → `"uso"`.

## Costo por noticia

| | Sin Batch | Con Batch (por defecto) |
|---|---|---|
| Haiku 5.5 | 0,0014 USD | **0,0007 USD** |
| Sonnet 5.5 | 0,0274 USD | 0,0137 USD |

Es decir: con Haiku y Batch, **1 dólar alcanza para unas 1.450 noticias**.

## Escenarios por día y por mes (30 días)

| Noticias nuevas al día | Haiku sin Batch | **Haiku con Batch** | Sonnet sin Batch | Sonnet con Batch | Mixto: 90 % Haiku + 10 % Sonnet (Batch) |
|---|---|---|---|---|---|
| 100 | 0,14 / día · 4,14 / mes | **0,07 / día · 2,07 / mes** | 2,74 / día · 82 / mes | 1,37 / día · 41 / mes | 5,98 / mes |
| 300 | 0,41 / día · 12,42 / mes | **0,21 / día · 6,21 / mes** | 8,23 / día · 247 / mes | 4,12 / día · 123 / mes | 17,94 / mes |
| 1000 | 1,38 / día · 41,41 / mes | **0,69 / día · 20,70 / mes** | 27,44 / día · 823 / mes | 13,72 / día · 412 / mes | 59,79 / mes |

Hoy la app junta unas 80-100 noticias vivas; las nuevas por día suelen ser menos de 300. **Lo esperable
hoy: entre 2 y 6 USD al mes.**

## "Tu semana" (Premium): hecho SIN IA; el texto con IA es opcional y está apagado

**Lo que ya funciona (gratis, sin IA):** `app/semanal.js` arma "Tu semana" en el teléfono de cada persona con reglas
y datos que ya tiene la app: cuánto cambió su dinero en 7 días y qué inversión aportó más, noticias de esas empresas
(con el tono que ya calcula la app), comparación con el S&P 500, fechas de los próximos 7 días que le tocan,
constancia (meses seguidos aportando y si va al día con su plan) y "a largo plazo" (percentiles 10/50/90 de periodos
reales de 10 años del S&P 500 con su plan). Costo: **0 USD**, tenga 10 o 100.000 usuarios.

**El gancho para un texto con IA (opcional, apagado):** un párrafo escrito por Claude, por usuario Premium y semana.

- Interruptor: `pipeline/config.json` → `"ia": {"semanal_activo": true}` (por defecto `false`). Con `false`,
  `python3 pipeline/ia.py --semanal` no lee nada ni llama a nada.
- Medir sin gastar: `python3 pipeline/ia.py --semanal --medir` (prompt real con un pedido de ejemplo).
- Privacidad: la app subiría **solo porcentajes** (cambio de la semana, S&P 500, pesos en %, las 3 que más se
  movieron, URLs de noticias, fechas, racha y tipo de plan). Nunca montos, nombre ni correo. Pedirlo es opcional
  y se explica antes (habría que agregarlo a la política de privacidad: proveedor Anthropic).
- Las noticias **no se vuelven a analizar**: se reutiliza el resumen ya hecho de cada una (`pipeline/.ia.json`).
- En la app: si `PY_CONFIG.semanaIA` es `true`, la página "Tu semana" lee la fila propia de `semana_ia` y la muestra
  como "Resumen escrito con IA". En el modo desarrollador, con "IA de noticias con ejemplos", se ve
  `app/data/semana-ia-ejemplo.json` marcado como "Ejemplo".
- Antes de activarlo: que Premium se verifique en el servidor (hoy Premium es local). Tablas a crear entonces
  (NO están en `supabase/`, a propósito):

```sql
create table public.semana_pedidos (user_id uuid primary key references auth.users(id) on delete cascade,
  semana date not null, datos jsonb not null check (pg_column_size(datos) < 4000), creado timestamptz default now());
create table public.semana_ia (user_id uuid references auth.users(id) on delete cascade, semana date,
  texto jsonb not null, primary key (user_id, semana));
-- RLS: cada persona escribe su pedido y lee su texto; el bot lee pedidos y guarda textos con funciones bot_* (como bot.sql).
```

### Cuánto costaría

Medido con `--semanal --medir`: instrucciones ~510 caracteres + pedido ~360 + hasta 6 resúmenes de noticias
(~400 c/u) ≈ **3.300 caracteres ≈ 1.200 tokens de entrada**; salida ~90 palabras en un idioma ≈ **250 tokens**
(tope 1.500). Con Haiku 5.5 y Batch (0,05 USD/MTok entrada, 0,25 USD/MTok salida):

| | Por usuario y semana | Por usuario al mes (4,3 semanas) |
|---|---|---|
| Haiku 5.5 + Batch | ≈ 0,00012 USD | ≈ **0,0005 USD** |
| Sonnet 5.5 + Batch (no recomendado) | ≈ 0,0025 USD | ≈ 0,011 USD |

| Usuarios Premium | Haiku + Batch al mes | Sonnet + Batch al mes |
|---|---|---|
| 100 | 0,05 USD | 1,10 USD |
| 1.000 | 0,52 USD | 11 USD |
| 10.000 | 5,20 USD | 110 USD |

(El estimado anterior de este documento, 0,0025 USD por usuario al mes, suponía mandar todos los análisis de la
semana en los 5 idiomas; con el diseño de arriba —un idioma y solo los resúmenes— es ~5 veces menos.)
Tope de seguridad: `semanal_tope_usuarios` (500 por ejecución) además de `tope_usd_dia`.

## Cuántos usuarios Premium hacen falta para cubrirlo

Supuesto: la tienda de apps/pagos se queda con ~30 %, así que llega el 70 % del precio. Se cubre el
costo de las noticias (fijo) más el análisis semanal de cada Premium.

| Precio de Premium al mes | 300 noticias/día con Haiku (6,21 USD/mes) | 1000 noticias/día con Haiku (20,70 USD/mes) | 300 noticias/día con Sonnet (123 USD/mes) |
|---|---|---|---|
| 0,99 USD | 9 usuarios | 30 usuarios | 179 usuarios |
| 1,99 USD | 5 usuarios | 15 usuarios | 89 usuarios |
| 2,99 USD | 3 usuarios | 10 usuarios | 60 usuarios |
| 4,99 USD | 2 usuarios | 6 usuarios | 36 usuarios |

(Con el análisis semanal hecho con Sonnet en vez de Haiku se suman 0 a 14 usuarios a cada casilla.)
Conclusión: **con Haiku + Batch, unos pocos usuarios Premium pagan toda la IA de noticias.** Sonnet para
todas las noticias es ~20 veces más caro; por eso solo queda como opción para las más importantes.

## Topes para no gastar de más

En `pipeline/ia.py` (o en `pipeline/config.json`, clave `"ia"`):

| Ajuste | Por defecto | Qué hace |
|---|---|---|
| `modelo` | `claude-haiku-5-5` | Modelo para todas las noticias |
| `modelo_importantes` | `claude-sonnet-5-5` | Modelo para las más importantes |
| `importantes_por_dia` | `0` (apagado) | Cuántas noticias al día van con Sonnet (las de empresas que se mueven ≥ 4 %) |
| `tope_llamadas_dia` | `300` | Máximo de noticias analizadas por día |
| `tope_usd_dia` | `1.00` | Máximo de dólares por día. Si se llega, el resto queda para mañana |
| `usar_batch` | `true` | Batch = 50 % más barato |
| `esfuerzo` | `low` | Cuánto "piensa" el modelo (más = más caro) |

También se pueden cambiar sin tocar código, como variables del repositorio en GitHub
(`IA_TOPE_LLAMADAS`, `IA_TOPE_USD`):
`gh variable set IA_TOPE_USD --body "0.50"`

El tope más seguro de todos: los créditos se compran **por adelantado**. Si dejas apagada la recarga
automática en **Billing**, nunca se puede gastar más de lo que compraste; cuando se acaban, el paso de IA
falla sin romper nada y la app sigue mostrando lo de siempre.

## Cómo activarlo (cuando decidas comprarlo)

1. Entra a <https://platform.claude.com> y crea una cuenta (es distinta de la de claude.ai).
2. En **Billing**, compra créditos (mínimo 5 USD). Con Haiku + Batch eso alcanza para varios meses.
3. En **API Keys**, toca **Create Key**, ponle de nombre `seed-noticias` y copia la clave (empieza con
   `sk-ant-`). Solo se muestra una vez.
4. En tu computador, dentro de la carpeta del proyecto, corre esto y **pega la clave cuando la pida**
   (así no queda escrita en el historial de la terminal):

   ```
   gh secret set ANTHROPIC_API_KEY
   ```

5. Listo. En la siguiente ejecución del robot (cada 3 horas, o a mano en GitHub → Actions → Noticias →
   Run workflow) aparece el paso "Resumen y análisis con IA". Si el secreto no existe, ese paso se salta
   solo y la app muestra lo de siempre.

Para quitarlo: `gh secret delete ANTHROPIC_API_KEY`.

## Probar sin gastar

```
python3 pipeline/ia.py --simular     # escribe app/data/ia-ejemplo.json con 5 análisis de ejemplo
python3 -m http.server 8072 -d app   # y abre http://localhost:8072/?shot=1&premium&iaejemplo
python3 pipeline/ia.py --medir       # vuelve a medir el tamaño de los prompts con las noticias de hoy
```
