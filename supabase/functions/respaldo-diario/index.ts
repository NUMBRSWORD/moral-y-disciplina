// Respaldo diario de la base de datos en Google Drive.
// Lo llama pg_cron cada madrugada (03:00, hora de Lima) con un secreto guardado
// en Vault, o el administrador con el botón «Respaldar ahora» de Recepción.
// Copia las tablas de casos a un JSON comprimido en la carpeta «Respaldos de la
// base de datos» del Drive conectado y guarda los últimos 60.
// Con { descargar: true } entrega esa misma copia al administrador, para guardarla en su
// computadora: sirve aunque Drive no esté conectado o Google no responda.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { aPapelera, accessToken, carpetaRaiz, crearCarpeta, driveConfigurado, listarCarpeta, subirNuevo } from "../_shared/drive.ts";
import { hoyLima } from "../_shared/fechas.mjs";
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
    let consulta = admin.from(tabla).select("*");
    for (const columna of orden.split(",")) consulta = consulta.order(columna);
    const { data, error } = await consulta.range(desde, desde + 999);
    if (error) throw new Error(`${tabla}: ${error.message}`);
    filas.push(...data);
    if (data.length < 1000) return filas;
  }
}

// Las tablas en un JSON comprimido, con cuántas filas trae cada una.
// deno-lint-ignore no-explicit-any
async function armarCopia(admin: any, hoy: string) {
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
  return { comprimido, filas };
}

// La copia lleva los datos personales de todos: además de ser administrador hay que haber
// entrado con el Token Digital, y queda anotado en el Historial quién se la llevó.
// deno-lint-ignore no-explicit-any
async function entregarCopia(req: Request, admin: any) {
  const authorization = req.headers.get("authorization") || "";
  const cliente = createClient(URL_SB, ANON, { global: { headers: { Authorization: authorization } } });
  const [{ data: conToken }, { data: sesion }] = await Promise.all([
    cliente.rpc("tiene_mfa_verificada"), cliente.auth.getUser(authorization.replace(/^Bearer\s+/i, "")),
  ]);
  if (conToken !== true || !sesion?.user) return json({ error: "Para descargar la copia, entre con su Token Digital (cierre sesión y vuelva a entrar)." }, 403);
  const { comprimido } = await armarCopia(admin, hoyLima());
  const { error } = await admin.from("audit_log").insert({
    table_name: "respaldos_base", action: "INSERT", changed_by: sesion.user.id, changed_by_email: sesion.user.email,
    new_data: { evento: "copia_descargada", bytes: comprimido.size },
  });
  if (error) throw new Error(`No se pudo anotar la descarga en el Historial: ${error.message}`);
  return new Response(comprimido, { headers: { ...cors, "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
  if (!URL_SB || !SERVICE || !ANON) return json({ error: "Falta configurar Supabase." }, 503);
  const admin = createClient(URL_SB, SERVICE, { auth: { persistSession: false } });
  const origen = await autorizado(req, admin);
  if (!origen) return json({ error: "No autorizado." }, 403);

  const pedido = await req.json().catch(() => null);
  if (pedido?.descargar === true) {
    if (origen !== "manual") return json({ error: "No autorizado." }, 403);
    try {
      return await entregarCopia(req, admin);
    } catch (error) {
      console.error(error);
      return json({ error: error instanceof Error ? error.message.slice(0, 500) : "No se pudo preparar la copia." }, 500);
    }
  }
  if (!driveConfigurado()) return json({ error: "Falta configurar Google Drive." }, 503);

  const { data: registro } = await admin.from("respaldos_base").insert({ origen }).select("id").single();
  const terminar = (campos: Record<string, unknown>) =>
    registro ? admin.from("respaldos_base").update({ fin: new Date().toISOString(), ...campos }).eq("id", registro.id) : null;
  try {
    const hoy = hoyLima();
    const { comprimido, filas } = await armarCopia(admin, hoy);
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
