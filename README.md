# Proyecto Py

App web instalable para seguir tu plata: mercado, listas, cartera, simulador, noticias, análisis y fechas, en español, inglés, portugués, francés y alemán.

- `app/`: la app (HTML, CSS y JS sin dependencias). `app/data/` lo llenan los programas de `pipeline/`.
- `pipeline/datos.py`: precios (Yahoo, solo prototipo) y noticias (GDELT). `--solo-precios` / `--solo-noticias`.
- `pipeline/armar.py`: copia `contenido/` (análisis, resúmenes por activo, fechas) a la app y genera los calendarios `.ics` por idioma.
- Anuncios, pagos y enlaces de afiliado son marcadores (67).
- Vista previa para capturas: `?shot=1&lang=es&cur=COP#market` (salta la bienvenida y usa compras de ejemplo).

- `app/config.js`: claves públicas opcionales (Supabase para cuentas, Finnhub para acciones en vivo).
- `supabase/esquema.sql`: tabla para guardar los datos de cada cuenta.
- `.github/workflows/precios.yml` (cada 30 min) y `noticias.yml` (cada 3 h): actualizan los datos y publican en GitHub Pages.

Para probar: `cd app && python3 -m http.server 8067`.

## Antes de publicar: estilos en un solo archivo

La app carga un solo CSS, `app/seed.css`, generado a partir de `app/app.css`, `app/marca.css`, etc. (la lista y su orden de cascada están en `tools/unir_css.py`). Se edita siempre el archivo fuente, nunca `seed.css`. Después de cambiar cualquier `.css` de `app/`:

```
python3 tools/unir_css.py              # regenera app/seed.css
python3 tools/unir_css.py --comprobar  # dice si quedó desactualizado
```

Los workflows de GitHub Actions lo corren antes de subir `app/` a Pages, así que lo publicado siempre sale al día; igual conviene correrlo y hacer commit de `seed.css` para probar en local. Una hoja nueva va en la lista `ORDEN` de ese script (no como otro `<link>`), y `seed.css` ya está en la lista `SHELL` de `app/sw.js`.

No es consejo de inversión.
