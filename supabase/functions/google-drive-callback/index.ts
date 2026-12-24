import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") || "";
const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET") || "";
const CALLBACK_URL = `${SUPABASE_URL}/functions/v1/google-drive-callback`;
const HOME = "https://numbrsword.github.io/moral-y-disciplina/";

// Devuelve a la persona a la página con el resultado en el enlace; lib/respaldo.js dice qué
// significa cada uno. Antes se respondía con una página propia, pero Supabase entrega como
// texto el HTML de sus funciones: al conectar Drive se veía código en vez del aviso.
const volver = (resultado: "conectado" | "cancelado" | "configuracion" | "vencido" | "permiso" | "error") =>
  new Response(null, { status: 303, headers: { Location: `${HOME}#drive-${resultado}`, "Cache-Control": "no-store" } });

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const errorGoogle = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const estado = url.searchParams.get("state");
  if (errorGoogle) return volver("cancelado");
  if (!code || !estado || !SUPABASE_URL || !SERVICE || !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return volver("configuracion");
  }
  try {
    const admin = createClient(SUPABASE_URL, SERVICE);
    const { data: solicitud, error: solicitudError } = await admin
      .from("google_drive_oauth_estados").select("estado, user_id, expira_at").eq("estado", estado).maybeSingle();
    if (solicitudError || !solicitud || new Date(solicitud.expira_at).getTime() < Date.now()) {
      return volver("vencido");
    }
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, redirect_uri: CALLBACK_URL, grant_type: "authorization_code" }),
    });
    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok || !tokens.refresh_token) {
      console.error("google-drive-callback: Google no entregó un permiso permanente:", tokens.error || "sin refresh_token");
      return volver("permiso");
    }
    // El permiso «drive.file» no deja leer el perfil de Google (la cuenta quedaba en blanco),
    // pero Drive sí dice de quién es.
    const sobre = await fetch("https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)", { headers: { Authorization: `Bearer ${tokens.access_token}` } });
    const cuenta = sobre.ok ? (await sobre.json()).user?.emailAddress : null;
    const { error: guardarError } = await admin.from("google_drive_conexion").upsert({
      id: true,
      cuenta_google: typeof cuenta === "string" ? cuenta : null,
      refresh_token: tokens.refresh_token,
      access_token: tokens.access_token,
      access_token_expira_at: new Date(Date.now() + Number(tokens.expires_in || 3600) * 1000).toISOString(),
      conectado_por: solicitud.user_id,
      conectado_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    if (guardarError) throw guardarError;
    await admin.from("google_drive_oauth_estados").delete().eq("estado", estado);
    return volver("conectado");
  } catch (error) {
    console.error(error);
    return volver("error");
  }
});
