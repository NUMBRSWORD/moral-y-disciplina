import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fechaLima, avisoDeNota, avisoAdminPorRecibir, cipDelPerfil, tokenNoRegistrado, leerPaginas} from '../supabase/functions/avisos-android/logica.mjs';
import {esGrave} from '../supabase/functions/_shared/casos.mjs';
import {INFRACCIONES_GRAVES} from '../lib/informeAdministrativo.js';
const nota = {id:'qa', oficial_constato_cip:'qa', created_at:'2026-09-01T12:00:00Z'};
test('Un descargo NO equivale a recepción física', () => {
  assert.equal(avisoDeNota({...nota, fecha_descargo:'2026-09-27'}, '2026-09-28'), null);
});
test('Solo conformidad explícita genera documento recibido', () => {
  const recibida = {recibido_at:'2026-09-28T15:00:00Z', conformidad_verificada:true};
  assert.equal(avisoDeNota(nota,'2026-09-28',recibida).tipo,'documento_recibido');
  assert.equal(avisoDeNota(nota,'2026-09-28',{...recibida,conformidad_verificada:false}),null);
});
test('Fecha de Lima, sin desplazar los campos date', () => {
  assert.equal(fechaLima('2026-09-26T02:00:00Z'),'2026-09-25');
  assert.equal(fechaLima('2026-09-26'),'2026-09-26');
  assert.equal(fechaLima('invalida'),null);
});
test('Aviso de plazo usa día local y salta fin de semana', () => {
  const aviso=avisoDeNota({...nota,imputacion_generada_at:'2026-09-26T02:00:00Z'},'2026-09-25');
  assert.deepEqual(aviso,{tipo:'plazo_descargo',clave:'2026-09-28'});
});
test('No anuncia un caso futuro ni uno cerrado', () => {
  assert.equal(avisoDeNota({...nota,created_at:'2027-01-01'},'2026-09-28'),null);
  // Archivado: cerrado cuando se notificó la Resolución; hasta entonces es un paso pendiente.
  const archivada={...nota,archivo_leve_generada_at:'2026-09-28'};
  assert.equal(avisoDeNota({...archivada,archivo_leve_notificada_at:'2026-09-28'},'2026-09-28'),null);
  assert.equal(avisoDeNota(archivada,'2026-09-28').tipo,'pasos_pendientes');
  assert.equal(avisoDeNota({...nota,fecha_reincorporacion:'2026-09-02',orden_sancion_generada_at:'2026-09-05T15:00:00Z',orden_notificada_at:'2026-09-06T15:00:00Z'},'2026-09-28'),null);
});
test('El CIP sale del perfil o de la cuenta antigua: sin eso no le llegaba el aviso a nadie', () => {
  assert.equal(cipDelPerfil({cip:null,email:'123456@moralydisciplina.local'}),'123456');
  assert.equal(cipDelPerfil({cip:' 123456 ',email:'persona@example.com'}),'123456');
  assert.equal(cipDelPerfil({cip:null,email:'persona@example.com'}),'');
  assert.equal(cipDelPerfil({cip:null,email:'123456@moralydisciplina.local.example.com'}),'');
  assert.equal(cipDelPerfil({}),'');
  assert.equal(cipDelPerfil(null),'');
});
test('Las graves se remiten con Informe Administrativo: no se les reclama la Imputación', () => {
  for (const codigo of [...Object.keys(INFRACCIONES_GRAVES),'MG 32',' g39']) assert.equal(esGrave(codigo),true,codigo);
  for (const codigo of ['L21','L 24','',null,'G']) assert.equal(esGrave(codigo),false,String(codigo));
  const reincorporado={...nota,fecha_reincorporacion:'2026-09-04'};
  assert.equal(avisoDeNota({...reincorporado,codigo_infraccion:'L21'},'2026-09-28').tipo,'pasos_pendientes');
  assert.equal(avisoDeNota({...reincorporado,codigo_infraccion:'G39'},'2026-09-28'),null);
});
test('Un error de payload no borra dispositivos válidos', () => {
  assert.equal(tokenNoRegistrado({error:{status:'INVALID_ARGUMENT'}}),false);
  assert.equal(tokenNoRegistrado({error:{status:'NOT_FOUND'}}),false);
  assert.equal(tokenNoRegistrado({error:{details:[{'@type':'type.googleapis.com/google.firebase.fcm.v1.FcmError',errorCode:'UNREGISTERED'}]}}),true);
});
test('Lee más de 1000 filas y propaga errores de páginas intermedias',async()=>{
  const datos=Array.from({length:1205},(_,id)=>({id}));
  assert.equal((await leerPaginas(async(a,b)=>({data:datos.slice(a,b+1)}))).length,1205);
  await assert.rejects(leerPaginas(async(a,b)=>a===100?{error:new Error('sin red')}:{data:datos.slice(a,b+1)}),/sin red/);
});
test('Aviso al administrador: solo con expedientes subidos sin recepción física conforme', () => {
  const subida = {id:'a', orden_notificada_at:'2026-09-20', archivo_orden_notificacion_path:'x.pdf'};
  const vacio = new Map();
  assert.deepEqual(avisoAdminPorRecibir([subida], vacio, '2026-09-30'), {tipo:'documentos_por_recibir', clave:'2026-09-30'});
  // Sin PDF subido o sin orden notificada: todavía no hay nada que recibir.
  assert.equal(avisoAdminPorRecibir([{...subida, archivo_orden_notificacion_path:null}], vacio, '2026-09-30'), null);
  assert.equal(avisoAdminPorRecibir([{...subida, orden_notificada_at:null}], vacio, '2026-09-30'), null);
  // Con conformidad física explícita ya está recibido; sin conformidad sigue pendiente.
  assert.equal(avisoAdminPorRecibir([subida], new Map([['a',{conformidad_verificada:true}]]), '2026-09-30'), null);
  assert.equal(avisoAdminPorRecibir([subida], new Map([['a',{conformidad_verificada:false}]]), '2026-09-30').tipo, 'documentos_por_recibir');
  assert.equal(avisoAdminPorRecibir([], vacio, '2026-09-30'), null);
});
