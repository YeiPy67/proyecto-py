// Seed — función "informe": qué noticias analizadas se mandan a la IA y cómo (sin red; se prueba con deno test).
//
// ¿El análisis de una noticia trata de verdad del activo s? Sí si s está entre las empresas con efecto (salvo "sin
// efecto" con poca relevancia) o entre los afectados con intensidad media o alta y una dirección. Así una nota general
// de bolsas no llega pegada al oro o a bitcoin si su análisis no habla de ellos. Es la misma regla que usa
// noticiasDe() en app/informe.js para la versión sin IA.
export function incluye(a: any, s: string): { em: any; af: any } | null {
  const em = (a?.e ?? []).find((z: any) => z?.s === s);
  if (em && !(em.c?.[0] === "0" && (em.q ?? 1) < 2)) return { em, af: null };
  const af = (a?.d?.af ?? []).find((z: any) => z?.s === s && (z.i ?? 1) >= 2 && z.x !== "0");
  return af ? { em: null, af } : null;
}

const FLECHA: Record<string, string> = { u: "p", d: "n", m: "m", "0": "0" };

// Formato 2 de ia.json (pipeline/ia.py compactar): b = básico {r, f: lectura a favor, c: lectura en contra},
// nm = normal {q, pq, pi, f: [...], c: [...]}. Se mandan las dos lecturas del nivel normal (o del básico si no hay)
// para que el informe muestre los dos lados con el mismo peso. El formato 1 no las tiene: quedan vacías.
function lecturas(a: any, pick: (o: any) => string): { a_favor: string[]; en_contra: string[] } {
  const lado = (lista: any, uno: any) => {
    const xs = (Array.isArray(lista) ? lista : []).map(pick).filter(Boolean);
    const u = pick(uno);
    return (xs.length ? xs : u ? [u] : []).slice(0, 3).map((x: string) => x.slice(0, 240));
  };
  return { a_favor: lado(a?.nm?.f, a?.b?.f), en_contra: lado(a?.nm?.c, a?.b?.c) };
}

// Cambia cada {s,url,f,medio} que manda el teléfono por el resumen ya analizado (en el idioma pedido) y el porqué
// PARA ESE activo; descarta las que no tienen análisis, las irrelevantes y las cuyo análisis no incluye al activo.
// Fecha y medio solo se aceptan con formato simple (el texto del teléfono no puede meter instrucciones).
export function armarNoticias(datos: any, idioma: string, n: Record<string, any>) {
  const pick = (o: any) => (o && typeof o === "object" ? String(o[idioma] ?? o.en ?? o.es ?? "") : "");
  const lista = Array.isArray(datos?.noticias) ? datos.noticias.slice(0, 10) : [];
  datos.noticias = lista.map((x: any) => {
    const a = n?.[String(x?.url ?? "")];
    if (!a || a.rel === 0 || a.rel === false) return null;
    const s = String(x?.s ?? "");
    const m = incluye(a, s);
    if (!m) return null;
    const fecha = typeof x?.f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x.f) ? x.f : null;
    const medio = typeof x?.medio === "string" ? x.medio.replace(/[^\p{L}\p{N} .&'-]/gu, "").slice(0, 40) : null;
    return {
      s, fecha, medio,
      resumen: pick(a.r).slice(0, 500),
      para_este_activo: pick(m.em ? m.em.c?.[1] : m.af?.y).slice(0, 300),
      efecto_corto: m.em ? (m.em.c?.[0] ?? null) : (FLECHA[m.af?.x] ?? null),
      ...lecturas(a, pick),
      solo_titulo: a.a === "tit",
      certeza: a.d?.ct ?? null,
    };
  }).filter(Boolean);
  return datos;
}
