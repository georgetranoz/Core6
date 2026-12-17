import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { z } from 'zod';
import {
  CartridgeThemeIdSchema,
  CombatActionTypeSchema,
  GridPosSchema,
  HeroUpdatePatchSchema,
  InitiativeModeSchema,
  RollResultInputSchema,
  type GMMessage,
  type RoomSnapshot,
} from '@core6/shared-types';
import {
  CentralizedRoomCoordinator,
  CoordinatorHttpError,
  type StatePersistenceAdapter,
} from './state/coordinator.js';
import { FilePersistenceAdapter } from './state/filePersistence.js';

export function createCore6ServerApp(options?: {
  serveClientDistDir?: string;
  persistence?: StatePersistenceAdapter;
}) {
  const app = express();
  const rawCorsOrigins = process.env.CORS_ORIGIN?.trim();
  const allowedOrigins = rawCorsOrigins
    ? rawCorsOrigins.split(',').map((o) => o.trim()).filter(Boolean)
    : null;

  app.use(
    cors({
      origin: allowedOrigins
        ? (origin, callback) => {
            if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
              callback(null, true);
            } else {
              callback(new Error(`Origin ${origin} not allowed by CORS_ORIGIN`));
            }
          }
        : true,
    })
  );
  app.use(express.json({ limit: '15mb' }));

  const persistence =
    options?.persistence ??
    (process.env.CORE6_DATA_DIR ? new FilePersistenceAdapter(process.env.CORE6_DATA_DIR) : undefined);
  const coordinator = new CentralizedRoomCoordinator(persistence);
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const clientsByRoom = new Map<string, Set<WebSocket>>();

  function broadcastToRoom(joinCode: string, payload: unknown): void {
    const sockets = clientsByRoom.get(joinCode.toUpperCase());
    if (!sockets) return;
    const raw = JSON.stringify(payload);
    for (const sock of sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(raw);
      }
    }
  }

  coordinator.setBroadcasters(
    (joinCode: string, snapshot: RoomSnapshot) => {
      broadcastToRoom(joinCode, { type: 'ROOM_SNAPSHOT', snapshot });
    },
    (joinCode: string, message: GMMessage) => {
      broadcastToRoom(joinCode, { type: 'GM_MESSAGE', message });
    }
  );

  wss.on('connection', (ws, req) => {
    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const roomCode = (url.searchParams.get('roomCode') || '').toUpperCase();
      if (!roomCode) {
        ws.close(1008, 'roomCode required');
        return;
      }
      if (!clientsByRoom.has(roomCode)) {
        clientsByRoom.set(roomCode, new Set());
      }
      clientsByRoom.get(roomCode)!.add(ws);

      coordinator
        .getSnapshot(roomCode)
        .then((snapshot) => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ROOM_SNAPSHOT', snapshot }));
          }
        })
        .catch(() => {
          /* ignore if room not found yet */
        });

      ws.on('close', () => {
        clientsByRoom.get(roomCode)?.delete(ws);
      });
    } catch {
      ws.close();
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'core6-quest-api',
      region: process.env.CLOUD_RUN_REGION || 'local',
      scaleToZero: true,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/cartridges', (_req, res) => {
    res.json({ cartridges: coordinator.listCartridges() });
  });

  app.post('/api/cartridges/ingest', async (req, res, next) => {
    try {
      const body = z
        .object({
          rawText: z.string().optional(),
          pdfBase64: z.string().optional(),
          fileName: z.string().optional(),
          titleOverride: z.string().optional(),
        })
        .parse(req.body ?? {});
      const out = await coordinator.ingestCartridge(body);
      res.status(201).json(out);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/cartridges/:id/session-pack.pdf', async (req, res, next) => {
    try {
      const { pdf, fileName } = await coordinator.getSessionPackPdfBytes(req.params.id);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.send(Buffer.from(pdf));
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms', async (req, res, next) => {
    try {
      const body = z
        .object({
          displayName: z.string().optional(),
          heroId: z.string().optional(),
          customJoinCode: z.string().optional(),
          cartridgeId: z.string().optional(),
        })
        .parse(req.body ?? {});
      const out = await coordinator.createGuestSession(body);
      res.status(201).json(out);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/rooms/:code', async (req, res, next) => {
    try {
      const snapshot = await coordinator.getSnapshot(req.params.code);
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/join', async (req, res, next) => {
    try {
      const body = z
        .object({
          displayName: z.string().optional(),
          heroId: z.string().optional(),
        })
        .parse(req.body ?? {});
      const out = await coordinator.joinSession({ joinCode: req.params.code, ...body });
      res.json(out);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/audio-host', async (req, res, next) => {
    try {
      const { participantId } = z.object({ participantId: z.string() }).parse(req.body);
      const snapshot = await coordinator.handoffAudioHost(req.params.code, participantId);
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/theme', async (req, res, next) => {
    try {
      const { themePreset } = z.object({ themePreset: CartridgeThemeIdSchema }).parse(req.body);
      const snapshot = await coordinator.setThemePreset(req.params.code, themePreset);
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/explore', async (req, res, next) => {
    try {
      const { targetNodeId } = z.object({ targetNodeId: z.string() }).parse(req.body);
      const snapshot = await coordinator.moveExplorationNode(req.params.code, targetNodeId);
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/combat/start', async (req, res, next) => {
    try {
      const body = z
        .object({
          encounterId: z.string().optional(),
          initiativeMode: InitiativeModeSchema.optional(),
          stealthCheckPassed: z.boolean().optional(),
        })
        .parse(req.body ?? {});
      const snapshot = await coordinator.startCombatEncounter({
        joinCode: req.params.code,
        ...body,
      });
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/combat/move', async (req, res, next) => {
    try {
      const body = z
        .object({
          participantId: z.string(),
          unitId: z.string(),
          to: GridPosSchema,
        })
        .parse(req.body);
      const snapshot = await coordinator.moveHeroToken({
        joinCode: req.params.code,
        ...body,
      });
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/combat/preview', async (req, res, next) => {
    try {
      const body = z
        .object({
          attackerId: z.string(),
          targetId: z.string(),
          mode: z.enum(['MELEE', 'RANGED']).default('MELEE'),
        })
        .parse(req.body);
      const preview = await coordinator.getAttackPreview({
        joinCode: req.params.code,
        ...body,
      });
      res.json(preview);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/combat/roll', async (req, res, next) => {
    try {
      const body = RollResultInputSchema.parse(req.body);
      const snapshot = await coordinator.reportRollResult(req.params.code, body);
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/combat/action', async (req, res, next) => {
    try {
      const body = z
        .object({
          participantId: z.string(),
          unitId: z.string(),
          action: z.union([CombatActionTypeSchema, z.literal('END_TURN')]),
        })
        .parse(req.body);
      const snapshot = await coordinator.performHeroAction({
        joinCode: req.params.code,
        ...body,
      });
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/rooms/:code/heroes/:heroId', async (req, res, next) => {
    try {
      const body = z
        .object({
          participantId: z.string(),
          patch: HeroUpdatePatchSchema,
        })
        .parse(req.body);
      const snapshot = await coordinator.updateHero({
        joinCode: req.params.code,
        heroId: req.params.heroId,
        ...body,
      });
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/gm/chat', async (req, res, next) => {
    try {
      const body = z
        .object({
          participantId: z.string(),
          content: z.string().min(1).max(1200),
          triggerFailedStealth: z.boolean().optional(),
        })
        .parse(req.body);
      const result = await coordinator.sendPlayerInput({
        joinCode: req.params.code,
        ...body,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/rooms/:code/voice', async (req, res, next) => {
    try {
      const body = z
        .object({
          participantId: z.string(),
          action: z.enum([
            'START_VOICE',
            'PAUSE_VOICE',
            'RESUME_VOICE',
            'SWITCH_TEXT_FREE',
            'TICK',
            'TOP_UP',
          ]),
          seconds: z.number().int().min(0).max(300).optional(),
          topUpUsd: z.number().min(1).max(100).optional(),
        })
        .parse(req.body);
      const snapshot = await coordinator.updateVoiceMeter({
        joinCode: req.params.code,
        ...body,
      });
      res.json(snapshot);
    } catch (err) {
      next(err);
    }
  });

  const clientDist = options?.serveClientDistDir;
  if (clientDist && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof CoordinatorHttpError) {
      res.status(err.statusCode).json({ error: err.message, code: err.code });
      return;
    }
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.issues.map((i) => i.message).join('; '), code: 'VALIDATION_ERROR' });
      return;
    }
    const msg = err instanceof Error ? err.message : 'Internal Server Error';
    res.status(500).json({ error: msg, code: 'INTERNAL_ERROR' });
  });

  return { app, server, coordinator, wss };
}
