# Marca de Seed: auditoría y decisiones

Seed (se dice "sid"). Revisión del 9 de diciembre de 2026 hecha sobre `app/`, con capturas a 360 px, iPhone 13 y 1366 px, en claro y en oscuro.

## 1. Auditoría: cómo estaba

### Fuentes (antes)

| Dónde | Fuente | Cómo se cargaba |
|---|---|---|
| `--display` (títulos, cifras grandes, nombre "Seed") | Inter Tight 500–800 | Google Fonts (CDN) en `index.html` |
| `--body` (todo el texto) y `--mono` (desde el "sistema mínimo" de `app.css`, `--mono: var(--body)`) | Inter 400–600 | Google Fonts (CDN) |
| Ejes de las gráficas (`app.js`, `escenarios.js`: atributo `font-family`) | IBM Plex Mono | Google Fonts (CDN) |
| Bienvenida (`.wel-hi`), `--math`, símbolos de perfil | STIX Two Text itálica | Google Fonts (CDN) |
| `.sym-tile`, `.story-sym`, `.logo.sym` | Cambria Math / Georgia | del sistema |
| Selector de emojis (`comunidad2.css`) | Apple/Segoe/Noto Color Emoji | del sistema |
| Video de cierre (`video.js`) y tarjetas de Simular (`escenarios.js`, canvas) | Inter Tight, Inter, Plex Mono, STIX | Google Fonts |
| `marca.html` | lo mismo más Caveat | Google Fonts |

Cuatro familias desde un CDN externo para una interfaz que en la práctica usaba una sola (Inter). Sin internet o con Google bloqueado, la app caía a la fuente del sistema.

### Cómo estaba ordenada

- Tu dinero: negro, blanco y un rojo; tarjetas blancas con borde de 1 px y radio de 16 px, una debajo de otra (en escritorio, dos columnas). Títulos a la izquierda.
- Comunidad: azul claro con degradados azul→violeta en botones, píldoras por todas partes, emojis grandes y textos centrados.
- Las capas de CSS se pisan (app.css tiene ya siete "versiones" de identidad: π, violeta, amarillo, negro/blanco/rojo…), por eso hay mucho `!important`.

### Señales de "hecha con IA" (de mayor a menor impacto)

1. **Inter en todo.** Es la fuente por defecto de casi cualquier interfaz generada; sola ya hace que todo se vea "de plantilla". Además venía de un CDN.
2. **Etiquetas en MAYÚSCULAS con espaciado** ("TU DINERO HOY", "CÓMO ESTÁ REPARTIDO TU DINERO", encabezados de Ajustes y del menú). Es el tic más reconocible de los paneles generados.
3. **El destello de cuatro puntas (✦) como ícono de "Análisis"** y de "Tu semana". Es literalmente el ícono universal de "IA".
4. **Logo de brote genérico** (tallo + dos hojas): es el ícono de "crecimiento" de cualquier banco de íconos; a 16 px no se distinguía.
5. **Tarjetas idénticas** (mismo radio, mismo borde, misma separación) sin un gesto propio que las distinga de un kit de UI.
6. **Emojis decorativos en Tu dinero**: 😌 en "día tranquilo", 🔎 📰 🌱 ✦ delante de cada sección de Tu semana, 🔒 en los bloqueos Premium, 🌐 en noticias del mundo. (En Comunidad tienen sentido y se quedan.)
7. **Rayas largas en títulos** ("Seed — todo tu dinero…") y en algunos textos. La raya larga se volvió una marca de texto generado.
8. **Degradados azul→violeta** en Comunidad (botón "Entrar a Comunidad", `.so-logo`): el degradado genérico de las apps hechas con IA.
9. **Todo centrado** en estados vacíos y tarjetas de bienvenida (sobre todo en Comunidad).
10. **Píldoras por todas partes** (★ Premium, chips, cambios en %): no está mal, pero suma al aire de kit.

## 2. Qué se cambió

Todo lo nuevo está en `app/marca.css`, cargado al final (también en el `SHELL` de `sw.js`, sin cambiar la versión).

### Logo: semilla partida (dirección A)

Se probaron cuatro direcciones (hoja comparativa: `/tmp/claude-1000/s/688491759563/scratchpad/agentes/marca/hoja-logos.png`):

- **A. Semilla partida:** una semilla roja, inclinada, con una grieta en forma de S. **Elegida.**
- B. S de un trazo con una semilla roja en la punta: limpia pero es "una S más", hay cientos.
- C. Semilla y hoja: se lee como cereza o manzana.
- D. Dos mitades (cotiledones) que forman una S: original pero frágil a 16 px y abstracta.

Por qué A: es una sola forma y un solo color, se reconoce a 16 px (una mancha roja con una raya), cuenta las dos cosas a la vez (semilla y la S de Seed), no se parece a los íconos de stock de "crecimiento" y queda bien en máscara circular de Android. La inclinación de 16° la saca de la simetría de una llama o una gota.

Archivos: `icon.svg` (fondo negro), `seed-semilla.svg` (sola, con la grieta recortada para cualquier fondo), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (zona segura), `apple-touch-icon.png` (180, sin transparencia), `favicon.ico` (16/32/48), `og.png`. El nombre "Seed" lleva ahora la misma semilla (inclinada) en vez del punto redondo.

### Tipografía

- **Bricolage Grotesque** (alias CSS "Seed Grotesca") para todo: títulos, texto y cifras. Grotesca con ojo de tinta y un eje óptico: a tamaño grande tiene carácter (la "e", la "y"), a tamaño de texto se lee tranquila. Cifras tabulares activadas en todo el `body`.
- **Instrument Serif itálica** (alias "Seed Voz") en muy pocos lugares: la fecha del saludo, el lema de la barra lateral, la bienvenida y la página de marca. Es la "nota a mano".
- Las dos con **SIL Open Font License 1.1**, sin nombres reservados (verificado en la tabla `name`, IDs 13 y 14). Licencia completa en `app/fuentes/OFL.txt`.
- Autoalojadas en `app/fuentes/` en woff2, subconjunto latino (es, en, pt, fr, de) hecho con HarfBuzz: 96 KB y 24 KB. `font-display: swap` y `preload` de la principal. Se quitó el CDN de Google de `index.html` y `marca.html`.
- Los caracteres ‹ › se dejaron fuera del subconjunto a propósito: los de Bricolage son muy pequeños y se veían como paréntesis; caen a la fuente del sistema.

### Detalles humanos

- Etiquetas en frase normal ("Tu dinero hoy"), sin mayúsculas espaciadas.
- Gesto de marca: **subrayado rojo a mano** bajo el título de cada pantalla de Tu dinero (no en Comunidad).
- Ícono de Análisis: lupa con una línea que sube, en vez del destello de "IA". En Tu semana, el destello se cambió por la semilla.
- Estados vacíos de Tu dinero con un **dibujo lineal propio** (semilla roja bajo tierra con dos hojas), alineados a la izquierda.
- Sin emoji delante de los títulos de Tu semana ni en "día tranquilo".
- Títulos de página más pesados (800) y apretados para que haya contraste real con el texto.
- Título y `og:title` sin raya larga.

## 3. Pendiente (fuera de este cambio)

- Hecho (v62): el 🔒 de Premium pasó a un candado lineal propio (`.lk` en marca.css, trazo 2 px y ojo de cerradura en forma de semilla). `dev.js`, `escenarios.js` e `invitado.js` ya usan `.lk`; en `analisis.js`, `semanal.js` e `ia.js` el emoji lo cambia `app/marca.js` al vuelo. Pendiente: que esas tres usen `.lk` directamente y borrar ese arreglo.
- Hecho (v62): Comunidad sin degradados azul→violeta; `--grad` es azul plano `#1a6fd8`, aros de historias en `--accent`, ánimos y tarjetas para compartir en colores planos.
- Hecho (v62): rayas largas fuera de los textos de `tour.js` e `ideas.js`. Quedan en archivos de otra persona: `an.*` de `analisis.js` (raya en fr/de), `co.*`/`more.*` de `empresa.js` (de) y `sem.entryS` de `semanal.js` (de). Y el contenido de noticias.
- Comunidad sigue con textos centrados en la tarjeta "Crea tu perfil"; se dejó así porque es estilo Instagram a propósito.
