import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {archivosPublicos, archivosWeb, mismoContenido} from '../scripts/web-files.mjs';

test('la web publica solo archivos públicos, nunca Android, SQL, claves ni pruebas',()=>{
  const files=archivosPublicos();
  assert.ok(files.includes('app.js') && files.includes('lib/loteExpedientes.js'));
  assert.ok(files.every(f=>!/^app\/|^supabase\/|^tests\/|^\.private\/|\.test\./.test(f)));
});
// El CIP y el DNI de una persona estuvieron meses escritos en el código, que es público. Los datos de
// una persona viven en la base; aquí, solo personas inventadas y solo en las pruebas.
test('ningún archivo publicado lleva escrito el CIP, el DNI o el teléfono de nadie',async()=>{
  // «12345678» es el ejemplo de las instrucciones, no un número de nadie.
  const escrito=/\b(?:cip|dni|tel[eé]fono|celular)\b["']?\s*(?:n\.?\s*[°º]\.?\s*)?(?:(?:[:=]|=>)\s*)?["'`]?(?!123456)\d{6,}/gi;
  const revisados=archivosWeb().filter(f=>/\.(?:[cm]?js|ts|html|css|json|md|sql|toml|webmanifest)$/.test(f)&&!/^tests\/|\.test\.[cm]?js$/.test(f));
  assert.ok(revisados.length>100);
  for(const f of revisados) assert.equal((await readFile(f,'utf8')).match(escrito),null,f);
});
test('sync:web no reescribe un archivo que solo cambia de fin de línea',()=>{
  // Publicar desde Windows reescribía archivos idénticos con CRLF. Eso ensucia
  // el historial y, en index.html, cambia la huella sha256 de los scripts en
  // línea: la política de seguridad dejaría de autorizarlos y el navegador
  // bloquearía la web sin decir por qué.
  const lf=Buffer.from('const A = 1;\nconst B = 2;\n');
  assert.ok(mismoContenido(lf,Buffer.from('const A = 1;\r\nconst B = 2;\r\n')));
  assert.ok(!mismoContenido(lf,Buffer.from('const A = 1;\nconst B = 3;\n')),'un cambio de verdad sí se copia');
  assert.ok(!mismoContenido(null,lf),'un archivo que todavía no existe se copia');
  // En un binario (plantillas .docx, el APK) un 0x0D es contenido, no un salto.
  assert.ok(!mismoContenido(Buffer.from([0,13,10,1]),Buffer.from([0,10,1])));
});
test('descarga, APK y metadatos tienen una sola versión y un hash verificable',async()=>{
  const version=JSON.parse(await readFile(new URL('../descargas/version.json',import.meta.url)));
  assert.match(version.apk,/^faltos-[\d.]+\.apk$/);
  const apk=await readFile(new URL('../descargas/'+version.apk,import.meta.url));
  assert.equal(createHash('sha256').update(apk).digest('hex'),version.sha256);
  const page=await readFile(new URL('../descargar.html',import.meta.url),'utf8');
  assert.ok(page.includes(`descargas/${version.apk}`));
  assert.ok(page.includes(`Versión ${version.versionName}.`));
  const gradle=new URL('../app/build.gradle.kts',import.meta.url);
  if(existsSync(gradle)){
    const source=await readFile(gradle,'utf8');
    // Lo publicado para descargar NUNCA puede ser más nuevo que lo que se compila:
    // eso anunciaría un APK que no existe. Al revés sí vale, y es lo normal
    // mientras una versión está en desarrollo y todavía no se ha publicado.
    const compilado=Number(source.match(/versionCode = (\d+)/)[1]);
    assert.ok(compilado>=version.versionCode,
      `Se anuncia la versión ${version.versionCode} y solo hay compilada la ${compilado}`);
  }
});
