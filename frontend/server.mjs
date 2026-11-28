import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const upstream = process.env.API_ORIGIN ||
  'https://vetbook-api-61698-hjgsh5dwb5fcgpdn.norwayeast-01.azurewebsites.net';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

http.createServer(async (req, res) => {
  const send = (status, value) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(value));
  };

  try {
    const url = new URL(req.url, 'http://localhost');

    if (url.pathname.startsWith('/api/')) {
      let size = 0;
      const chunks = [];

      for await (const chunk of req) {
        size += chunk.length;

        if (size > 1024 * 1024) {
          send(413, { error: 'Request too large' });
          return;
        }

        chunks.push(chunk);
      }

      const headers = { Accept: 'application/json' };

      if (req.headers['content-type']) {
        headers['Content-Type'] = req.headers['content-type'];
      }

      const response = await fetch(
        upstream + url.pathname + url.search,
        {
          method: req.method,
          headers,
          body: ['GET', 'HEAD'].includes(req.method)
            ? undefined
            : Buffer.concat(chunks),
          redirect: 'manual',
          signal: AbortSignal.timeout(15000)
        }
      );

      const data = Buffer.from(await response.arrayBuffer());

      res.writeHead(response.status, {
        'Content-Type':
          response.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store'
      });

      res.end(req.method === 'HEAD' ? undefined : data);
      return;
    }

    if (!['GET', 'HEAD'].includes(req.method)) {
      send(405, { error: 'Method not allowed' });
      return;
    }

    const pathname = decodeURIComponent(url.pathname);
    const file = resolve(
      root,
      '.' + (pathname === '/' ? '/index.html' : pathname)
    );

    if (!file.startsWith(root + sep) || !types[extname(file)]) {
      send(404, { error: 'Not found' });
      return;
    }

    let data;

    try {
      data = await readFile(file);
    } catch {
      send(404, { error: 'Not found' });
      return;
    }

    res.writeHead(200, {
      'Content-Type': types[extname(file)],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache'
    });

    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    console.error(error.name);

    if (!res.headersSent) {
      send(502, { error: 'Nie udalo sie polaczyc z API' });
    } else {
      res.end();
    }
  }
}).listen(Number(process.env.PORT || 8080), '0.0.0.0');
