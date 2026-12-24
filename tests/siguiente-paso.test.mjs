import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {esperaOficio,esperaHojaDeTramite} from '../lib/remision.js';
import {ordenSinDescargoDesactualizada,RESUMEN_SIN_DESCARGO} from '../lib/ordenSancion.js';
const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
const block=app.slice(app.indexOf('function siguienteAccionNotaHtml('),app.indexOf('// Guía del trámite:'));
function siguiente(nota,admin=false,remisiones=[],fechas=null,faltas=[]){
  const context=vm.createContext({nota,admin,fechas,faltas,state:{remisiones},esperaOficio,esperaHojaDeTramite,ordenSinDescargoDesactualizada,
    plazoDescargoVencido:()=>true,svgIco:()=>'',escapeHtml:String,INFRACCIONES_GRAVES:{}});
  return vm.runInContext(block+';siguienteAccionNotaHtml(nota,admin,false,fechas,faltas)',context);
}
const cerrada={id:'qa',codigo_infraccion:'L21',orden_sancion_generada_at:'2026-09-24',
  orden_notificada_at:'2026-09-25',archivo_orden_notificacion_path:'qa.pdf'};
test('un expediente subido no vuelve a evaluación ni afirma recepción física',()=>{
  assert.match(siguiente(cerrada),/Expediente subido/);
  assert.match(siguiente(cerrada),/no confirma/);
  assert.doesNotMatch(siguiente(cerrada),/Complete la evaluación|Registre la reincorporación/);
});
test('administrador recibe el paso de remisión que corresponde',()=>{
  assert.match(siguiente(cerrada,true),/Genere el oficio de remisión/);
  assert.match(siguiente({...cerrada,expedientes:[{numero_oficio:'045-2026'}]},true),/Adjunte el oficio firmado[\s\S]*045-2026/);
  assert.match(siguiente(cerrada,true,[{nota_id:'qa',archivo_oficio_path:'of.pdf'}]),/Adjunte la Hoja de Trámite/);
});
test('con oficio y HT toca guardarlo en su folder; ya guardado, no queda nada',()=>{
  const completa=[{nota_id:'qa',archivo_oficio_path:'of.pdf',archivo_ht_path:'ht.pdf'}];
  assert.match(siguiente(cerrada,true,completa),/Guarde el expediente en su folder[\s\S]*data-ir-a="folder"/);
  const guardada=siguiente({...cerrada,archivo:{codigo:'OF 045-2026',ubicacion:'Estante 2'}},true,completa);
  assert.match(guardada,/Trámite concluido[\s\S]*folder OF 045-2026 \(Estante 2\)/);
  assert.match(siguiente({archivo_leve_generada_at:'2026-09-25',archivo_leve_notificada_at:'2026-09-26'},true),/Falta guardarlo en su folder/);
});
test('orden generada pide el PDF, archivo sin sanción permanece concluido',()=>{
  assert.match(siguiente({...cerrada,orden_notificada_at:null}),/Cargue el expediente firmado/);
  assert.match(siguiente({archivo_leve_generada_at:'2026-09-25',archivo_leve_notificada_at:'2026-09-26'}),/Trámite concluido \(archivado\)/);
});
test('con una fecha imposible, lo primero es corregirla y no seguir con un plazo mal contado',()=>{
  const nota={codigo_infraccion:'L21',fecha_reincorporacion:'2026-11-26',imputacion_generada_at:'0026-12-03'};
  assert.match(siguiente(nota),/Genere el Acta de No Descargo/);
  const paso=siguiente(nota,false,[],{detalle:'La firma (03/12/0026) es anterior a la falta.',destino:'firma'});
  assert.match(paso,/Corrija las fechas de este caso[\s\S]*03\/12\/0026[\s\S]*data-ir-a="firma"/);
  assert.doesNotMatch(paso,/Acta de No Descargo/);
});
test('si a la Orden le falta un dato, lo dice en vez de mandar a evaluar un formulario que no aparece',()=>{
  const nota={codigo_infraccion:'L21',fecha_reincorporacion:'2026-11-26',imputacion_generada_at:'2026-11-27',fecha_descargo:'2026-11-28'};
  assert.match(siguiente(nota),/Complete la evaluación/);
  const paso=siguiente(nota,true,[],null,['El N.º de nota de reincorporación.']);
  assert.match(paso,/Complete lo que falta para la Orden[\s\S]*N\.º de nota de reincorporación[\s\S]*data-ir-a="orden"/);
  assert.match(siguiente({...nota,orden_sancion_generada_at:'2026-11-29'},true,[],null,['x']),/Cargue el expediente firmado/);
});
test('archivado sin sanción: mientras no se notifique la Resolución, el trámite no está concluido',()=>{
  const paso=siguiente({archivo_leve_generada_at:'2026-12-02'});
  assert.match(paso,/Notifique la Resolución de Archivo/);
  assert.match(paso,/data-ir-a="archivo"/);
  assert.doesNotMatch(paso,/concluido/);
});
test('si se registra el descargo después de una Orden "sin descargo", pide rehacerla',()=>{
  const nota={...cerrada,orden_notificada_at:null,fecha_descargo:'2026-09-23',sancion_descargo_resumen:RESUMEN_SIN_DESCARGO};
  assert.match(siguiente(nota),/Vuelva a generar la Orden de Sanción/);
  assert.match(siguiente({...nota,sancion_descargo_resumen:'Alega que estuvo enfermo.'}),/Cargue el expediente firmado/);
});
