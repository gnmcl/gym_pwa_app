import { afterEach, it, expect, vi } from 'vitest';
import { SerieDB, readData, commitData } from '../src/core/database';
import { emptyData, activeSession } from '../src/core/model';
import { startSession, confirmSet } from '../src/core/logic';
import { fixture } from './fixtures';
const dbs: SerieDB[] = [];
const create = () => {
  const d = new SerieDB(crypto.randomUUID());
  dbs.push(d);
  return d;
};
afterEach(async () => {
  for (const d of dbs.splice(0)) await d.delete();
});
it('distingue database vuoto e errore di lettura', async () => {
  const db = create();
  expect((await readData(db)).data).toEqual(emptyData());
  vi.spyOn(db.state, 'get').mockRejectedValueOnce(new Error('Read failure'));
  await expect(readData(db)).rejects.toThrow('Read failure');
});
it('salva bozze incomplete, snapshot, serie e scadenza e riprende dopo riapertura', async () => {
  const db = create(),
    d = fixture();
  startSession(d, 'day', 1000);
  activeSession(d)!.sets[0].draft.weight = '32,';
  await commitData(db, 0, d);
  db.close();
  await db.open();
  const r = await readData(db);
  expect(activeSession(r.data)!.sets[0].draft.weight).toBe('32,');
  confirmSet(r.data, activeSession(r.data)!.sets[0].id, '32,5', '8', 2000);
  await commitData(db, r.revision, r.data);
  const restored = (await readData(db)).data;
  expect(restored.rest?.endsAt).toBe(92000);
  expect(activeSession(restored)!.sets[0].value?.weight).toBe(32.5);
});
it('impedisce sovrascritture da altre schede', async () => {
  const db = create();
  const original = await readData(db);
  await commitData(db, original.revision, fixture());
  await expect(commitData(db, original.revision, emptyData())).rejects.toThrow(/altra scheda/);
  expect((await readData(db)).data.program?.name).toBe('Forza');
});
it('errore di scrittura mantiene i dati precedenti', async () => {
  const db = create();
  await commitData(db, 0, fixture());
  vi.spyOn(db.state, 'put').mockRejectedValueOnce(new Error('QuotaExceededError'));
  await expect(commitData(db, 1, emptyData())).rejects.toThrow();
  expect((await readData(db)).data.program?.name).toBe('Forza');
});
