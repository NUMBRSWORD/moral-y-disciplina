const funciones = new Set([
  "analizar-descargo-sancion",
  "asistente-md",
  "asistente-normativa",
  "extraer-nota-informativa",
  "extraer-texto-vision",
  "generar-resumen-casos",
  "redactar-analisis",
  "redactar-hecho-imputacion",
  "revisar-documento-ia",
  "sugerir-codigo-infraccion"
]);
// avisos (opcional): alEmpezar(nombre) / alTerminar(nombre) para mostrar en pantalla que la IA está
// trabajando; un fallo en el aviso nunca afecta a la consulta.
export function transporteIA(urlProyecto, avisos = {}) {
  const avisar = (cual, nombre) => { try { avisos[cual]?.(nombre); } catch { /* solo es un aviso */ } };
  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    const nombre = url.pathname.split('/').pop();
    if (url.origin !== urlProyecto || url.pathname !== '/functions/v1/' + nombre || !funciones.has(nombre)) {
      return fetch(input, init);
    }
    const local = ['localhost','127.0.0.1'].includes(location.hostname);
    const destino = local ? location.origin + '/ia/' + nombre : urlProyecto + '/functions/v1/ia-oficina/' + nombre;
    avisar('alEmpezar', nombre);
    try {
      const solicitud = new Request(input, init);
      return await fetch(destino, {method:solicitud.method, headers:solicitud.headers, body:await solicitud.arrayBuffer(),
        signal:solicitud.signal, redirect:"error", credentials:"omit", cache:"no-store"});
    } finally { avisar('alTerminar', nombre); }
  };
}
