// Vigía del bot de Telegram de la oficina. Lo llama pg_cron cada 10 minutos con
// un secreto guardado en Vault. Lee el latido que deja el bot de la PC y, si se
// cortó, avisa al administrador por Telegram (y otra vez cuando vuelve).
// Necesita el secreto TELEGRAM_BOT_TOKEN en Supabase (lo pone el administrador
// en Edge Functions → Secrets; nunca va en Git). Sin él no envía nada.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { decidir, mensaje } from "./logica.mjs";

const URL_SB = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  if (!URL_SB || !SERVICE) return json({ error: "Falta configurar Supabase." }, 503);
  const admin = createClient(URL_SB, SERVICE, { auth: { persistSession: false } });
  const { data: valido } = await admin.rpc("secreto_vigia_valido", { p: req.headers.get("x-vigia-cron-secret") || "" });
  if (valido !== true) return json({ error: "No autorizado." }, 403);

  const { data: fila, error } = await admin.from("bot_latido").select("*").eq("id", 1).maybeSingle();
  if (error) return json({ error: "No se pudo leer el latido." }, 500);
  const ahora = new Date();
  const tipo = decidir(fila, ahora);
  if (!tipo) return json({ ok: true, accion: "nada" });
  if (!TOKEN || !fila?.aviso_chat) return json({ ok: false, accion: tipo, error: "Falta TELEGRAM_BOT_TOKEN o el chat del administrador." }, 503);

  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: fila.aviso_chat, text: mensaje(tipo, fila, ahora) }),
  }).catch(() => null);
  if (!r?.ok) return json({ ok: false, accion: tipo, error: `Telegram respondió ${r?.status ?? "sin conexión"}.` }, 502);
  const { error: sinAnotar } = await admin.from("bot_latido").update({ aviso_caido_at: tipo === "caido" ? ahora.toISOString() : null }).eq("id", 1);
  if (sinAnotar) return json({ ok: false, accion: tipo, error: "Se avisó, pero no se pudo anotar: el aviso se repetirá." }, 500);
  return json({ ok: true, accion: tipo });
});
