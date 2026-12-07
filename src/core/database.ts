import Dexie from 'dexie';
import type { EntityTable } from 'dexie';
import type { AppData } from './model';
import { emptyData, clone } from './model';
export interface Record {
  id: 'main';
  revision: number;
  data: AppData;
}
export class SerieDB extends Dexie {
  state!: EntityTable<Record, 'id'>;
  constructor(name = 'serie-v1') {
    super(name);
    this.version(1).stores({ state: 'id' });
  }
}
export async function readData(db: SerieDB): Promise<Record> {
  return (await db.state.get('main')) ?? { id: 'main', revision: 0, data: emptyData() };
}
export class ConflictError extends Error {
  constructor() {
    super(
      'I dati sono cambiati in un’altra scheda. Esporta gli input non salvati e ricarica per continuare.',
    );
  }
}
export async function commitData(db: SerieDB, revision: number, data: AppData): Promise<Record> {
  return db.transaction('rw', db.state, async () => {
    const current = await readData(db);
    if (current.revision !== revision) throw new ConflictError();
    const next: Record = { id: 'main', revision: revision + 1, data: clone(data) };
    await db.state.put(next);
    return next;
  });
}
