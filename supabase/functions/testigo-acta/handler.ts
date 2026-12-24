// Datos del testigo de las Actas de No Descargo, que es siempre el administrador.
//
// Su CIP y su DNI no pueden ir escritos en la página, porque es pública. Aquí se leen del padrón y se
// entregan solo a cuentas aprobadas, que son las que generan el acta. La página no puede leerlos por su
// cuenta: del padrón, un oficial solo ve su propia ficha.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { autorizar, corsHeaders } from "../_shared/acceso.ts";
import { cipDelPerfil } from "../_shared/casos.mjs";
import { elegirTestigo } from "./logica.mjs";

export async function atender(req: Request): Promise<Response> {
  const cors = corsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const rechazo = await autorizar(req, cors, true); // true: no usa la IA, así que no cuenta en su tope diario
  if (rechazo) return rechazo;
  try {
    const servidor = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const administradores = await servidor.from("profiles").select("email, cip")
      .eq("role", "admin").eq("estado", "aprobado").order("created_at");
    if (administradores.error) throw administradores.error;
    const cips = administradores.data.map(cipDelPerfil).filter(Boolean);
    const padron = await servidor.from("efectivos").select("grado, apellidos_nombres, cip, dni").in("cip", cips);
    if (padron.error) throw padron.error;
    return Response.json({ testigo: elegirTestigo(cips, padron.data) }, { headers: cors });
  } catch (error) {
    console.error("testigo-acta:", error);
    return Response.json({ error: "No se pudieron leer los datos del testigo. Intente de nuevo." }, { status: 503, headers: cors });
  }
}
