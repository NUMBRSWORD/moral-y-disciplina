// deno-lint-ignore-file no-explicit-any
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { exigirAdmin } from "../_shared/acceso.ts";
import { accessToken, carpetaRaiz, crearCarpeta, driveConfigurado, driveFetch, subirNuevo } from "../_shared/drive.ts";
import { hoyLima } from "../_shared/fechas.mjs";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type TipoArchivo = "expediente" | "ht" | "oficio";

async function carpetaDelExpediente(admin: any, exp: Record<string, string | null>, token: string) {
  const fecha = exp.fecha_falta || hoyLima();
  const [anio, mes = "sin-mes"] = fecha.split("-");
  const carpeta = exp.carpeta_archivo || "expediente-sin-identificar";
  const raizId = await carpetaRaiz(admin, token);
  const anioId = await crearCarpeta(anio || "sin-anio", raizId, token);
  const mesId = await crearCarpeta(mes, anioId, token);
  return crearCarpeta(carpeta, mesId, token);
}

async function subirArchivo(fileId: string | null, name: string, parent: string, blob: Blob, token: string) {
  if (fileId) {
    const url = `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media&fields=id,name,webViewLink`;
    try {
      const upd = await driveFetch(url, token, { method: "PATCH", headers: { "Content-Type": blob.type || "application/pdf" }, body: blob });
      return upd.json();
    } catch (error) {
      // Ya no está en Drive (se borró o se conectó otra cuenta): se sube de nuevo.
      if (!String(error).includes("respondió 404")) throw error;
    }
  }
  return subirNuevo(name, parent, blob, token);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  if (!SUPABASE_URL || !ANON || !SERVICE || !driveConfigurado()) {
    return json({ error: "El respaldo de Drive aún no está configurado (faltan secretos de Google en Supabase)." }, 503);
  }
  let admin: any = null;
  let expedienteId = "";
  try {
    await exigirAdmin(req, "respaldar en Drive");
    const body = await req.json();
    admin = createClient(SUPABASE_URL, SERVICE);
    expedienteId = typeof body.expedienteId === "string" ? body.expedienteId : "";
    const tipo: TipoArchivo = ["expediente", "ht", "oficio"].includes(body.tipo) ? body.tipo : "expediente";
    if (!expedienteId) return json({ error: "Falta identificar el expediente." }, 400);

    const { data: exp, error: expError } = await admin.from("expedientes_remitidos")
      .select("id, fecha_falta, carpeta_archivo, archivo_path, archivo_nombre, archivo_ht_path, archivo_ht_nombre, archivo_oficio_path, archivo_oficio_nombre, drive_expediente_file_id, drive_ht_file_id, drive_oficio_file_id")
      .eq("id", expedienteId).maybeSingle();
    if (expError || !exp) return json({ error: "No se encontró el expediente." }, 404);

    const campos = tipo === "expediente"
      ? { path: exp.archivo_path, name: exp.archivo_nombre, fileId: exp.drive_expediente_file_id, idField: "drive_expediente_file_id", urlField: "drive_expediente_url" }
      : tipo === "ht"
        ? { path: exp.archivo_ht_path, name: exp.archivo_ht_nombre, fileId: exp.drive_ht_file_id, idField: "drive_ht_file_id", urlField: "drive_ht_url" }
        : { path: exp.archivo_oficio_path, name: exp.archivo_oficio_nombre, fileId: exp.drive_oficio_file_id, idField: "drive_oficio_file_id", urlField: "drive_oficio_url" };
    if (!campos.path || !campos.name) return json({ error: `Aún no hay ${tipo === "ht" ? "HT" : tipo === "oficio" ? "Oficio" : "PDF final"} para respaldar.` }, 409);

    const token = await accessToken(admin);
    const folder = await carpetaDelExpediente(admin, exp as Record<string, string | null>, token);
    const { data: blob, error: dlError } = await admin.storage.from("expedientes-terminados-pnp").download(campos.path as string);
    if (dlError || !blob) throw dlError || new Error("No se pudo descargar el archivo desde Supabase.");
    const subido = await subirArchivo(campos.fileId as string | null, campos.name as string, folder, blob, token);
    if (!subido.id) throw new Error("Drive no devolvió la identificación del archivo respaldado.");
    const urlDrive = subido.webViewLink || `https://drive.google.com/open?id=${subido.id}`;
    const { error: updError } = await admin.from("expedientes_remitidos").update({
      [campos.idField]: subido.id, [campos.urlField]: urlDrive, drive_sync_at: new Date().toISOString(), drive_error: null,
    }).eq("id", expedienteId);
    if (updError) throw updError;
    return json({ ok: true, tipo, fileId: subido.id, url: urlDrive });
  } catch (error) {
    console.error(error);
    if (admin && expedienteId) {
      await admin.from("expedientes_remitidos").update({ drive_error: error instanceof Error ? error.message.slice(0, 500) : "Error al respaldar en Drive." }).eq("id", expedienteId);
    }
    return json({ error: error instanceof Error ? error.message : "No se pudo respaldar en Drive." }, 500);
  }
});
