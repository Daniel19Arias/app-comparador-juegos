// Servidor estático mínimo para las pruebas: imita a Vercel con la exportación estática de Expo
// (`cleanUrls`, páginas prerenderizadas y el respaldo `/juego/:key` → `juego/[key].html`; si no, 404.html).
// Uso: node e2e/serve.mjs <carpeta> <puerto>
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const [root = 'dist-e2e', port = '4173'] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };
const isFile = (f) => existsSync(f) && statSync(f).isFile();

createServer((req, res) => {
  const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  const base = join(root, path);
  let file = [base, `${base}.html`, join(base, 'index.html')].find(isFile);
  let status = 200;
  if (!file && /^\/juego\/[^/]+\/?$/.test(path)) file = join(root, 'juego', '[key].html');
  if (!file || !isFile(file)) {
    file = join(root, '404.html');
    status = 404;
    if (!isFile(file)) return res.writeHead(404).end('no encontrado');
  }
  res.statusCode = status;
  res.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
  res.end(readFileSync(file));
}).listen(Number(port), () => console.log(`e2e: sirviendo ${root} en http://localhost:${port}`));
