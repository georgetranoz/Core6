import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCore6ServerApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '0.0.0.0';
const serveClient = process.env.SERVE_CLIENT === '1';
const clientDistDir = path.resolve(__dirname, '../../client/dist');

const { server, wss } = createCore6ServerApp({
  serveClientDistDir: serveClient ? clientDistDir : undefined,
});

server.listen(port, host, () => {
  console.log(
    `[Core6 Server] Listening on http://${host}:${port}${serveClient ? ' (serving client/dist)' : ''}`
  );
});

function shutdown(signal: string) {
  console.log(`[Core6 Server] Received ${signal}, draining connections...`);
  wss.clients.forEach((client) => client.close(1001, 'Server shutting down'));
  wss.close(() => {
    server.close(() => {
      process.exit(0);
    });
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
