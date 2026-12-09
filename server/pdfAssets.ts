import fs from 'node:fs';
import path from 'node:path';
import type { Connect, Plugin } from 'vite';

const MIME: Record<string, string> = {
  '.wasm': 'application/wasm',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.bcmap': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.pfb': 'application/octet-stream',
  '.icc': 'application/octet-stream',
};

const DIRS = ['cmaps', 'standard_fonts', 'wasm', 'iccs'];

/**
 * Serves pdf.js runtime assets (CMaps for CJK documents, standard font data,
 * wasm decoders) in dev/preview, and copies them into the build output.
 */
export function pdfAssets(): Plugin {
  const source = path.resolve(process.cwd(), 'node_modules/pdfjs-dist');

  function attach(middlewares: Connect.Server) {
    middlewares.use('/pdfjs-assets', (req, res) => {
      const rel = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\/+/, '');
      const file = path.resolve(source, rel);
      if (!file.startsWith(source)) {
        res.statusCode = 403;
        res.end('forbidden');
        return;
      }
      const stream = fs.createReadStream(file);
      stream.on('error', () => {
        res.statusCode = 404;
        res.end('not found');
      });
      res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      stream.pipe(res);
    });
  }

  return {
    name: 'smart-reader:pdf-assets',
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist/pdfjs-assets');
      for (const dir of DIRS) {
        const from = path.join(source, dir);
        if (!fs.existsSync(from)) continue;
        fs.cpSync(from, path.join(outDir, dir), { recursive: true });
      }
    },
  };
}
