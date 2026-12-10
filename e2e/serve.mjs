// Servidor estático mínimo para las pruebas: sirve la exportación web estática como vercel.json en producción.
// /ruta → ruta.html (cleanUrls); /juego/<clave no prerenderizada> → juego/[key].html; lo demás → 404.html (estado 404).
// Uso: node e2e/serve.mjs <carpeta> <puerto>
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';

const [root = 'dist-e2e', port = '4173'] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };
const isFile = (f) => existsSync(f) && statSync(f).isFile();

function resolve(path) {
  const file = join(root, path);
  for (const f of [file, `${file}.html`, join(file, 'index.html')]) if (isFile(f)) return { file: f, status: 200 };
  if (/^\/juego\/[^/]+$/.test(path)) return { file: join(root, 'juego', '[key].html'), status: 200 };
  return { file: join(root, '404.html'), status: 404 };
}

createServer((req, res) => {
  let path = '/';
  try { path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, ''); } catch { /* URL mal formada */ }
  const { file, status } = resolve(path);
  res.statusCode = status;
  res.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
  res.end(readFileSync(file));
}).listen(Number(port), () => console.log(`e2e: sirviendo ${root} en http://localhost:${port}`));
