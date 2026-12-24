// Ubica en el padrón (Efectivos) al investigado de una nota. Funciones puras.
//
// El CIP identifica a la persona en la Orden de Sanción: equivocarse de CIP es
// sancionar a otro. Antes bastaba con que coincidieran DOS palabras cualesquiera del
// nombre (un apellido y el primer nombre, por ejemplo) y se tomaba al primero de la
// lista. Aquí siempre tiene que quedar una sola persona posible: si hay dos, no se
// adivina.

import { tokens, claveNombre, nombreCompletoVisible, splitApellidosNombres } from "./utils.js";
import { apellidosParecidos, distancia } from "./nombresNota.js";

const unico = (lista) => (lista.length === 1 ? lista[0] : null);

// El padrón escribe "APELLIDOS,NOMBRES" en unos y "APELLIDOS NOMBRES" en otros. Sin
// coma no se sabe dónde terminan los apellidos, así que se prueba con los de la nota:
// se juntan palabras del padrón hasta igualarlos. Así sirven los compuestos ("DE LA
// CRUZ") y los que un PDF pegó ("ESPINARCALLAHUA"). Devuelve los nombres que le quedan
// al efectivo, o null si sus apellidos no son esos.
function nombresSiSonSusApellidos(ef, apellidos, iguales) {
  const texto = String(ef?.apellidos_nombres || "");
  const coma = texto.indexOf(",");
  if (coma >= 0) return iguales(claveNombre(texto.slice(0, coma)), claveNombre(apellidos)) ? tokens(texto.slice(coma + 1)) : null;
  const palabras = tokens(texto);
  const enLaNota = tokens(apellidos).length;
  for (let i = 1; i < palabras.length; i++) {
    // Un solo apellido ("PEREZ") no basta para reconocer a nadie.
    if (Math.max(i, enLaNota) < 2) continue;
    if (iguales(claveNombre(palabras.slice(0, i).join(" ")), claveNombre(apellidos))) return palabras.slice(i);
  }
  return null;
}

// Dos nombres que son el mismo con un error al escribirlo: una letra de diferencia
// ("CHRISTIAN" / "CRISTIAN") o las mismas letras en otro orden ("JHON" / "JOHN").
// "MARIO" y "MARIA" también difieren en una letra y son dos personas.
function nombreParecido(a, b) {
  if (a === b) return true;
  const ordenadas = (s) => [...s].sort().join("");
  if (Math.min(a.length, b.length) >= 4 && ordenadas(a) === ordenadas(b)) return true;
  if (Math.min(a.length, b.length) < 5 || distancia(a, b, 1) > 1) return false;
  const sinGenero = (s) => s.replace(/[AO]$/, "");
  return !(sinGenero(a) === sinGenero(b) && a.endsWith("A") !== b.endsWith("A"));
}

// Las iniciales sueltas ("Marcos R.P") no dicen nada de la persona.
const nombresLargos = (nota) => tokens(nota?.nombres).filter((t) => t.length > 1);

/**
 * { efectivo, parecido } o null. `parecido` avisa de que el nombre no está escrito
 * igual en la nota y en el padrón: sirve para completar el CIP, pero hay que mirarlo.
 */
export function ubicarInvestigado(nota, efectivos) {
  const lista = efectivos || [];
  const nombres = nombresLargos(nota);
  if (!nombres.length || !claveNombre(nota?.apellidos)) return null;

  const mismos = lista
    .map((efectivo) => ({ efectivo, suyos: nombresSiSonSusApellidos(efectivo, nota.apellidos, (a, b) => a === b) }))
    .filter((c) => c.suyos);
  const exactos = mismos.filter((c) => nombres.every((t) => c.suyos.includes(t)));
  if (exactos.length) {
    const completo = tokens(nota.nombres).join(" ");
    const elegido = unico(exactos) || unico(exactos.filter((c) => c.suyos.join(" ") === completo));
    return elegido ? { efectivo: elegido.efectivo, parecido: false } : null;
  }

  const conError = mismos.filter((c) => c.suyos.some((s) => nombreParecido(s, nombres[0])));
  if (conError.length) return conError.length === 1 ? { efectivo: conError[0].efectivo, parecido: true } : null;

  // Apellidos y nombres escritos en el casillero del otro.
  const enOrden = (s) => tokens(s).sort().join(" ");
  const todo = `${nota.apellidos} ${nota.nombres}`;
  if (tokens(todo).length >= 3) {
    const cruzados = lista.filter((ef) => enOrden(ef.apellidos_nombres) === enOrden(todo));
    if (cruzados.length) return cruzados.length === 1 ? { efectivo: cruzados[0], parecido: true } : null;
  }

  // Un apellido con una letra mal, y el mismo primer nombre.
  const casi = unico(lista.filter((ef) => {
    const suyos = nombresSiSonSusApellidos(ef, nota.apellidos, apellidosParecidos);
    return suyos && suyos[0] === nombres[0];
  }));
  return casi ? { efectivo: casi, parecido: true } : null;
}

/**
 * Lo que hay que mirar antes de firmar porque la nota y el padrón no escriben igual a
 * la persona; "" si coinciden o si no se le ubica. El documento sale con el nombre de
 * la nota y el CIP del padrón: si no cuadran, la notificación se puede observar.
 */
export function avisoDelPadron(nota, efectivos) {
  const cip = String(nota?.investigado_cip ?? "").trim();
  const porCip = cip ? (efectivos || []).find((ef) => String(ef.cip ?? "").trim() === cip) : null;
  const hallado = ubicarInvestigado(nota, porCip ? [porCip] : cip ? [] : efectivos);
  const enPadron = (ef) => String(ef.apellidos_nombres || "").replace(/\s*,\s*/, ", ").trim().toUpperCase();
  if (porCip && !hallado) {
    return `El CIP ${cip} de esta nota es de «${enPadron(porCip)}» en Efectivos, no de ${nombreCompletoVisible(nota.apellidos, nota.nombres)}. Corrija el CIP antes de generar documentos.`;
  }
  if (!hallado?.parecido) return "";
  return `En Efectivos figura como «${enPadron(hallado.efectivo)}» y en la nota está «${`${nota.apellidos || ""}, ${nota.nombres || ""}`.toUpperCase()}». Compruebe cómo se escribe antes de firmar.`;
}

/** Por qué ese CIP o ese DNI no pueden ir en un documento; "" si están completos. */
export function problemaDeFicha(ef) {
  if (!/^\d{6,8}$/.test(ef?.cip || "")) return "El CIP debe tener entre 6 y 8 números.";
  if (!/^\d{8}$/.test(ef?.dni || "")) return "El DNI debe tener 8 números.";
  return "";
}

/**
 * Los datos escritos en Efectivos, listos para guardar: { ficha, problema }. `id` es el de
 * la persona que se corrige; sin él, es una nueva. En mayúsculas como el resto del padrón,
 * porque de ahí salen a los documentos.
 */
export function fichaDeEfectivo(datos, efectivos, id = null) {
  const limpio = (texto) => String(texto ?? "").trim().replace(/\s+/g, " ").toUpperCase();
  const ficha = {
    grado: limpio(datos.grado),
    cip: limpio(datos.cip),
    dni: limpio(datos.dni),
    apellidos_nombres: limpio(datos.apellidos_nombres).replace(/\s*,\s*/, ", "),
  };
  const deOtro = (campo) => (efectivos || []).find((ef) => ef.id !== id && String(ef[campo] ?? "").trim() === ficha[campo]);
  const repetido = deOtro("cip") || deOtro("dni");
  let problema = problemaDeFicha(ficha);
  if (!ficha.grado || tokens(ficha.apellidos_nombres).length < 2) problema = "Escriba el grado y los apellidos y nombres completos.";
  else if (!problema && repetido) {
    problema = `Ese ${repetido.cip === ficha.cip ? "CIP" : "DNI"} ya es de ${repetido.grado || ""} ${repetido.apellidos_nombres || ""} en Efectivos.`.replace(/\s+/g, " ");
  }
  return { ficha, problema };
}

/**
 * Lo que el caso toma del padrón cuando se corrige a quién pertenece: nombre, CIP y DNI
 * juntos, para que nunca queden los de dos personas mezclados. El grado no: puede haber
 * ascendido después de la falta. null si ese CIP no está en Efectivos.
 */
export function datosDelPadron(cip, efectivos) {
  const buscado = String(cip ?? "").trim();
  const ef = buscado ? (efectivos || []).find((e) => String(e.cip ?? "").trim() === buscado) : null;
  if (!ef) return null;
  return { ...splitApellidosNombres(ef.apellidos_nombres), investigado_cip: buscado, investigado_dni: String(ef.dni ?? "").trim() || null };
}
