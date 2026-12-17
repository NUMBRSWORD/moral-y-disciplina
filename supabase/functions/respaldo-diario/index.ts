// Respaldo diario de la base de datos en Google Drive.
// Lo llama pg_cron cada madrugada (03:00, hora de Lima) con un secreto guardado
// en Vault, o el administrador con el botón «Respaldar ahora» de Recepción.
// Copia las tablas de casos a un JSON comprimido en la carpeta «Respaldos de la
// base de datos» del Drive conectado y guarda los últimos 60.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { aPapelera, accessToken, carpetaRaiz, crearCarpeta, driveConfigurado, listarCarpeta, subirNuevo } from "../_shared/drive.ts";
// Fecha de Lima (UTC-5 todo el año).
const fechaLima = (d: Date) => new Date(d.getTime() - 5 * 3600 * 1000).toISOString().slice(0, 10);
import { CARPETA, nombreRespaldo, sobrantes, TABLAS } from "./logica.mjs";

const URL_SB = Deno.env.get("SUPABASE_URL") || "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-respaldo-cron-secret",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// deno-lint-ignore no-explicit-any
async function autorizado(req: Request, admin: any): Promise<string | null> {
  const secreto = req.headers.get("x-respaldo-cron-secret");
  if (secreto) {
    const { data } = await admin.rpc("secreto_respaldo_valido", { p: secreto });
    return data === true ? "cron" : null;
  }
  const authorization = req.headers.get("authorization");
  if (!authorization) return null;
  const cliente = createClient(URL_SB, ANON, { global: { headers: { Authorization: authorization } } });
  const { data: esAdmin } = await cliente.rpc("es_admin");
  return esAdmin === true ? "manual" : null;
}

// deno-lint-ignore no-explicit-any
async function leerTabla(admin: any, tabla: string, orden: string) {
  const filas: unknown[] = [];
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await admin.from(tabla).select("*").order(orden).range(desde, desde + 999);
    if (error) throw new Error(`${tabla}: ${error.message}`);
    filas.push(...data);
    if (data.length < 1000) return filas;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  if (!URL_SB || !SERVICE || !ANON || !driveConfigurado()) return json({ error: "Falta configurar Supabase o Google Drive." }, 503);
  const admin = createClient(URL_SB, SERVICE, { auth: { persistSession: false } });
  const origen = await autorizado(req, admin);
  if (!origen) return json({ error: "No autorizado." }, 403);

  const { data: registro } = await admin.from("respaldos_base").insert({ origen }).select("id").single();
  const terminar = (campos: Record<string, unknown>) =>
    registro ? admin.from("respaldos_base").update({ fin: new Date().toISOString(), ...campos }).eq("id", registro.id) : null;
  try {
    const hoy = fechaLima(new Date());
    const datos: Record<string, unknown[]> = {};
    const filas: Record<string, number> = {};
    for (const [tabla, orden] of TABLAS) {
      try {
        datos[tabla] = await leerTabla(admin, tabla, orden);
        filas[tabla] = datos[tabla].length;
      } catch (e) {
        // Una tabla que todavía no existe no frena el respaldo del resto.
        if (/does not exist|schema cache/i.test(String(e))) continue;
        throw e;
      }
    }
    const contenido = JSON.stringify({ proyecto: "moral-y-disciplina", creado: new Date().toISOString(), fecha_lima: hoy, filas, datos });
    const comprimido = await new Response(new Blob([contenido]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
    const token = await accessToken(admin);
    const carpeta = await crearCarpeta(CARPETA, await carpetaRaiz(admin, token), token);
    const nombre = nombreRespaldo(hoy);
    const subido = await subirNuevo(nombre, carpeta, new Blob([comprimido], { type: "application/gzip" }), token);
    if (!subido.id) throw new Error("Drive no devolvió el archivo subido.");
    for (const viejo of sobrantes(await listarCarpeta(carpeta, token))) await aPapelera(viejo.id, token);
    await terminar({ ok: true, archivo: nombre, drive_file_id: subido.id, bytes: comprimido.size, filas });
    return json({ ok: true, archivo: nombre, bytes: comprimido.size, filas });
  } catch (error) {
    console.error(error);
    const mensaje = error instanceof Error ? error.message.slice(0, 500) : "Error en el respaldo.";
    await terminar({ ok: false, error: mensaje });
    return json({ error: mensaje }, 500);
  }
});
