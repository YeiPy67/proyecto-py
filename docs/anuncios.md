# Anuncios en Seed

Cómo y dónde se muestran los anuncios. Mientras no haya AdSense (`PY_CONFIG.adsense.client` vacío en `app/config.js`),
cada espacio muestra una **promo de la casa** con el mismo tamaño y la misma etiqueta, para ver cómo quedará.

## Reglas

1. **Nativos**: tienen la forma de una tarjeta más de la pantalla (icono, título, una línea y un botón), no banners sueltos.
2. **Siempre marcados "Anuncio"** arriba a la izquierda (texto `ad.label`), separados del contenido por su borde.
3. **Nunca en medio de una acción**: ni dentro de ventanas (hojas), ni en la importación, ni en formularios, ni en la bienvenida.
4. **Nunca en la ventana de una noticia** (ni antes ni después del resumen): quien abre una noticia vino a leerla.
5. **Nada para Premium**: `fillAds()` vacía los espacios y todos los puntos de inserción revisan `premium`.
6. **Sin intersticiales propios** (la política de AdSense los prohíbe; `interstitial()` está apagado).
7. **Pocos y espaciados**: como mucho uno por pantalla en celular, salvo en listas largas (uno cada N elementos).

## Dónde están

| Lugar | Cuándo | Por qué ahí | Código |
|---|---|---|---|
| Inicio | Uno, **debajo de "Lo último de lo tuyo"** (antes del reparto y del análisis) | Es la pausa natural después de leer los titulares; no tapa el total ni las fechas | `rHome()` en `app.js`, `PyAnuncios.espacio("inicio")` |
| Lista de noticias | El 4.º elemento y luego **cada 6 noticias** (nunca al final) | Igual que en Instagram/YouTube: dentro del feed, lejos del primer titular | `rNews()` en `app.js`, `espacio("noticias")` |
| Feed de Comunidad | Después de la 4.ª publicación y luego **cada 8** | Feed largo; la frecuencia baja respeta la conversación | `postList()` en `social.js` (ya existía), `espacio("normal")` |
| Simular (qué pasaría si…) | **Al final** de la página | Ya terminó la simulación; no interrumpe | `#v-what .ad-slot[data-ad]` en `index.html` |
| Ahorro a largo plazo | **Al final** de la página, después de la máquina del tiempo | Igual que Simular | `#v-sim .ad-slot[data-ad]` (nuevo) |
| Página de cada empresa | Al final | Después del gráfico y las noticias | `#v-market .ad-slot[data-ad]` |
| Perfil de otra persona (Comunidad) | Al final de la pestaña cartera | Contenido ya visto | `social.js` (ya existía) |
| Barra lateral (computador) | Abajo del menú | No ocupa espacio de contenido | `#sideAd`, `espacio("lateral")` |

Se quitó el anuncio que estaba al pie del Inicio (quedó el de debajo de las noticias, más natural).

## Promos de la casa

Rotan entre: Premium, Simular, Compartir y Fechas (`CASA` en `app/anuncios.js`). Se quitó la de "Aprende" porque la
sección ya no existe. En el Inicio no sale la promo de Fechas, porque ahí ya está la franja "Esta semana".

## Para encender AdSense

1. Cuenta de AdSense (necesita dominio propio) y `ads.txt` en la raíz (plantilla: `app/ads.txt.ejemplo`).
2. En `app/config.js`: `adsense.client = "ca-pub-…"` y los ids de bloque en `adsense.slots`
   (`normal`, `noticias`, `lateral`, `inicio`; si falta uno se usa `normal`).
3. Bloques recomendados: **In-feed** para noticias, Comunidad e Inicio; **Display adaptable** para el final de Simular,
   Ahorro y empresa; **Display vertical** para la barra lateral.
4. Anuncios personalizados solo si la persona lo aceptó (Ajustes › Privacidad); en Europa activar el aviso IAB TCF de Google.
