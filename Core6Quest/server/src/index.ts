import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCore6ServerApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4180);
const serveClient = process.env.SERVE_CLIENT === '1';
const clientDistDir = path.resolve(__dirname, '../../client/dist');

const { server } = createCore6ServerApp({
  serveClientDistDir: serveClient ? clientDistDir : undefined,
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[Core6 Server] Listening on http://127.0.0.1:${port}${serveClient ? ' (serving client/dist)' : ''}`);
});
