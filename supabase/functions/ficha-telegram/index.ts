// Ficha del caso dentro de Telegram (Mini App del bot).
// La página ficha.html la abre desde un botón del bot y manda los datos que
// Telegram firmó (initData). Aquí se comprueba la firma con el token del bot,
// se busca a esa persona en bot_usuarios y se devuelve solo lo que puede ver:
// el administrador, cualquier caso; un oficial, solo los que constató.
// Necesita el secreto TELEGRAM_BOT_TOKEN (Edge Functions → Secrets).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { fijarDiasNoLaborables, hoyLima } from "../_shared/fechas.mjs";
import { leerPaginas } from "../_shared/casos.mjs";
import { archivosDelCaso, ficha, puedeVer, resumenLista, validarInitData } from "./logica.mjs";

const URL_SB = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const CAMPOS = "id,grado,apellidos,nombres,investigado_cip,fecha_falta,hora_falta,numero_nota_falta,numero_nota_reincorporacion," +
  "oficial_constato,oficial_constato_cip,codigo_infraccion,fecha_reincorporacion,imputacion_generada_at,fecha_descargo," +
  "orden_sancion_generada_at,orden_notificada_at,archivo_leve_generada_at,archivo_leve_notificada_at,sancion_tipo,sancion_dias," +
  "archivo_nota_path,archivo_reincorporacion_path,archivo_descargo_path,archivo_orden_notificacion_path,archivo_leve_notificacion_path";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  if (!URL_SB || !SERVICE || !TOKEN) return json({ error: "La ficha todavía no está configurada." }, 503);
  let cuerpo: { initData?: string; id?: string } = {};
  try { cuerpo = await req.json(); } catch { return json({ error: "Pedido inválido." }, 400); }

  const v = await validarInitData(String(cuerpo.initData || ""), TOKEN);
  if (!v.ok) return json({ error: v.motivo === "vencido" ? "La ficha caducó: ciérrela y ábrala de nuevo desde el bot." : "Abra la ficha desde el bot de Telegram." }, 401);

  const admin = createClient(URL_SB, SERVICE, { auth: { persistSession: false } });
  const { data: usuario, error: eu } = await admin.from("bot_usuarios").select("rol,cip").eq("chat_id", v.userId).maybeSingle();
  if (eu) return json({ error: "La ficha todavía no está configurada." }, 503);
  if (!usuario) return json({ error: "Su cuenta de Telegram no está vinculada. Escriba /vincular y su CIP en el bot." }, 403);

  const { data: dias } = await admin.from("dias_no_laborables").select("fecha");
  if (dias) fijarDiasNoLaborables(dias.map((d: { fecha: string }) => d.fecha));
  const hoy = hoyLima();

  // Sin id: lista de casos abiertos de quien pregunta.
  const id = String(cuerpo.id || "").trim();
  if (!id) {
    let q = admin.from("notas_informativas").select(CAMPOS).order("fecha_falta", { ascending: false }).limit(1000);
    if (usuario.rol !== "admin") q = q.eq("oficial_constato_cip", String(usuario.cip || "").trim() || "-");
    const { data, error } = await q;
    if (error) return json({ error: "No se pudo leer los casos." }, 500);
    try {
      const [imputaciones, apelaciones] = await Promise.all([
        leerPaginas((a: number, b: number) => admin.from("documentos_generados").select("nota_id").eq("tipo", "imputacion").order("id").range(a, b)),
        leerPaginas((a: number, b: number) => admin.from("apelaciones_expediente").select("nota_id,presentada_at").order("nota_id").range(a, b)),
      ]);
      return json({ lista: resumenLista(data || [], hoy, { imputaciones, apelaciones }), admin: usuario.rol === "admin" });
    } catch (e) {
      console.error("ficha-telegram:", e);
      return json({ error: "No se pudo leer los casos." }, 500);
    }
  }
  if (!/^[A-Za-z0-9-]{1,64}$/.test(id)) return json({ error: "Caso inválido." }, 400);

  const { data: nota } = await admin.from("notas_informativas").select(CAMPOS).eq("id", id).maybeSingle();
  // La misma respuesta si no existe o si no es suyo: no se revela que existe.
  if (!nota || !puedeVer(usuario, nota)) return json({ error: "No encontré ese caso entre los suyos." }, 404);

  const [{ data: docs }, { data: apelacion }] = await Promise.all([
    admin.from("documentos_generados").select("tipo,archivo_path,generado_at").eq("nota_id", id),
    admin.from("apelaciones_expediente").select("presentada_at").eq("nota_id", id).maybeSingle(),
  ]);
  const archivos = [];
  for (const a of archivosDelCaso(nota, docs || [])) {
    const { data } = await admin.storage.from("notas").createSignedUrl(a.path, 600);
    if (data?.signedUrl) archivos.push({ titulo: a.titulo, fecha: a.fecha || "", url: data.signedUrl });
  }
  return json({ ficha: { ...ficha(nota, { docs: docs || [], apelacion, hoy }), archivos } });
});
