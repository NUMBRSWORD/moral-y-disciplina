// Supabase de mentira para la previsualización (scripts/preview-audit.mjs): datos inventados,
// sin internet. Lo que se guarda queda en la memoria de la pestaña y se pierde al recargar, así
// se prueban de verdad los formularios. Las funciones con IA o Drive fallan a propósito.
//
// Rechaza lo mismo que rechazaría el servicio real: columnas que no existen, datos obligatorios
// sin llenar y nombres de archivo que Storage no admite.
const session = { access_token: "ficticio", user: { id: "qa", email: "123456@moralydisciplina.local" } };

const personas = Array.from({ length: 9 }, (_, i) => ({ id: `persona-${i}`, cip: `90000${i}`, dni: `9900000${i}`,
  grado: "S1", apellidos_nombres: `DEMOSTRACIÓN DE APELLIDO EXTENSO, PERSONA ${i + 1}` }));
const notas = personas.map((p, i) => ({
  id: `00000000-0000-4000-8000-00000000000${i}`, grado: "S1", apellidos: "DEMOSTRACIÓN DE APELLIDO EXTENSO", nombres: `PERSONA ${i + 1}`,
  numero_nota_falta: `20260930000${i}`, fecha_falta: `2026-09-${10 + i}`, hora_falta: "08:00",
  codigo_infraccion: i % 2 ? "L21" : "L24", oficial_constato: "CAP MUESTRA INVENTADA Oficial", oficial_constato_cip: "123456",
  investigado_cip: p.cip,
  fecha_reincorporacion: i > 1 ? "2026-09-20" : null, hora_reincorporacion: "08:00",
  imputacion_generada_at: i > 3 ? "2026-09-21T12:00:00Z" : null,
  fecha_descargo: i > 5 ? "2026-09-23" : null,
  orden_sancion_generada_at: i > 6 ? "2026-09-24T12:00:00Z" : null, sancion_dias: 3,
  orden_notificada_at: i > 7 ? "2026-09-25T12:00:00Z" : null,
  archivo_orden_notificacion_path: i > 7 ? "qa/firmado.pdf" : null,
}));

// Para ver otras pantallas con datos inventados: en la consola, sessionStorage.qaTablas =
// JSON.stringify({ respaldos_base: […] }) o sessionStorage.qaRpc = JSON.stringify({ nombre: … }), y recargar.
const extra = (clave) => JSON.parse(globalThis.sessionStorage?.getItem(clave) || "{}");
const respuestas = extra("qaRpc");
const tablas = {
  profiles: [{ id: "qa", role: "admin", estado: "aprobado", email: session.user.email }],
  notas_informativas: notas,
  efectivos: [...personas, { id: "persona-oficial", cip: "123456", dni: "99000099", grado: "CAP", apellidos_nombres: "MUESTRA INVENTADA, OFICIAL" }],
  // Una política ya firmada por la cuenta ficticia, para pasar la pantalla de políticas.
  documentos_institucionales: [{ id: "politica-qa", version: 1, titulo: "Política de demostración",
    contenido: "Texto inventado de la política.", created_at: "2026-09-01T12:00:00Z" }],
  firmas_documentos: [{ documento_id: "politica-qa", documento_version: 1, firmante_id: "qa",
    firmante_nombre: "USUARIO DE DEMOSTRACIÓN", firmante_cargo: "Administrador", firmado_at: "2026-09-02T12:00:00Z" }],
  ...extra("qaTablas"),
};
const filasDe = (tabla) => (tablas[tabla] ||= []);

// Columnas de las tablas donde escribe la página («!» = obligatoria y sin valor por defecto).
const COLUMNAS = Object.fromEntries(Object.entries({
  notas_informativas: "id grado! nombres! apellidos! fecha_falta! numero_nota_falta! fecha_reincorporacion numero_nota_reincorporacion codigo_infraccion! archivo_nota_path archivo_nota_nombre created_by created_at updated_at archivo_reincorporacion_path archivo_reincorporacion_nombre oficial_constato hora_falta hora_reincorporacion imputacion_generada_at fecha_descargo numero_descargo archivo_descargo_path archivo_descargo_nombre sancion_tipo sancion_dias sancion_analisis sancion_descargo_resumen orden_sancion_generada_at oficial_constato_cip reincorporacion_observacion orden_notificada_at archivo_orden_notificacion_path archivo_orden_notificacion_nombre investigado_cip investigado_dni puesto_rol seguimiento_faltas archivo_leve_generada_at archivo_leve_motivo archivo_leve_resolucion_numero archivo_leve_notificada_at archivo_leve_notificacion_path archivo_leve_notificacion_nombre",
  expedientes: "id nota_id numero_oficio numero_ht archivo_expediente_path archivo_expediente_nombre created_by created_at dias_sancion",
  expedientes_remitidos: "id nota_id! investigado_nombre! investigado_cip fecha_falta! codigo_infraccion remitido_por! remitido_por_email remitido_por_cip remitido_at archivo_path! archivo_nombre! carpeta_archivo! estado observacion recibido_por recibido_at archivo_ht_path archivo_ht_nombre archivo_oficio_path archivo_oficio_nombre updated_at drive_expediente_file_id drive_expediente_url drive_ht_file_id drive_ht_url drive_oficio_file_id drive_oficio_url drive_sync_at drive_error",
  archivo_expedientes: "id nota_id! codigo! ubicacion folios! legajo_path! legajo_nombre legajo_sha256! observacion archivado_por archivado_at",
  roles_servicio: "id fecha! fecha_fin archivo_path! archivo_nombre texto_extraido subido_por created_at updated_at",
  efectivos: "id cip! dni! grado apellidos_nombres created_by created_at updated_at",
  directivas: "id titulo! numero_documento contenido! archivo_path archivo_nombre activa created_by created_at updated_at",
  documentos_generados: "id nota_id! tipo! archivo_path! archivo_nombre! generado_por generado_por_email generado_at",
  dias_no_laborables: "fecha! motivo! creado_por created_at",
}).map(([tabla, lista]) => [tabla, lista.split(" ")]));
const AL_CREAR = { notas_informativas: ["created_at"], expedientes: ["created_at"], expedientes_remitidos: ["remitido_at", "updated_at"],
  archivo_expedientes: ["archivado_at"], roles_servicio: ["created_at", "updated_at"], efectivos: ["created_at"],
  directivas: ["created_at", "updated_at"], documentos_generados: ["generado_at"], dias_no_laborables: ["created_at"] };

const fallo = (message, code = "QA") => Object.assign(new Error(message), { code });
function comprobar(tabla, fila, creando) {
  const columnas = COLUMNAS[tabla];
  if (!columnas) throw fallo(`La tabla «${tabla}» no admite cambios en la previsualización.`);
  const nombres = columnas.map((c) => c.replace("!", ""));
  const desconocida = Object.keys(fila).find((c) => !nombres.includes(c));
  if (desconocida) throw fallo(`Could not find the '${desconocida}' column of '${tabla}' in the schema cache`, "PGRST204");
  const obligatorias = columnas.filter((c) => c.endsWith("!")).map((c) => c.slice(0, -1));
  const vacia = obligatorias.find((c) => (creando || c in fila) && fila[c] == null);
  if (vacia) throw fallo(`null value in column "${vacia}" of relation "${tabla}" violates not-null constraint`, "23502");
}

function crear(tabla, fila) {
  comprobar(tabla, fila, true);
  const ahora = new Date().toISOString();
  const nueva = { id: crypto.randomUUID(), ...Object.fromEntries((AL_CREAR[tabla] || []).map((c) => [c, ahora])), ...fila };
  filasDe(tabla).push(nueva);
  return nueva;
}
function cambiar(tabla, filas, valores) {
  comprobar(tabla, valores, false);
  for (const fila of filas) Object.assign(fila, valores);
  return filas;
}

// Copias, como las que devuelve el servicio real: cambiar una no cambia lo guardado.
const entregar = (tabla, filas) => filas.map((f) => structuredClone(tabla !== "notas_informativas" ? f
  : { seguimiento_faltas: [], ...f, expedientes: filasDe("expedientes").filter((e) => e.nota_id === f.id) }));

function consulta(tabla) {
  const filtros = [];
  const criterios = [];
  let accion = () => filas();
  let desde = 0, hasta = Infinity, una = null;
  const filas = () => filasDe(tabla).filter((f) => filtros.every((pasa) => pasa(f)));
  const texto = (v) => String(v ?? "");
  const filtrar = (pasa) => { filtros.push(pasa); return q; };
  const q = {
    select: () => q,
    insert(valores) { accion = () => [].concat(valores).map((v) => crear(tabla, v)); return q; },
    update(valores) { accion = () => cambiar(tabla, filas(), valores); return q; },
    upsert(valores, { onConflict = "id" } = {}) {
      const claves = onConflict.split(",");
      accion = () => [].concat(valores).map((v) => {
        const previa = filasDe(tabla).find((f) => claves.every((c) => f[c] === v[c]));
        return previa ? cambiar(tabla, [previa], v)[0] : crear(tabla, v);
      });
      return q;
    },
    delete() { accion = () => { const fuera = filas(); tablas[tabla] = filasDe(tabla).filter((f) => !fuera.includes(f)); return fuera; }; return q; },
    eq: (k, v) => filtrar((f) => f[k] === v || (tabla === "profiles" && k === "id")),
    neq: (k, v) => filtrar((f) => f[k] !== v),
    in: (k, vs) => filtrar((f) => vs.includes(f[k])),
    is: (k, v) => filtrar((f) => (f[k] ?? null) === v),
    not: (k, _op, v) => filtrar((f) => (f[k] ?? null) !== v),
    gte: (k, v) => filtrar((f) => texto(f[k]) >= texto(v)),
    gt: (k, v) => filtrar((f) => texto(f[k]) > texto(v)),
    or: (expr) => { const opciones = expr.split(",").map((c) => c.split(".eq.")); return filtrar((f) => opciones.some(([k, v]) => texto(f[k]) === v)); },
    order(k, { ascending = true } = {}) { criterios.push([k, ascending ? 1 : -1]); return q; },
    limit(n) { hasta = desde + n; return q; },
    range(a, b) { desde = a; hasta = b + 1; return q; },
    single() { una = "obligatoria"; return q; },
    maybeSingle() { una = "opcional"; return q; },
    then(ok, mal) {
      return Promise.resolve().then(() => {
        const orden = (a, b) => criterios.reduce((r, [k, s]) => r || s * texto(a[k]).localeCompare(texto(b[k])), 0);
        const data = entregar(tabla, accion()).sort(orden).slice(desde, hasta);
        if (!una) return { data, error: null };
        if (una === "obligatoria" && data.length !== 1) throw fallo("Cannot coerce the result to a single JSON object", "PGRST116");
        return { data: data[0] || null, error: null };
      }).catch((error) => ({ data: null, error })).then(ok, mal);
    },
  };
  return q;
}

const mediodia = (fecha) => `${fecha}T12:00:00.000Z`;
function guardarEnNota(id, valores) {
  const nota = filasDe("notas_informativas").find((n) => n.id === id);
  if (!nota) throw fallo("No autorizado para modificar esta nota.", "P0001");
  cambiar("notas_informativas", [nota], valores);
  return null;
}
const funciones = {
  necesita_cambiar_clave: () => false,
  exigir_cambio_si_clave_inicial: () => false,
  cip_actual: () => "123456",
  esta_aprobado: () => true,
  tiene_mfa_verificada: () => true,
  es_admin: () => filasDe("profiles")[0].role === "admin",
  registrar_notificacion_imputacion: (p) => guardarEnNota(p.p_nota_id, { imputacion_generada_at: mediodia(p.p_fecha) }),
  registrar_descargo: (p) => guardarEnNota(p.p_nota_id, { fecha_descargo: p.p_fecha, numero_descargo: p.p_numero || null,
    ...(p.p_archivo_path && { archivo_descargo_path: p.p_archivo_path, archivo_descargo_nombre: p.p_archivo_nombre }) }),
  quitar_descargo: (p) => guardarEnNota(p.p_nota_id, { fecha_descargo: null, numero_descargo: null, archivo_descargo_path: null,
    archivo_descargo_nombre: null, sancion_descargo_resumen: null, sancion_analisis: null }),
  registrar_sancion: (p) => guardarEnNota(p.p_nota_id, { sancion_tipo: p.p_tipo, sancion_dias: p.p_dias, sancion_analisis: p.p_analisis,
    sancion_descargo_resumen: p.p_descargo_resumen, orden_sancion_generada_at: new Date().toISOString() }),
  registrar_notificacion_orden: (p) => guardarEnNota(p.p_nota_id, { orden_notificada_at: mediodia(p.p_fecha),
    archivo_orden_notificacion_path: p.p_archivo_path, archivo_orden_notificacion_nombre: p.p_archivo_nombre }),
  reservar_resolucion_archivo_leve(p) {
    const nota = filasDe("notas_informativas").find((n) => n.id === p.p_nota_id);
    if (!nota.archivo_leve_resolucion_numero) guardarEnNota(nota.id, { archivo_leve_resolucion_numero: "N° 001-2026-DEMOSTRACIÓN" });
    return nota.archivo_leve_resolucion_numero;
  },
  registrar_archivo_leve: (p) => guardarEnNota(p.p_nota_id, { archivo_leve_motivo: p.p_motivo, archivo_leve_generada_at: new Date().toISOString() }),
  registrar_notificacion_archivo: (p) => guardarEnNota(p.p_nota_id, { archivo_leve_notificada_at: mediodia(p.p_fecha),
    archivo_leve_notificacion_path: p.p_archivo_path, archivo_leve_notificacion_nombre: p.p_archivo_nombre }),
  presentar_apelacion_expediente(p) {
    const fila = { nota_id: p.p_nota_id, fecha_notificacion: p.p_fecha_notificacion, archivo_path: p.p_archivo_path,
      archivo_nombre: p.p_archivo_nombre, presentada_at: new Date().toISOString() };
    filasDe("apelaciones_expediente").push(fila);
    return fila;
  },
  registrar_error_app: () => null,
};

// Los nombres que Storage acepta: sin tildes, eñes, «°» ni otros signos.
const RUTA_VALIDA = /^[\w/!\-.*'() &$@=;:+,?]+$/;
const archivos = new Map();
const deposito = (bucket) => {
  const buscar = (ruta) => archivos.get(`${bucket}/${ruta}`);
  const noEsta = { data: null, error: { message: "Object not found (datos ficticios)" } };
  return {
    async upload(ruta, archivo, { upsert = false } = {}) {
      if (!RUTA_VALIDA.test(ruta)) return { data: null, error: { message: `Invalid key: ${ruta}` } };
      if (buscar(ruta) && !upsert) return { data: null, error: { message: "The resource already exists" } };
      archivos.set(`${bucket}/${ruta}`, archivo);
      return { data: { path: ruta }, error: null };
    },
    download: async (ruta) => (buscar(ruta) ? { data: buscar(ruta), error: null } : noEsta),
    createSignedUrl: async (ruta) => (buscar(ruta) ? { data: { signedUrl: URL.createObjectURL(buscar(ruta)) }, error: null } : noEsta),
    async remove(rutas) { for (const ruta of rutas) archivos.delete(`${bucket}/${ruta}`); return { data: [], error: null }; },
  };
};

// Para mirar desde la consola qué se guardó: qaDatos.tablas y qaDatos.archivos. Para probar
// lo que usa IA, una respuesta inventada: qaDatos.ia["revisar-documento-ia"] = (cuerpo) => ({…}).
const testigo = { cip: "654321", dni: "99000098", grado: "S2", apellidos_nombres: "EJEMPLO FICTICIO TESTIGO DE SIEMPRE" };
globalThis.qaDatos = { tablas, archivos, ia: { "testigo-acta": () => ({ testigo }) } };

export function createClient() {
  const factor = { id: "token-qa", factor_type: "totp", status: "verified" };
  return {
    auth: {
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      getSession: async () => ({ data: { session } }),
      mfa: {
        getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: "aal2", nextLevel: "aal2" } }),
        listFactors: async () => ({ data: { all: [factor], totp: [factor] }, error: null }),
      },
    },
    async rpc(nombre, parametros = {}) {
      if (nombre in respuestas) return { data: respuestas[nombre], error: null };
      if (!funciones[nombre]) return { data: null, error: { message: "RPC deshabilitada en QA" } };
      try { return { data: funciones[nombre](parametros), error: null }; } catch (error) { return { data: null, error }; }
    },
    from: consulta,
    functions: { invoke: async (nombre, { body } = {}) => (globalThis.qaDatos.ia[nombre]
      ? { data: await globalThis.qaDatos.ia[nombre](body), error: null }
      : { error: { message: "Funciones deshabilitadas en QA" } }) },
    storage: { from: deposito },
  };
}
