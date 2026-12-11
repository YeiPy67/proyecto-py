# "Tu informe" y "Tu semana" escritos con IA (Premium)

Estado: **apagado y sin desplegar.** No hay clave, no se gasta nada. La app funciona igual sin esto.

## Las dos capas

1. **Base, sin IA (siempre funciona, gratis):** `app/informe.js` calcula en el teléfono todo el informe con
   reglas y datos reales: estado general frente al S&P 500, noticias analizadas de lo que tienes, concentración
   (mayor posición, «apuestas independientes», tecnología contando la que hay dentro de los fondos, país,
   moneda y efecto del dólar), volatilidad y semana mala, correlaciones (matriz), quién explica los sube y
   baja, escenarios hipotéticos y crisis reales (2000, 2008, 2020, 2022), fechas de `data/eventos.json` que
   te tocan, y una sección por cada inversión. "Tu semana" suma el día a día y cada inversión en la semana.
2. **Ensayo con IA (opcional, Premium):** la función `supabase/functions/informe` recibe esos mismos datos
   (solo porcentajes, nunca montos) y devuelve párrafos escritos. Si existe, la app muestra el texto IA arriba
   de cada sección y deja "Los datos detrás" plegados debajo.

El modo desarrollador (o `?iaejemplo`) muestra el ejemplo `app/data/informe-ejemplo.json`
(cartera NVDA, META, VOO, GLD, BTC-USD, AAPL; es y en).

## Archivos

| Archivo | Qué es |
|---|---|
| `pipeline/prompts/informe.md`, `semana.md` | Prompts de sistema (fuente única) |
| `pipeline/prompts/esquemas.json` | Esquemas JSON de la respuesta |
| `pipeline/prompts/sincronizar.py` | Copia prompts y esquemas a `supabase/functions/informe/prompts.ts` y `esquemas.ts` |
| `pipeline/prompts/pruebas/informe-cartera.json`, `semana-cartera.json` | Entradas reales generadas por la app |
| `pipeline/prompts/probar.py` | `--medir` (sin red) o `--directo` (con clave: gasta ~0,02 USD) |
| `supabase/functions/informe/index.ts` | La función (Deno) |
| `supabase/informe.sql` | Tablas `premium`, `informe_ia`, `informe_uso` y RPC `informe_reservar` |

## Seguridad

- La clave `ANTHROPIC_API_KEY` vive **solo como secreto de Supabase**; nunca en la app ni en el repositorio.
- La función valida la sesión y que la persona sea Premium **en la tabla `premium` del servidor** (hoy Premium
  se guarda solo en el teléfono: hay que conectar el pago para llenar esa tabla).
- Topes por usuario, reservados de forma atómica antes de llamar a la IA: informe 1 por día y 10 cada 30 días;
  semana 1 cada 7 días. Tope global: `INFORME_TOPE_USD_DIA` (2 USD por defecto).
- Los datos del teléfono se limpian (textos cortos, números, tamaño máximo). Las noticias llegan como URL y la
  función las cambia por el análisis público ya hecho (`ia.json`): nadie puede colar instrucciones.
- Respuesta con esquema JSON (`output_config.format`); si el modelo se niega o se corta, devuelve error.

## Cómo activarlo (cuando decidas)

1. Pegar `supabase/informe.sql` en el editor SQL de Supabase.
2. `python3 pipeline/prompts/sincronizar.py` (ya hecho; repetir si cambias los prompts).
3. Secretos: `supabase secrets set ANTHROPIC_API_KEY=... IA_JSON_URL=https://<tu-sitio>/data/ia.json INFORME_TOPE_USD_DIA=2`
   (opcional `INFORME_ORIGEN=https://<tu-sitio>` para limitar CORS).
4. `supabase functions deploy informe`
5. En `app/config.js`: `informeIA: true` (y `semanaIA: true` si quieres el texto de la semana guardado).
6. Llenar `premium` para las cuentas que pagan.

## Costo por usuario (Haiku 5.5, sin Batch porque es al momento)

| | Entrada | Salida | Costo |
|---|---|---|---|
| Informe | ≈ 5.500 tokens | ≈ 3.300 | ≈ 0,0022 USD |
| Semana | ≈ 2.500 tokens | ≈ 1.300 | ≈ 0,0009 USD |

Peor caso con los topes: **≈ 0,026 USD por usuario al mes**; uso típico ≈ 0,012 USD. 1.000 Premium:
12-26 USD al mes. Detalle y costo de las noticias con desglose: `docs/costos-ia.md`.

## Noticias: tres niveles y dos lecturas (fuente de lo que recibe la función)

La función no analiza noticias: reemplaza cada URL por el análisis ya hecho en `app/data/ia.json`
(`pipeline/ia.py`, un pedido por noticia en Batch). Desde el 11-dic ese análisis viene en el **formato 2**:
básico, normal y avanzado, cada uno con su **lectura a favor** y su **lectura en contra** (dos interpretaciones
de la misma noticia, nunca "razones para comprar o vender"). `noticias.ts` manda al informe las dos lecturas del
nivel normal (`a_favor`, `en_contra`) y el prompt `informe.md` pide que, si usa una, mencione la otra con el
mismo cuidado.

- Prompt: `pipeline/prompts/noticia.md`. Esquema: `"noticia"` en `pipeline/prompts/esquemas.json` (con `$defs`;
  `ia.py` lo expande y agrega la lista de símbolos). `sincronizar.py` copia también ese esquema a `esquemas.ts`.
- Validar sin red: `python3 pipeline/prompts/probar.py --validar` (esquema, frases de consejo, "plata", rayas
  largas, largo parejo de las dos lecturas, sin porcentajes en el básico).
- Costo: **≈ 0,0032-0,0037 USD por noticia** (≈ 18.400 tokens de entrada y ≈ 11.000 de salida, Haiku 5.5 a
  0,10 / 0,50 USD por millón, Batch a mitad). 100 noticias al día ≈ 10-11 USD al mes; 300 ≈ 29-33 USD al mes
  (con `tope_usd_dia` en 1 USD se corta cerca de 280 al día). Detalle en `docs/costos-ia.md`.
