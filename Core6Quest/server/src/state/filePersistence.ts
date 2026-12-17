import fs from 'node:fs/promises';
import path from 'node:path';
import type { AdventureCartridge, SessionRoom } from '@core6/shared-types';
import type { StatePersistenceAdapter } from './coordinator.js';

export class FilePersistenceAdapter implements StatePersistenceAdapter {
  constructor(private readonly dataDir: string) {}

  private roomPath(joinCode: string): string {
    return path.join(this.dataDir, `room_${joinCode.toUpperCase()}.json`);
  }

  private cartridgePath(id: string): string {
    return path.join(this.dataDir, `cart_${id}.json`);
  }

  async saveRoom(room: SessionRoom): Promise<void> {
    await fs.mkdir(this.dataDir, { recursive: true });
    const target = this.roomPath(room.joinCode);
    const tmp = `${target}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(room, null, 2), 'utf8');
    await fs.rename(tmp, target);
  }

  async loadRoom(joinCode: string): Promise<SessionRoom | undefined> {
    try {
      const raw = await fs.readFile(this.roomPath(joinCode), 'utf8');
      return JSON.parse(raw) as SessionRoom;
    } catch {
      return undefined;
    }
  }

  async loadAllRooms(): Promise<SessionRoom[]> {
    try {
      const files = await fs.readdir(this.dataDir);
      const out: SessionRoom[] = [];
      for (const f of files) {
        if (f.startsWith('room_') && f.endsWith('.json')) {
          const raw = await fs.readFile(path.join(this.dataDir, f), 'utf8');
          out.push(JSON.parse(raw) as SessionRoom);
        }
      }
      return out;
    } catch {
      return [];
    }
  }

  async saveCartridge(cartridge: AdventureCartridge): Promise<void> {
    await fs.mkdir(this.dataDir, { recursive: true });
    const target = this.cartridgePath(cartridge.id);
    const tmp = `${target}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(cartridge, null, 2), 'utf8');
    await fs.rename(tmp, target);
  }

  async loadAllCartridges(): Promise<AdventureCartridge[]> {
    try {
      const files = await fs.readdir(this.dataDir);
      const out: AdventureCartridge[] = [];
      for (const f of files) {
        if (f.startsWith('cart_') && f.endsWith('.json')) {
          const raw = await fs.readFile(path.join(this.dataDir, f), 'utf8');
          out.push(JSON.parse(raw) as AdventureCartridge);
        }
      }
      return out;
    } catch {
      return [];
    }
  }
}
