import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import zlib from 'node:zlib';

const execFileAsync = promisify(execFile);

function extractRawPdfLiteralsFallback(buffer: Buffer): string {
  const chunks: string[] = [];
  const latin = buffer.toString('latin1');

  // Decompress FlateDecode streams if possible, else inspect raw latin1
  const streamRegex = /stream\r?\n([\s\S]*?)endstream/g;
  let match: RegExpExecArray | null;
  const textCandidates: string[] = [latin];

  while ((match = streamRegex.exec(latin)) !== null) {
    const rawStream = Buffer.from(match[1], 'latin1');
    try {
      const inflated = zlib.inflateSync(rawStream).toString('latin1');
      textCandidates.push(inflated);
    } catch {
      // non-deflated stream
    }
  }

  for (const candidate of textCandidates) {
    const parenRegex = /\(([^()\\]{2,240}|(?:\\.|[^()]){2,240})\)\s*(?:Tj|TJ)/g;
    let m: RegExpExecArray | null;
    while ((m = parenRegex.exec(candidate)) !== null) {
      const unescaped = m[1]
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, ' ')
        .replace(/\\t/g, ' ')
        .replace(/\\\(/g, '(')
        .replace(/\\\)/g, ')')
        .replace(/\\\\/g, '\\');
      chunks.push(unescaped);
    }
  }

  return chunks.join('\n').trim();
}

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  // Try poppler pdftotext when available (macOS dev / full containers)
  const tmpPath = path.join(os.tmpdir(), `core6_pdf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.pdf`);
  try {
    await fs.writeFile(tmpPath, buffer);
    const { stdout } = await execFileAsync('pdftotext', [tmpPath, '-'], {
      maxBuffer: 25 * 1024 * 1024,
    });
    if (stdout && stdout.trim().length > 20) {
      return stdout;
    }
  } catch {
    // Fall back cleanly if pdftotext isn't installed
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }

  const fallback = extractRawPdfLiteralsFallback(buffer);
  if (fallback.length > 10) {
    return fallback;
  }
  return buffer.toString('utf8');
}
