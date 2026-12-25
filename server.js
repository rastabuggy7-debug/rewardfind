/* HANDOVER: read NEXT_SESSION.md before changing anything.
   Done: Stage 1 (home page), Stage 2 (URL recognition). Next: Stage 3 (adapters).
   No provider is integrated; never return invented tasks or balances. */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { api, MAX_BODY } from './src/api.js';

const files = { '/': ['index.html','text/html'], '/app.js': ['app.js','text/javascript'], '/style.css': ['style.css','text/css'] };
const headers = type => ({ 'Content-Type': `${type}; charset=utf-8`, 'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'" });
const json = (res, status, body) => { res.writeHead(status, headers('application/json')); res.end(JSON.stringify(body)); };

export const server = http.createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0];
    if (path.startsWith('/api/')) {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > MAX_BODY) break;
      }
      return json(res, ...api(req.method, path, body));
    }
    if (req.method === 'GET' && Object.hasOwn(files, path)) {
      const [name, type] = files[path];
      const data = await readFile(new URL(`./public/${name}`, import.meta.url));
      res.writeHead(200, headers(type)); return res.end(data);
    }
    json(res, 404, { ok: false, message: 'Not found.' });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { ok: false, message: 'Something went wrong. Try again.' });
  }
});
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = process.env.PORT || 3000;
  server.listen(port, () => console.log(`http://localhost:${port}`));
}
