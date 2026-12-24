// Acceso a la cuenta de Google Drive conectada desde Recepción (tabla
// google_drive_conexion). Lo usan respaldo-diario y respaldar-expediente-drive.
// deno-lint-ignore-file no-explicit-any
const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") || "";
const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET") || "";
export const RAIZ_NOMBRE = "Expedientes cerrados - CPNP Ventanilla (Moral y Disciplina)";

export const driveConfigurado = () => !!GOOGLE_CLIENT_ID && !!GOOGLE_CLIENT_SECRET;
const escq = (v: string) => v.replaceAll("\\", "\\\\").replaceAll("'", "\\'");

export async function accessToken(admin: any): Promise<string> {
  const { data: conexion, error } = await admin.from("google_drive_conexion")
    .select("refresh_token, access_token, access_token_expira_at").eq("id", true).maybeSingle();
  if (error || !conexion?.refresh_token) throw new Error("Drive aún no está conectado. Conéctelo desde Recepción.");
  const vence = conexion.access_token_expira_at ? new Date(conexion.access_token_expira_at).getTime() : 0;
  if (conexion.access_token && vence > Date.now() + 60_000) return conexion.access_token as string;
  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, refresh_token: conexion.refresh_token as string, grant_type: "refresh_token" }),
  });
  const token = await resp.json().catch(() => ({}));
  if (!resp.ok || !token.access_token) {
    // Un fallo pasajero de Google no obliga a conectar de nuevo; un permiso retirado, sí.
    if (resp.status >= 500) throw new Error(`Google no respondió bien (${resp.status}). Se intentará de nuevo.`);
    throw new Error(`Google rechazó la autorización guardada${token.error ? ` (${token.error})` : ""}. Vuelva a conectar Drive.`);
  }
  await admin.from("google_drive_conexion").update({
    access_token: token.access_token,
    access_token_expira_at: new Date(Date.now() + Number(token.expires_in || 3600) * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("id", true);
  return token.access_token;
}

export async function driveFetch(url: string, token: string, init: RequestInit = {}) {
  const resp = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers || {}) } });
  if (!resp.ok) throw new Error(`Google Drive respondió ${resp.status}: ${(await resp.text()).slice(0, 300)}`);
  return resp;
}

export async function crearCarpeta(name: string, parentId: string | null, token: string): Promise<string> {
  if (parentId) {
    const q = `name = '${escq(name)}' and '${parentId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const busca = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=1`, token);
    const existe = await busca.json();
    if (existe.files?.[0]?.id) return existe.files[0].id;
  }
  const cuerpo: Record<string, unknown> = { name, mimeType: "application/vnd.google-apps.folder" };
  if (parentId) cuerpo.parents = [parentId];
  const crea = await driveFetch("https://www.googleapis.com/drive/v3/files?fields=id", token, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo),
  });
  const folder = await crea.json();
  if (!folder.id) throw new Error("No se pudo crear la carpeta en Drive.");
  return folder.id;
}

export async function carpetaRaiz(admin: any, token: string): Promise<string> {
  const { data: conexion } = await admin.from("google_drive_conexion").select("carpeta_raiz_id").eq("id", true).maybeSingle();
  if (conexion?.carpeta_raiz_id) {
    // Si se conectó otra cuenta o la carpeta se borró, la guardada ya no sirve: se crea otra.
    const guardada = await fetch(`https://www.googleapis.com/drive/v3/files/${conexion.carpeta_raiz_id}?fields=trashed`, { headers: { Authorization: `Bearer ${token}` } });
    const perdida = guardada.status === 404 || (guardada.ok && (await guardada.json()).trashed === true);
    if (!perdida) return conexion.carpeta_raiz_id as string;
  }
  const id = await crearCarpeta(RAIZ_NOMBRE, null, token);
  await admin.from("google_drive_conexion").update({ carpeta_raiz_id: id, updated_at: new Date().toISOString() }).eq("id", true);
  return id;
}

export async function subirNuevo(name: string, parent: string, blob: Blob, token: string) {
  const boundary = `pnp-${crypto.randomUUID()}`;
  const metadata = JSON.stringify({ name, parents: [parent] });
  const payload = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
    `--${boundary}\r\nContent-Type: ${blob.type || "application/octet-stream"}\r\n\r\n`, blob,
    `\r\n--${boundary}--`,
  ], { type: `multipart/related; boundary=${boundary}` });
  const crea = await driveFetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink", token, {
    method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body: payload,
  });
  return crea.json();
}

// Archivos de una carpeta, del más nuevo al más viejo.
export async function listarCarpeta(parent: string, token: string): Promise<{ id: string; name: string }[]> {
  const q = `'${parent}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`;
  const r = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&orderBy=createdTime desc&fields=files(id,name)&pageSize=1000`, token);
  return (await r.json()).files || [];
}

// A la papelera de Drive (se puede recuperar 30 días), no borrado definitivo.
export async function aPapelera(fileId: string, token: string) {
  await driveFetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, token, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trashed: true }),
  });
}
