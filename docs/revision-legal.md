# Seed: revisión legal (10 dic 2026)

> **Aviso:** esta revisión la hizo Claude, que no es abogado. Sirve para ordenar el trabajo y llegar preparado donde un abogado, no lo reemplaza.

Rama con los cambios: `worktree-agent-a04ac5cdf4f55c867` (sin fusionar en main).

---

## 1. Lo más grave, en corto

| # | Riesgo | Gravedad | Qué hacer |
|---|---|---|---|
| 1 | **Enlaces de afiliado a brókers del exterior (eToro, IBKR, Binance y quizá Hapi).** En Colombia, una entidad financiera o de valores del exterior solo puede **promocionarse** con autorización de la SFC (oficina de representación o corresponsal). Si tú pones su enlace y cobras comisión, la SFC puede verlo como promoción no autorizada, aunque el texto diga que "no es recomendación". | **Alta** | Dejar `afiliados` vacío (como está hoy). Antes de activar cada uno, revisar en superfinanciera.gov.co si tiene representante autorizado en Colombia y preguntarle al abogado. Binance (cripto) es aparte: la SFC no lo vigila y ha emitido advertencias. |
| 2 | **Análisis personal Premium con IA.** Si la IA llega a decirle a alguien "compra, vende o mantén X" según su cartera, eso es una **recomendación profesional**, que solo pueden dar entidades vigiladas por la SFC (Decreto 2555, art. 2.40.1.1.1). Además, la política de uso de Anthropic (vigente desde el 8 dic 2026) pide **revisión humana calificada** cuando la IA da recomendaciones personalizadas de comprar, vender o mantener. | **Alta** | El prompt tiene que prohibir de verdad comprar, vender o mantener y el "qué deberías hacer"; solo explicar. Revisar con abogado el texto de esa función antes de cobrarla. |
| 3 | **Precios de Yahoo Finance no oficiales.** Los términos de Yahoo prohíben sacar datos con robots (secc. 2(d)(9)), armar apps o bases de datos con ellos (2(d)(10)) y usarlos con fines comerciales (2(e), 2(h)). Con anuncios o Premium ya es uso comercial. | **Alta** (contractual, no penal) | Antes de cobrar o poner anuncios, pasar a un proveedor con licencia que permita mostrar precios (revisar los términos de Finnhub, Twelve Data, etc.). |
| 4 | **Datos del responsable vacíos** (nombre, cédula, NIT, dirección, teléfono, correo). La ley de consumo y la de datos los exigen visibles. | **Alta** antes de lanzar | Llenar `legal` en `app/config.js`. |
| 5 | **Usuarios en la UE sin representante.** El RGPD (art. 27) y la Ley de Servicios Digitales (art. 13) piden un representante en la UE si ofreces el servicio allá. | Media | Decidir: o no apuntar a la UE (no hacer publicidad allá), o contratar un servicio de representante. |
| 6 | **Prueba de la autorización.** La ley pide guardar la prueba de que la persona aceptó. Hoy solo queda la fecha de creación de la cuenta, no qué versión de la política aceptó. | Media | Agregar a `perfiles` las columnas `acepta_legal` (versión) y `acepta_legal_fecha` y guardarlas al crear la cuenta. No lo hice: primero hay que pegar el SQL; si no, se rompe la sincronización. |
| 7 | Impuestos (RUT, facturación, IVA) cuando entre dinero. | Media | Ver sección 6. Hablar con un contador antes del primer cobro. |

---

## 2. Tabla por norma

Leyenda: ✅ cumple · 🟡 cumple a medias · ❌ no cumple · ➖ no aplica

### Colombia

| Norma | Qué exige (simple) | Cómo estamos | Qué se cambió | Qué falta |
|---|---|---|---|---|
| [Ley 1581 de 2012](http://www.secretariasenado.gov.co/senado/basedoc/ley_1581_2012.html) arts. 4, 8, 9, 12, 14, 15, 17 y 26 (habeas data) | Autorización previa e informada; decir para qué se usan los datos; derechos (conocer, corregir, borrar, revocar); plazos de 10 y 15 días hábiles; transferencias internacionales solo a países adecuados o con autorización. | 🟡 | La política ahora dice que hoy no se envían datos a una IA y explica el análisis Premium futuro (solo %, con permiso aparte). Se agregó a Anthropic como proveedor y Supabase quedó como "EE. UU. o UE". | Llenar dirección y teléfono. Guardar la versión aceptada (riesgo 6). |
| [Decreto 1377 de 2013](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=53646) (hoy en el [Decreto 1074 de 2015](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=76608)) arts. 7, 13 y 25 | La política debe tener nombre, domicilio, **dirección, correo y teléfono** del responsable, finalidades, derechos, procedimiento y vigencia. Contratos con los encargados (Supabase, Anthropic…). | 🟡 | Se agregaron dirección y teléfono (como marcadores) en 2.1 y en "Responsable". | Llenar los datos. Aceptar los acuerdos de tratamiento de datos (DPA) de Supabase y Anthropic en sus paneles y guardar copia. |
| Registro Nacional de Bases de Datos ([Decreto 090 de 2018](https://www.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=85039)) | Solo para sociedades y entidades sin ánimo de lucro con activos de más de 100.000 UVT, y para entidades públicas. | ➖ | — | Eres persona natural: **no tienes que registrar**. Si algún día creas una sociedad grande, hay que revisarlo. |
| [Circular Externa SIC 002 de 2024](https://sedeelectronica.sic.gov.co/sites/default/files/normativa/Circular%20Externa%20No.%20002%20del%2021%20de%20agosto%20de%202024.pdf) (IA y datos personales) | Usar datos en IA solo si es idóneo, necesario, razonable y proporcional; usar los menos datos posibles; evaluar riesgos. | 🟡 | El texto promete enviar solo % sin nombre ni correo. | Cuando se active el Premium con IA: hacer una evaluación de impacto corta (1 página) y guardarla. |
| [Ley 1480 de 2011](http://www.secretariasenado.gov.co/senado/basedoc/ley_1480_2011.html) art. 50 (comercio electrónico) | Identidad completa (nombre, NIT, **dirección de notificación judicial, teléfono**, correo); precio total con impuestos; **resumen antes de pagar y aceptación expresa**; constancia a más tardar al día siguiente; PQR con constancia de fecha y hora; **enlace a la autoridad de consumo**. | 🟡 | Se agregaron NIT, dirección y teléfono (marcadores), enlace a la SIC en "Responsable", resumen y aceptación expresa, y constancia por correo. **El formulario de contacto ahora da un número de radicado con fecha y hora.** | Llenar los datos. Cuando haya pagos, que la pantalla de pago y el correo de constancia existan de verdad (Paddle o Mercado Pago lo hacen en parte). |
| [Ley 2439 de 2024](https://www1.funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=257116) (reforma los arts. 47 y 50) y [Sentencia C-192 de 2026](https://www.corteconstitucional.gov.co/relatoria/2026/C-192-26.htm) | Devolver el dinero del retracto en **máximo 15 días calendario** (antes eran 30); PQR con radicado, fecha, hora y seguimiento. | ✅ (en el texto) | Se cambió "30 días" por "15 días calendario" y se agregó el radicado al formulario. | — |
| Ley 1480 art. 47 (retracto) | 5 días hábiles en ventas a distancia. Excepción: servicios que ya empezaron con acuerdo del consumidor (num. 1). | ✅ | Se aclararon el plazo y la devolución sin descuentos. | **Decisión tuya:** hoy das retracto aunque el Premium ya haya empezado (más generoso que la ley). Está bien; si prefieres usar la excepción, que la redacte el abogado. |
| Ley 1480 art. 51 (reversión del pago) | Si hay fraude, un cobro no pedido o no se recibe el servicio, el usuario puede pedir que se reverse el pago en 5 días hábiles. | ✅ (antes ❌) | Se agregó al punto 1.15. | — |
| Ley 1480 art. 41 y renovaciones automáticas | La prórroga automática debe aceptarse **expresamente**, y se puede terminar sin penalidad. | ✅ | El texto dice que se renueva solo si lo aceptaste y que se cancela sin penalidad. | Que la casilla de renovación exista de verdad en el pago. |
| Ley 1480 arts. 42 y 43 (cláusulas abusivas) | No se puede limitar la responsabilidad del proveedor de forma abusiva. | ✅ | Ya había una salvedad ("nada limita tus derechos de consumidor"). | — |
| [Ley 527 de 1999](http://www.secretariasenado.gov.co/senado/basedoc/ley_0527_1999.html) arts. 14 y 15 | Los contratos hechos por medios electrónicos valen. | ✅ | Se mencionó en 1.1. | — |
| [Ley 2300 de 2023](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=213990) arts. 3 y 5 ("dejen de fregar") | Mensajes **publicitarios** (correo, SMS, apps) solo de lunes a viernes de 7 a. m. a 7 p. m. y sábados de 8 a. m. a 3 p. m.; nunca domingos ni festivos; siempre con forma de darse de baja. | 🟡 | El texto de "correos de novedades" ya lo promete. | Cuando se manden correos o avisos **con ofertas**, programarlos en esos horarios (hora de Colombia). Los avisos que la persona pidió (precio, noticias) no son publicidad. |
| [Ley 1266 de 2008](http://www.secretariasenado.gov.co/senado/basedoc/ley_1266_2008.html) (datos financieros y crediticios) | Aplica a centrales de riesgo y a quien reporta deudas. | ➖ | — | Seed no reporta comportamiento crediticio. |
| [Ley 964 de 2005](http://www.secretariasenado.gov.co/senado/basedoc/ley_0964_2005.html) y [Decreto 661 de 2018](https://funcionpublica.gov.co/eva/gestornormativo/norma_pdf.php?i=85921) (asesoría, Decreto 2555 Libro 40) | La asesoría y la "recomendación profesional" (personalizada) solo las dan entidades vigiladas. Las "comunicaciones generales" las puede hacer cualquiera, con una **leyenda obligatoria** (art. 2.40.1.1.3). | 🟡 | Se agregó la leyenda exacta en Términos 1.3 y en el aviso de Ajustes (5 idiomas). | Riesgo 2 (Premium con IA). Revisar que "Cómo afecta a tu cartera" nunca diga qué hacer. |
| Decreto 2555 de 2010, Parte 4 (promoción de entidades del exterior); ver el [concepto SFC 2015112607](https://www.superfinanciera.gov.co/publicaciones/10085782) | Solo con oficina de representación o corresponsal autorizado por la SFC. | 🟡 | En Términos 1.14: Seed no pondrá enlaces de afiliado de entidades sin autorización. | Riesgo 1. |
| Menores ([Ley 1098 de 2006](http://www.secretariasenado.gov.co/senado/basedoc/ley_1098_2006.html); Ley 1581 art. 7) | Cuidado especial con los datos de niños. | ✅ | — | Solo hay autodeclaración de 18+; basta para una app que no apunta a menores. |
| Propiedad intelectual ([Ley 23 de 1982](http://www.secretariasenado.gov.co/senado/basedoc/ley_0023_1982.html); Decisión Andina 351) | El autor conserva sus derechos; tú necesitas permiso para mostrar lo que suben. | ✅ | Se agregó cómo reclamar por contenido que infrinja derechos. | — |
| Responsabilidad por contenido de terceros | Colombia no tiene una ley de "puerto seguro"; la Corte Constitucional (por ejemplo, SU-420 de 2019) protege a las plataformas, pero pide actuar ante órdenes y reportes. | ✅ | Se agregó que se explica el motivo cuando se quita contenido. | Atender los reportes rápido y guardar registro (ya se guardan 24 meses). |

### Fuera de Colombia

| Norma | Qué exige | Cómo estamos | Qué se cambió | Qué falta |
|---|---|---|---|---|
| [RGPD (UE) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj) arts. 3.2, 6, 13, 27 y 44 a 46 | Bases legales, derechos, transferencias y **representante en la UE**. | 🟡 | Marcador de representante en 2.9. | Decidir si se atiende la UE (riesgo 5). |
| [Ley de Servicios Digitales (UE) 2022/2065](https://eur-lex.europa.eu/eli/reg/2022/2065/oj) arts. 11 a 17 | Punto de contacto, representante, sistema de reportes y explicar por qué se quita contenido. Las microempresas se libran de buena parte de las obligaciones de "plataforma" (art. 19), pero no de estas. | 🟡 | Se agregaron el punto de contacto y el "motivo". | Representante (riesgo 5). |
| [Directiva 2011/83/UE](https://eur-lex.europa.eu/eli/dir/2011/83/oj) arts. 9 y 16 (retracto de 14 días) | 14 días; se pierde si el usuario pide empezar ya y lo acepta. | ✅ | — | Que el botón de pago pida esa aceptación a usuarios de la UE (Paddle lo maneja). |
| [LGPD de Brasil, Ley 13.709](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) arts. 3, 18 y 41 | Derechos del art. 18 y un canal de contacto. Los agentes pequeños no necesitan encargado de datos (DPO), pero sí canal (Res. CD/ANPD 2/2022). | ✅ (antes ❌) | Nueva sección 2.11. | Traducir la política al portugués algún día (hoy se muestra en inglés, con aviso). |
| [México, LFPDPPP de 2025](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf) | Aviso de privacidad con identidad y domicilio; derechos ARCO. | ✅ (antes ❌) | Sección 2.11. | Domicilio (marcador). |
| [Argentina, Ley 25.326](https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790) y [Res. AAIP 14/2018](https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-14-2018-307621/texto) art. 3 | Leyenda obligatoria de la AAIP; acceso gratis a los datos cada 6 meses. | ✅ (antes ❌) | Se agregó la leyenda textual. | — |
| [Google AdSense](https://support.google.com/adsense/answer/48182) y [política de consentimiento de usuarios de la UE](https://www.google.com/about/company/user-consent-policy/) | Una política de privacidad que explique las cookies de Google; una plataforma de consentimiento certificada en la UE, el Reino Unido y Suiza; no incentivar clics. | ✅ | — | Al activar AdSense, activar el mensaje de Google para Europa. |
| [Política de datos de usuario de los servicios de API de Google](https://developers.google.com/terms/api-services-user-data-policy) (inicio de sesión) | Pantalla de consentimiento con enlace a la política y dominio verificado. | 🟡 | — | Poner el dominio propio y verificarlo en Google Cloud. |
| [Anthropic: política de uso](https://www.anthropic.com/legal/aup) y [términos comerciales](https://www.anthropic.com/legal/commercial-terms) | Decir que el contenido lo hace una IA; en finanzas personalizadas, revisión humana. Por API no entrenan con tus datos. | 🟡 | El texto aclara que es IA y que nunca dirá comprar, vender o mantener. | Riesgo 2. |
| [Términos de Yahoo](https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html) | Sin robots ni uso comercial sin permiso. | ❌ | — | Riesgo 3. |

---

## 3. Qué se cambió en el código (rama `worktree-agent-a04ac5cdf4f55c867`)

- `app/legal.html`: en español y en inglés. Portugués, francés y alemán muestran la versión en inglés con un aviso; en esos tres solo se cambió la fecha.
  - Fecha nueva: 10 de diciembre de 2026.
  - Resumen y 2.3: ya no dice "nunca enviamos tus datos a una IA" (dejaría de ser cierto con Premium); ahora dice "hoy no" y que hará falta un permiso aparte.
  - 1.1: validez de la aceptación electrónica (Ley 527).
  - 1.3: leyenda obligatoria del Decreto 2555, art. 2.40.1.1.3.
  - 1.4 y tabla 2.2: análisis personal con IA (futuro, opcional, solo %).
  - 1.6: explica el **modo sin cuenta** (antes decía que la cuenta era obligatoria).
  - 1.10: se explica el motivo cuando se quita contenido; contacto para autoridades.
  - 1.14: afiliados y la regla de la SFC.
  - 1.15: resumen antes de pagar, constancia, renovación aceptada, retracto con **15 días calendario**, **reversión del pago** y radicado.
  - 1.16: cómo reclamar por derechos de autor.
  - 2.1 y 4: dirección, teléfono, NIT y enlace a la SIC.
  - 2.2: horario de la Ley 2300 para correos con ofertas.
  - 2.5: Supabase en EE. UU. o la UE, Anthropic y fuentes de precios.
  - 2.9: representante en la UE (marcador) y punto de contacto.
  - 2.11 (nueva): Brasil, México y Argentina (con la leyenda de la AAIP). Las secciones siguientes quedaron de 2.12 a 2.14.
- `app/config.js`: campos nuevos `nit`, `direccion`, `telefono` y `representanteUE`.
- `app/textos-cortos.js`: aviso legal de Ajustes con la leyenda de la SFC (5 idiomas) y texto del radicado (5 idiomas).
- `app/medicion.js`: el formulario "Escríbenos" crea un **número de radicado** (por ejemplo `S20261210-153012-AB12`), lo guarda al inicio del mensaje y se lo muestra a la persona con fecha y hora.

No se tocaron `supabase/retencion.sql` ni `supabase/cuenta.sql` (ver la sección 7).

---

## 4. Datos tuyos que se necesitan y por qué

Se llenan en `app/config.js`, en `legal`. Mientras estén vacíos, la página muestra los marcadores entre corchetes.

| Marcador | Para qué / qué norma |
|---|---|
| [NOMBRE COMPLETO] | Identificar al responsable (Ley 1480 art. 50; Decreto 1377 art. 13). |
| [CÉDULA] | Lo mismo. |
| [NIT / RUT] | Ley 1480 art. 50 lit. a. Si tu RUT usa la cédula, se deja vacío y sale la cédula. |
| [DIRECCIÓN FÍSICA PARA NOTIFICACIONES] | Ley 1480 art. 50 (dirección de notificación judicial) y Decreto 1377 art. 13. Puede ser una dirección de correspondencia; pregúntale al abogado si sirve un apartado o una oficina virtual para no publicar tu casa. |
| [TELÉFONO] | Mismas normas. Puede ser un número solo para Seed. |
| [CIUDAD] | Domicilio. |
| [CORREO DE CONTACTO] | Canal para los derechos sobre los datos (Ley 1581) y para PQR (Ley 1480). Mejor uno propio del dominio. |
| [DOMINIO] | Identificar el sitio; también lo pide Google para el inicio de sesión y AdSense. |
| [REPRESENTANTE EN LA UE: PENDIENTE] | Solo si decides atender la UE (RGPD art. 27). |

---

## 5. Cosas que solo un abogado debería confirmar (por prioridad)

1. **Afiliados a brókers del exterior**: si poner un enlace con comisión es "promoción" según la Parte 4 del Decreto 2555, y cuáles (Hapi, IBKR, eToro, Binance) tienen representante autorizado.
2. **Premium "análisis personal" y "Cómo afecta a tu cartera"**: que nunca se conviertan en recomendación profesional (Decreto 2555 arts. 2.40.1.1.1 a 2.40.1.1.3). Que el abogado lea los textos y el prompt.
3. **Red social con carteras en %, rankings y "gente que copia"**: riesgo de que alguien use la Comunidad como "finfluencer" o para captar dinero ilegalmente (Decreto 4334 de 2008). Las reglas ya lo prohíben; confirmar que basta.
4. **UE: sí o no**: representante para el RGPD y la Ley de Servicios Digitales, o cómo dejar claro que no se apunta allá.
5. **Retracto en un Premium que ya empezó**: mantener el retracto generoso o usar la excepción del art. 47 num. 1.
6. **Dirección pública**: si puedes usar una dirección distinta a la de tu casa.
7. **Yahoo Finance**: confirmar que hay que cambiarlo antes de ganar dinero con la app (creo que sí).
8. **Ley aplicable y consumidores de otros países** (cláusula 1.20).

---

## 6. Impuestos básicos (en simple; confírmalo con un contador)

- **RUT**: si vas a recibir dinero por Seed (Premium, AdSense, afiliados), necesitas RUT con la actividad económica correcta (por ejemplo, desarrollo de software o portales web). Se saca gratis en la DIAN.
- **UVT 2026**: $52.374 ([Resolución DIAN 000238 de 2025](https://normograma.dian.gov.co/dian/compilacion/docs/resolucion_dian_0238_2025.htm)).
- **IVA**: una persona natural sigue siendo **no responsable de IVA** mientras sus ingresos del año sean menores a 3.500 UVT (unos $183 millones en 2026) y cumpla las demás condiciones del [Estatuto Tributario, art. 437, parágrafo 3](http://www.secretariasenado.gov.co/senado/basedoc/estatuto_tributario_pr017.html). Si eres no responsable, no cobras IVA y en general **no tienes que hacer factura electrónica**.
- **Paddle o Mercado Pago**:
  - **Paddle** es "comerciante registrado" (*Merchant of Record*): **Paddle** le vende al usuario, cobra los impuestos de cada país y te paga a ti. Te simplifica mucho (IVA de la UE, retracto, constancia). Lo que recibes es un pago desde el exterior (posible exportación de servicios, [Estatuto Tributario, art. 481](http://www.secretariasenado.gov.co/senado/basedoc/estatuto_tributario_pr019.html)).
  - **Mercado Pago**: tú eres el vendedor. Si pasas a ser responsable de IVA, tendrías que cobrar el 19 % a los usuarios de Colombia y hacer factura electrónica.
- **AdSense y afiliados**: son pagos desde el exterior y cuentan como ingreso en la **declaración de renta**.
- **Renta**: declaras si superas los topes del año (ingresos, patrimonio, consumos). El contador te dice si te toca.

---

## 7. Notas técnicas que encontré

- `supabase/retencion.sql` borra los mensajes de contacto 24 meses **después de creados**; la política dice "24 meses desde la última respuesta". Borrar antes protege más, pero no coincide con lo escrito. Además, `borrar_mi_cuenta()` (`supabase/cuenta.sql`) borra al instante las solicitudes de contacto de esa persona, incluida la prueba de que pidió borrar sus datos. Sugerencia: guardar solo el radicado y la fecha de las solicitudes "Mis datos" (sin el texto) durante 24 meses.
- No se guarda qué versión de los términos aceptó cada cuenta (riesgo 6).
- `home.personalTxt` promete "cada mañana, un resumen escrito por IA sobre cómo te afecta". Hoy ese resumen se arma en el teléfono con reglas, sin IA. Cuando se active la IA, hay que pedir el permiso aparte que ahora promete la política.
- El aviso "Precios: Yahoo Finance (solo prototipo)" en Ajustes está bien como transparencia, pero no resuelve el riesgo 3.

---

## 8. Siguiente paso sugerido

1. Llenar los datos de la sección 4.
2. Decidir si se atiende la UE y si habrá afiliados.
3. Llevarle al abogado la lista de la sección 5 y `app/legal.html`.
4. Antes del primer cobro: hablar con un contador (sección 6) y cambiar la fuente de precios.
