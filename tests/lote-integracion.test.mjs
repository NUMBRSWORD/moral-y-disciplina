// Manejadores reales; transporte de pruebas sin red ni documentos personales.
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {esPdf,rutaDeSubida} from '../lib/archivosSubida.js';
import {problemaAlCambiar} from '../lib/fechasDelCaso.js';
import {casosParaElegir,terminoEnArchivo} from '../lib/loteExpedientes.js';
const source=await readFile(new URL('../app.js',import.meta.url),'utf8');
const bloque=source.slice(source.indexOf('let expedientesLoteFilas = []'),source.indexOf('// OFICIO DE REMISIÓN'));
function escenario(){
  const nodos=new Map(),subidas=[],registros=[],funciones=[],borrados=[];let falla=true;
  const $=id=>{
    if(!nodos.has(id))nodos.set(id,{disabled:false,classList:{add(){},remove(){}},handlers:{},
      addEventListener(e,fn){this.handlers[e]=fn;},querySelectorAll(){return [];}});
    return nodos.get(id);
  };
  const context=vm.createContext({$,console:{error(){}},state:{notas:[]},
    resumenDelLote:filas=>({total:filas.length,listos:filas.length,revisar:0,detenidos:0}),
    filasGuardables:filas=>filas,escapeHtml:String,nombreCompletoVisible:()=> 'DEMOSTRACIÓN',
    esPdf,rutaDeSubida,problemaAlCambiar,casosParaElegir,terminoEnArchivo,ocuparBoton:(btn,busy)=>{btn.disabled=busy;},toast(){},loadNotas:async()=>true,
    recortarPdf:async()=>new Uint8Array(),filaARegistroDeExpediente:f=>({p_nota_id:f.nota.id}),
    supabase:{storage:{from:()=>({upload:async path=>{subidas.push(path);return {};},remove:async p=>{borrados.push(...p);return {};}})},
      rpc:async(f,p)=>{registros.push(p.p_nota_id);funciones.push(f);return p.p_nota_id==='b'&&falla?{error:new Error('Fallo ficticio')}:{};}}});
  vm.runInContext(bloque,context);
  vm.runInContext(`expedientesLoteFilas=['a','b'].map(id=>({nota:{id},file:{},desde:1,hasta:2,
    nombreSugerido:id+'.pdf',archivo:id+'.pdf',confirmada:true,estado:'listo',avisos:[],datos:{dias_sancion:3}}));`,context);
  const guardar=()=>$('btnGuardarExpLote').handlers.click({currentTarget:$('btnGuardarExpLote')});
  return {context,$,subidas,registros,funciones,borrados,guardar,reparar:()=>{falla=false;}};
}
test('reintentar un lote parcialmente fallido solo sube los casos pendientes',async()=>{
  const s=escenario();await s.guardar();assert.deepEqual(s.registros,['a','b']);
  assert.equal(vm.runInContext('expedientesLoteFilas.length',s.context),1);
  s.reparar();await s.guardar();assert.deepEqual(s.registros,['a','b','b']);
  assert.equal(s.subidas.filter(p=>p.startsWith('a/')).length,1);
  assert.equal(vm.runInContext('expedientesLoteFilas.length',s.context),0);
});
test('una fecha imposible no se archiva ni sube su archivo, y los demás sí',async()=>{
  const s=escenario();s.reparar();
  vm.runInContext(`Object.assign(expedientesLoteFilas[0],{nota:{id:'a',imputacion_generada_at:'2026-09-03'},fechaNotificacion:'2026-08-03'});`,s.context);
  await s.guardar();assert.deepEqual(s.registros,['b']);
  assert.equal(s.subidas.filter(p=>p.startsWith('a/')).length,0);
  assert.match(s.$('xlError').innerHTML,/La notificación de la Orden \(03\/08\/2026\) es anterior a la firma/);
});
test('el que terminó sin sanción se registra como Resolución de Archivo, no como Orden',async()=>{
  const s=escenario();s.reparar();
  vm.runInContext(`Object.assign(expedientesLoteFilas[1],{nota:{id:'b',archivo_leve_generada_at:'2026-08-20',
    archivo_leve_notificacion_path:'b/viejo.pdf',archivo_orden_notificacion_path:'b/otro.pdf'},fechaNotificacion:'2026-08-21'});`,s.context);
  await s.guardar();
  assert.deepEqual(s.funciones,['registrar_notificacion_orden','registrar_notificacion_archivo']);
  assert.deepEqual(s.borrados,['b/viejo.pdf']);
});
test('doble clic no inicia dos cargas y libera los controles al terminar',async()=>{
  const s=escenario();await Promise.all([s.guardar(),s.guardar()]);assert.deepEqual(s.registros,['a','b']);
  for(const id of ['xlArchivo','btnGuardarExpLote','btnCerrarModalExpLote'])assert.equal(s.$(id).disabled,false);
});
