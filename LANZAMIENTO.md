# Lanzamiento de Py: lo que falta y quién lo hace

Estado: **beta pública** en https://yeipy67.github.io/proyecto-py/ (versión py-v29, diciembre 2026).

## Lo que te toca a ti (en orden)

1. **RUT como persona natural** en la DIAN (gratis). Opcional pero recomendado: una consulta con un contador sobre facturación e IVA (unos 150–300 mil COP).
2. **Comprar el dominio.** Recomendado: **proyectopy.app** (unos 14 USD al año) y, si quieres, **proyectopy.co** (unos 25–30 USD al año) en Cloudflare Registrar o Porkbun. Ojo: *proyectopy.com* ya está tomado. No uses "Tupy" (es una empresa de la bolsa de Brasil).
3. **Apuntar el dominio a GitHub Pages.** Se crean registros A hacia 185.199.108.153, .109, .110 y .111, en modo "DNS only". Después hay que poner el dominio en Settings › Pages del repo y activar "Enforce HTTPS". Claude lo puede hacer contigo cuando tengas el dominio.
4. **Correo de contacto** (contacto@tudominio) con Cloudflare Email Routing (gratis).
5. **Llenar tus datos legales** en `app/config.js` › `legal`: nombre completo, cédula o NIT, ciudad, correo y teléfono. La ley colombiana exige que aparezcan en la página legal (Decreto 1377 de 2013 y art. 50 del Estatuto del Consumidor).
6. **Google Search Console** (gratis): verificar el dominio y enviar `sitemap.xml`.
7. **AdSense:** solicitarlo **con el dominio propio**, porque no aceptan `github.io`. Luego:
   - poner el `ca-pub-…` en `config.js` › `adsense.client`;
   - poner los bloques en `adsense.slots`;
   - poner `ads.txt` en la raíz;
   - activar el mensaje europeo en "Privacidad y mensajes".

   Paga desde 100 USD acumulados.
8. **Cobros de Premium.** Stripe no opera en Colombia. Opciones:
   - **Paddle:** cobra 5 % + 0,50 USD. Se encarga de los impuestos. Hay que confirmar que acepte a una persona natural de Colombia.
   - **Mercado Pago:** tiene suscripciones; cobra alrededor de 3,29 % + 800 COP + IVA.
9. **Opinión legal** de un abogado de mercado de valores y consumo antes de activar enlaces de afiliado a brókers del exterior. La Superfinanciera ya sancionó promociones así. Unos 0,5–1,5 millones COP.
10. **Google Ads** (opcional): verificar como anunciante. Empezar con 20–40 mil COP al día en Colombia y Latinoamérica, sin Brasil.
    - Textos permitidos, por ejemplo: "Ve todo lo que invertiste en un solo lugar".
    - **Nunca** usar: "gana dinero", "rentabilidad garantizada", "sin riesgo", "te decimos qué comprar".
11. **Play Store** (opcional, más adelante): 25 USD una vez. Exige una prueba cerrada con 12 personas durante 14 días.
12. **Si cargaste los perfiles de prueba (bots):** antes de anunciar la app, pegar `supabase/bots-borrar.sql` en Supabase → SQL Editor → Run. Ver `docs/bots.md`.

## Lo que ya está hecho en la app

- **Anuncios:** los espacios muestran promos propias de Py con formato de anuncio. Al poner `adsense.client`, pasan a mostrar Google. No hay intersticiales propios, que van contra la política de Google.
- **Premium:** precios regionales (2,99 USD o 12.900 COP al mes; 19,99 USD o 79.900 COP al año). El cobro dice "Muy pronto".
- **Página legal:**
  - términos, privacidad y cookies en 5 idiomas;
  - enlaces a la Superfinanciera y a la SIC;
  - retracto, renovación y cancelación.
- **Textos:** sin frases que suenen a consejo personalizado. Los brókers aparecen como un directorio neutro.
- **Contenido público:** Aprende y el glosario se pueden ver sin cuenta, para que Google tenga contenido que revisar.
- **SEO:** título, descripción, imagen para compartir (`og.png`), `robots.txt`, `sitemap.xml` y manifiesto completo.

## Cuando tengas el dominio, pedirle a Claude que

- cambie las URL de `index.html` (canonical y og:image), `robots.txt` y `sitemap.xml`;
- cree el archivo `CNAME` en `app/`;
- ponga tus datos legales en `legal.html`;
- conecte AdSense y los cobros.
