import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
// Mismo calendario que la página (lib/fechas.js): fines de semana, feriados nacionales
// y días no laborables. Antes aquí solo se saltaban sábados y domingos.
import { fijarDiasNoLaborables, hoyLima } from "../_shared/fechas.mjs";
import { leerPaginas } from "../_shared/casos.mjs";
import { avisosDelDia, claveAlerta } from "./logica.mjs";

const URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY") || "";
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY") || "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") || "mailto:soporte@cpnp-ventanilla.local";
const CRON_SECRET = Deno.env.get("ALERTAS_CRON_SECRET") || "";
const APP_URL = "https://numbrsword.github.io/moral-y-disciplina/";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-alertas-cron-secret",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Días no laborables decretados (tabla dias_no_laborables, los carga el
// administrador en la página). Si la tabla no existe o falla, se cuenta solo con
// fines de semana y feriados nacionales.
async function cargarDiasNoLaborables(admin: any) {
  try {
    const { data, error } = await admin.from("dias_no_laborables").select("fecha");
    if (!error && data) fijarDiasNoLaborables(data.map((d: { fecha: string }) => d.fecha));
  } catch { /* se sigue sin ellos */ }
}

type Suscripcion = { id: string; cip: string; endpoint: string; p256dh: string; auth: string };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!URL || !SERVICE || !VAPID_PUBLIC || !VAPID_PRIVATE || !CRON_SECRET) {
    return json({ error: "La programación de alertas aún no está configurada (faltan secretos en Supabase)." }, 503);
  }
  if (req.headers.get("x-alertas-cron-secret") !== CRON_SECRET) return json({ error: "No autorizado." }, 403);

  try {
    const admin = createClient(URL, SERVICE);
    await cargarDiasNoLaborables(admin);
    const hoy = hoyLima();
    const { data: subs, error: subsError } = await admin.from("suscripciones_movil").select("id, cip, endpoint, p256dh, auth");
    if (subsError) throw subsError;
    const porCip = new Map<string, Suscripcion[]>();
    for (const s of (subs || []) as Suscripcion[]) porCip.set(s.cip, [...(porCip.get(s.cip) || []), s]);
    if (!porCip.size) return json({ fecha: hoy, enviados: 0, omitidos: 0 });

    const notas = await leerPaginas((a: number, b: number) => admin.from("notas_informativas")
      .select("id, oficial_constato_cip, codigo_infraccion, fecha_reincorporacion, imputacion_generada_at, fecha_descargo, orden_sancion_generada_at, orden_notificada_at, archivo_leve_generada_at, archivo_leve_notificada_at")
      .in("oficial_constato_cip", [...porCip.keys()]).order("id").range(a, b));
    // La clave es el día de hoy o el del vencimiento: nunca una fecha pasada.
    const previas = await leerPaginas((a: number, b: number) => admin.from("alertas_movil_enviadas")
      .select("nota_id, tipo, clave_estado").gte("clave_estado", hoy).order("id").range(a, b));

    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);
    let enviados = 0, omitidos = 0;

    for (const aviso of avisosDelDia(notas, hoy, new Set(previas.map(claveAlerta)))) {
      let entregas = 0;
      for (const s of porCip.get(aviso.cip) || []) {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({
              title: "Moral y Disciplina — CPNP Ventanilla", body: aviso.texto, tag: aviso.etiqueta,
              url: aviso.nota ? `${APP_URL}#caso-${aviso.nota}` : APP_URL,
            }),
          );
          entregas++;
        } catch (error) {
          const status = Number((error as { statusCode?: number }).statusCode);
          if (status === 404 || status === 410) await admin.from("suscripciones_movil").delete().eq("id", s.id);
          else console.error("No se pudo enviar alerta automática:", error);
        }
      }
      if (!entregas) { omitidos++; continue; }
      const { error } = await admin.from("alertas_movil_enviadas").insert(aviso.registros);
      if (error) console.error("No se pudo registrar la alerta enviada:", error);
      enviados += entregas;
    }
    return json({ fecha: hoy, enviados, omitidos });
  } catch (error) {
    console.error(error);
    return json({ error: "No se pudieron procesar las alertas automáticas." }, 500);
  }
});
