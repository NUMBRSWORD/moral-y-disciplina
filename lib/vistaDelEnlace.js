// Enlace directo a una pestaña de la página, por ejemplo …/moral-y-disciplina/#cuentas
// (lo usan los avisos del bot de Telegram). Devuelve la pestaña si existe y la persona
// puede verla; si no, null y la página abre el inicio de siempre. Lo que Supabase deja
// en el enlace al volver de entrar con Google (#access_token=…) no es una pestaña.
export function vistaDelEnlace(hash, disponibles = []) {
  const nombre = String(hash ?? "").replace(/^#\/?/, "").trim().toLowerCase();
  if (!/^[a-z]+$/.test(nombre)) return null;
  return disponibles.includes(nombre) ? nombre : null;
}

// Enlace directo a un caso, …/#caso-<id>: lo llevan las notificaciones del celular, que
// antes solo abrían el inicio. Si la persona no puede ver ese caso, la base no se lo da.
export function casoDelEnlace(hash) {
  return /^#caso-([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(String(hash ?? "").trim())?.[1].toLowerCase() || null;
}
