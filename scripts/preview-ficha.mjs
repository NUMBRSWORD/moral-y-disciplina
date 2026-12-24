// Previsualización de la ficha de Telegram (ficha.html) con datos ficticios.
// Sirve la página real con su política de seguridad, pero cambia el script de
// Telegram por uno simulado (tests/fixtures/telegram-simulado.js) que también
// contesta en lugar de la función ficha-telegram. No conecta con nada real.
//   http://127.0.0.1:4180/          lista de casos
//   http://127.0.0.1:4180/?id=c3    una ficha abierta directamente desde el bot
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('.');
const simulador = new URL('../tests/fixtures/telegram-simulado.js', import.meta.url);
const TELEGRAM = '<script src="https://telegram.org/js/telegram-web-app.js"></script>';

http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (req.method !== 'GET') throw new Error('Solo lectura');
    let data;
    let tipo = 'application/javascript';
    if (pathname === '/' || pathname === '/ficha.html') {
      const html = await readFile(path.join(root, 'ficha.html'), 'utf8');
      if (!html.includes(TELEGRAM)) throw new Error('ficha.html ya no carga el script de Telegram como se esperaba');
      data = html.replace(TELEGRAM, '<script src="telegram-simulado.js"></script>');
      tipo = 'text/html';
    } else if (pathname === '/telegram-simulado.js') {
      data = await readFile(simulador);
    } else if (/^\/(ficha\.js|config\.js|lib\/[\w-]+\.js)$/.test(pathname) && !pathname.endsWith('.test.js')) {
      data = await readFile(path.join(root, pathname.slice(1)));
    } else {
      throw new Error('Fuera de la previsualización');
    }
    res.setHeader('Content-Type', `${tipo}; charset=utf-8`);
    res.setHeader('Cache-Control', 'no-store');
    res.end(data);
  } catch (_) {
    res.writeHead(404);
    res.end('No disponible en la previsualización');
  }
}).listen(4180, '127.0.0.1', () => console.log('Ficha de Telegram simulada: http://127.0.0.1:4180 (sin Telegram ni Supabase reales)'));
