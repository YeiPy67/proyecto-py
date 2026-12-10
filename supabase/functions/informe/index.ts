// Seed — función "informe": escribe con IA "Tu informe" y "Tu semana" para un usuario Premium.
// NO está desplegada. Guía completa (secretos, SQL, despliegue y costos): docs/informe-ia.md
//
// Pedido (desde app/informe.js):  POST { tipo: "informe" | "semana", idioma: "es"|"en"|"pt"|"fr"|"de", datos: {...} }
// Respuesta:                      { texto: {...según esquemas.ts...} }  o  { error: "motivo" }
//
// Seguridad:
// - La clave de Anthropic vive SOLO como secreto de Supabase (ANTHROPIC_API_KEY); nunca llega al teléfono.
// - Valida la sesión (JWT) y que el usuario sea Premium en la tabla `premium` (no se confía en el teléfono).
// - Topes por usuario (informe 1/día y 10/30 días; semana 1/7 días) y global en dólares por día,
//   reservados de forma atómica con la RPC informe_reservar ANTES de llamar a la IA.
// - `datos` solo lleva porcentajes (nunca montos). Las noticias se mandan como URL y aquí se reemplazan por el
//   análisis público ya hecho (ia.json): el texto que llega del teléfono no puede inyectar instrucciones.
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { PROMPTS } from "./prompts.ts";
import { ESQUEMAS } from "./esquemas.ts";

const MODELO = Deno.env.get("INFORME_MODELO") ?? "claude-haiku-5-5";
const TOPE_USD_DIA = Number(Deno.env.get("INFORME_TOPE_USD_DIA") ?? "2");
const IA_JSON_URL = Deno.env.get("IA_JSON_URL") ?? ""; // p. ej. https://<tu-sitio>/data/ia.json
const MAX_TOKENS: Record<string, number> = { informe: 6000, semana: 2500 };
const USD_EST: Record<string, number> = { informe: 0.0035, semana: 0.0015 }; // reserva; se corrige con el real
const P_IN = 0.10 / 1e6, P_OUT = 0.50 / 1e6; // Haiku 5.5, USD por token
const IDIOMAS = ["es", "en", "pt", "fr", "de"];
const NOMBRE_IDIOMA: Record<string, string> = { es: "español", en: "English", pt: "português", fr: "français", de: "Deutsch" };

const CORS = {
  "Access-Control-Allow-Origin": Deno.env.get("INFORME_ORIGEN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// Limpia lo que manda el teléfono: textos cortos, números finitos, profundidad y tamaño acotados.
function limpiar(x: unknown, prof = 0): unknown {
  if (prof > 6) return null;
  if (typeof x === "number") return Number.isFinite(x) ? Math.round(x * 100) / 100 : null;
  if (typeof x === "string") return x.replace(/[<>{}]/g, "").slice(0, 160);
  if (typeof x === "boolean" || x === null) return x;
  if (Array.isArray(x)) return x.slice(0, 40).map((v) => limpiar(v, prof + 1));
  if (typeof x === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x as Record<string, unknown>).slice(0, 60)) o[k.slice(0, 40)] = limpiar(v, prof + 1);
    return o;
  }
  return null;
}

let IA_CACHE: { t: number; n: Record<string, any> } | null = null;
async function analisisPublicos(): Promise<Record<string, any>> {
  if (!IA_JSON_URL) return {};
  if (IA_CACHE && Date.now() - IA_CACHE.t < 15 * 60_000) return IA_CACHE.n;
  try {
    const r = await fetch(IA_JSON_URL);
    const d = r.ok ? await r.json() : {};
    IA_CACHE = { t: Date.now(), n: d?.n ?? {} };
  } catch { IA_CACHE = { t: Date.now(), n: {} }; }
  return IA_CACHE.n;
}

// Cambia cada {s,url} por el resumen ya analizado (en el idioma pedido) o lo descarta.
async function conNoticias(datos: any, idioma: string) {
  const n = await analisisPublicos();
  const pick = (o: any) => (o && typeof o === "object" ? (o[idioma] ?? o.en ?? o.es ?? "") : "");
  const lista = Array.isArray(datos?.noticias) ? datos.noticias.slice(0, 10) : [];
  datos.noticias = lista.map((x: any) => {
    const a = n[String(x?.url ?? "")];
    if (!a) return null;
    const em = (a.e ?? []).find((z: any) => z.s === x.s); // tono corto plazo: p / n / m / 0
    return { s: x.s, resumen: pick(a.r).slice(0, 500), por_que: pick(a.p).slice(0, 400),
             efecto_corto: em?.c?.[0] ?? null, certeza: a.d?.ct ?? null };
  }).filter(Boolean);
  return datos;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resp({ error: "metodo" }, 405);
  const clave = Deno.env.get("ANTHROPIC_API_KEY");
  if (!clave) return resp({ error: "apagado" }, 503);

  // 1) Sesión
  const url = Deno.env.get("SUPABASE_URL")!;
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: u, error: eu } = await admin.auth.getUser(jwt);
  if (eu || !u?.user) return resp({ error: "sesion" }, 401);
  const userId = u.user.id;

  // 2) Pedido
  let body: any;
  try { body = await req.json(); } catch { return resp({ error: "json" }, 400); }
  const tipo = body?.tipo === "semana" ? "semana" : body?.tipo === "informe" ? "informe" : null;
  const idioma = IDIOMAS.includes(body?.idioma) ? body.idioma : "es";
  if (!tipo) return resp({ error: "tipo" }, 400);
  if (JSON.stringify(body?.datos ?? {}).length > 40_000) return resp({ error: "grande" }, 413);
  const datos = await conNoticias(limpiar(body?.datos ?? {}) as any, idioma);

  // 3) Premium + topes (atómico, antes de gastar)
  const { data: ok, error: er } = await admin.rpc("informe_reservar", {
    p_user: userId, p_tipo: tipo, p_usd_est: USD_EST[tipo], p_tope_global: TOPE_USD_DIA,
  });
  if (er) return resp({ error: "reserva" }, 500);
  if (ok !== "ok") return resp({ error: ok }, ok === "no_premium" ? 403 : 429);

  // 4) IA
  const cliente = new Anthropic({ apiKey: clave });
  try {
    const msg = await cliente.messages.create({
      model: MODELO,
      max_tokens: MAX_TOKENS[tipo],
      system: [{ type: "text", text: PROMPTS[tipo], cache_control: { type: "ephemeral" } }],
      messages: [{
        role: "user",
        content: `Idioma de salida: ${NOMBRE_IDIOMA[idioma]}.\n<datos>\n${JSON.stringify(datos)}\n</datos>`,
      }],
      output_config: { effort: "low", format: { type: "json_schema", schema: ESQUEMAS[tipo] } },
    } as any);
    if (msg.stop_reason === "refusal" || msg.stop_reason === "max_tokens") return resp({ error: msg.stop_reason }, 502);
    const txt = msg.content.find((b: any) => b.type === "text") as any;
    const texto = JSON.parse(txt?.text ?? "null");
    const usd = msg.usage.input_tokens * P_IN + msg.usage.output_tokens * P_OUT;
    await admin.from("informe_ia").upsert({
      user_id: userId, tipo, idioma, texto,
      tokens_in: msg.usage.input_tokens, tokens_out: msg.usage.output_tokens, usd,
    });
    // corrige la reserva con el costo real
    await admin.from("informe_uso").update({ usd }).eq("user_id", userId).eq("tipo", tipo)
      .order("cuando", { ascending: false }).limit(1);
    return resp({ texto });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return resp({ error: "ocupado" }, 429);
    if (e instanceof Anthropic.APIError) return resp({ error: "ia" }, 502);
    return resp({ error: "interno" }, 500);
  }
});
