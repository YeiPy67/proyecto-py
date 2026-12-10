# Contexto de producto y marketing: Seed

Archivo de contexto para las skills de marketing (paywalls, pricing, cro, onboarding, copywriting).
Mantenerlo corto y verdadero. Si algo cambia (precio, pasarela, funciones), actualizar aquí primero.

## Qué es
Seed (se pronuncia "sid") es un copiloto financiero gratis, en forma de app web instalable (PWA), en 5 idiomas
(es, en, pt, fr, de). La persona anota lo que tiene invertido (a mano, con una foto de su bróker o escribiéndolo)
y Seed le dice cada día cuánto cambió su dinero, por qué (qué empresa lo movió, qué noticia), qué fechas vienen
y qué está pasando en el mercado, en palabras simples.

No es bróker, no mueve dinero, no se conecta al bróker ni pide sus claves, y nunca dice comprar, vender ni mantener.
No promete rentabilidad.

## Público
- Gente de Latinoamérica, empezando por Colombia, que invierte poco (montos chicos, a veces mensuales) en
  Hapi, Trii o eToro. Muchos empezaron hace poco, siguen 3 a 10 empresas o fondos (VOO, Nvidia, Apple, Bitcoin, Mercado Libre, Nu).
- Leen el celular, no una terminal financiera. Saben qué compraron, pero no por qué se movió ni qué significa.
- Lenguaje: "mi dinero", "lo que tengo", "cuánto gané/perdí hoy", "¿por qué bajó?". De tú. Nunca "plata" en los textos de la app.

## Problema
La app del bróker muestra números (precio, %, total) sin explicar. Las noticias están en inglés y sueltas, no
ligadas a lo que la persona tiene. No hay nadie que les diga "hoy bajaste por esto y esto viene el jueves".

## Propuesta
"Lo que la pantalla de tu bróker no te explica": tu dinero, sus noticias y sus fechas en un solo lugar, explicado fácil.
- Gratis (y debe seguir siendo útil de verdad): tu dinero hoy y su curva, cartera, noticias de tus empresas,
  fechas, simulador, mercado, lecciones, el primer punto del análisis, el primer hallazgo del informe,
  cuánto cambió tu dinero esta semana, resumen diario por notificación, Comunidad.
- Premium (todo lo que se calcula sobre la cartera propia, en profundidad):
  - Informe personal completo ("Lo que la pantalla no muestra": todos los hallazgos, noticias que te tocaron,
    riesgos con tus números, escenarios, fechas para ti, cada inversión explicada).
  - Análisis completo de tu cartera (todos los puntos).
  - Tu semana completa (por qué cambió, qué empresa pesó más, qué viene, cómo vas con tu plan).
  - Cómo cada noticia toca tu dinero (corto plazo y meses/años).
  - Alertas de precio al celular (el número que tú pones).
  - Sin anuncios.
  - Comunidad: comparar cartera con un amigo, ver quién vio tus historias, insignia, compartir simulaciones como imagen.

## Competencia y alternativas
- Apps de bróker (Hapi, Trii, eToro): muestran números, no explican. Son gratis.
- Delta, Kubera, Snowball Analytics: rastreadores de cartera en inglés, pensados para quien ya sabe, más caros
  (Kubera es de pago alto; Delta y Snowball tienen planes de pago). No hablan el idioma de quien empieza en LatAm.
- La alternativa real más común: no hacer nada, o preguntar en grupos de WhatsApp/TikTok.

## Diferenciadores verificables
- En español (y 4 idiomas más), con moneda local (COP, MXN, BRL...).
- Explica en frases cortas qué movió tu dinero hoy, con la noticia y la empresa.
- No pide claves del bróker; se anota con foto o texto.
- No recomienda comprar ni vender; no tiene comisiones de bróker (los enlaces de afiliado están vacíos).

## Precio
- Previsto: alrededor de 3 a 5 USD al mes. En el código (app/app.js, PRICES) hoy figura 2,99 USD/mes y
  19,99 USD/año, con equivalentes por moneda (p. ej. 12.900 COP/mes). Es lo publicado; no inventar otros.
- Aún no hay pasarela de pago: Paddle (tarjeta internacional) y Wompi/Nequi (Colombia) están pendientes.
  Mientras tanto el botón de pago abre un aviso: "Los pagos se activan en la versión de lanzamiento".
- No hay prueba gratis definida ni garantía de devolución escrita: no prometerlas en los textos.

## Pruebas sociales
- Ninguna real todavía. No hay testimonios, ni cifras de usuarios, ni reseñas. No inventarlas.
  Desbloquea: reseñas reales en tiendas o comentarios con permiso, y un conteo real de usuarios desde Supabase.

## Voz
Cercana, de tú, frases cortas, sin jerga (y si hay jerga, explicada). Sin signos de exclamación en exceso,
sin rayas largas. Negro, blanco y rojo; tipografías Bricolage Grotesque e Instrument Serif.

## Reglas que no se rompen
- Nunca "compra", "vende", "mantén", ni promesas de ganancia.
- Nada de urgencia falsa, cuentas regresivas ni descuentos que no existen.
- "Ahora no" siempre visible; nada de bloquear lo que es gratis.

## Aprendizajes
- (vacío: todavía no hay datos de conversión; PyMedir registra eventos anónimos como premium_cta)
