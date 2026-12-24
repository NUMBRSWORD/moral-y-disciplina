import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

// Dos copias del mismo archivo que solo se diferencian en el fin de línea son
// el mismo archivo, y hace falta decirlo: en Windows la copia de trabajo sale
// con CRLF y el repositorio web guarda LF, así que comparar byte a byte daba
// por distintos a diecinueve archivos idénticos. Copiarlos ensucia el historial
// y, en index.html, cambiaría la huella sha256 de los scripts en línea que la
// política de seguridad autoriza: el navegador bloquearía la web entera sin
// decir por qué. En un binario (plantillas .docx, el APK, imágenes) no se toca
// nada: ahí un 0x0D es contenido, no un salto de línea.
const esBinario = (b) => b.includes(0);
const sinCR = (b) => (esBinario(b) ? b : Buffer.from(b.toString('latin1').replaceAll('\r\n', '\n'), 'latin1'));
export function mismoContenido(anterior, nuevo) {
  if (!anterior || !nuevo) return false;
  return anterior.equals(nuevo) || sinCR(anterior).equals(sinCR(nuevo));
}

// La raíz unificada es la fuente. Solo estos archivos se sincronizan a la web.
export function archivosWeb() {
  const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {encoding:'utf8'}).split('\0').filter(Boolean);
  const roots = new Set(['app.js','index.html','styles.css','config.js','sw.js','manifest.webmanifest','favicon.svg','icon.svg',
    'descargar.html','eliminar-cuenta.html','ficha.html','ficha.js','package.json','package-lock.json','web-contract.json','.gitignore']);
  return [...new Set(files)].filter(f => existsSync(f)).filter(f => roots.has(f)
    || /^(lib|assets|plantillas|descargas|supabase|docs|scripts|tests)\//.test(f)
    || f === '.github/workflows/jekyll-gh-pages.yml');
}

export function archivosPublicos() {
  return archivosWeb().filter(f => /^(lib|assets|plantillas|descargas)\//.test(f) && !/\.test\.[cm]?js$/.test(f)
    || /^(app\.js|index\.html|styles\.css|config\.js|sw\.js|manifest\.webmanifest|favicon\.svg|icon\.svg|descargar\.html|eliminar-cuenta\.html|ficha\.html|ficha\.js)$/.test(f));
}
