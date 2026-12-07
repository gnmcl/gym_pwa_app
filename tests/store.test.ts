import { it, expect, vi } from 'vitest';
import { SerieDB, readData } from '../src/core/database';
import { Store } from '../src/core/store';
import { fixture } from './fixtures';
import { activeSession } from '../src/core/model';
import { startSession, confirmSet } from '../src/core/logic';
it('ordina scritture ravvicinate e conserva l’ultimo input', async () => {
  const db = new SerieDB(crypto.randomUUID()),
    s = new Store(db);
  await s.load();
  await s.run((d) => Object.assign(d, fixture()));
  await s.run((d) => startSession(d, 'day'));
  const set = activeSession(s.data)!.sets[0].id;
  await Promise.all(
    ['3', '32', '32,'].map((weight) =>
      s.run((d) => {
        activeSession(d)!.sets.find((x) => x.id === set)!.draft.weight = weight;
      }, true),
    ),
  );
  expect(activeSession((await readData(db)).data)!.sets[0].draft.weight).toBe('32,');
  expect(s.status).toBe('saved');
  await db.delete();
});
it('errore conserva input, retry salva, conferma fallita non diventa completamento', async () => {
  const db = new SerieDB(crypto.randomUUID()),
    s = new Store(db);
  await s.load();
  await s.run((d) => Object.assign(d, fixture()));
  await s.run((d) => startSession(d, 'day'));
  vi.spyOn(db.state, 'put').mockRejectedValueOnce(new Error('Disco pieno'));
  await expect(
    s.run((d) => {
      activeSession(d)!.sets[0].draft.weight = '32,';
    }, true),
  ).rejects.toThrow();
  expect(activeSession(s.data)!.sets[0].draft.weight).toBe('32,');
  expect(s.status).toBe('error');
  await s.retry();
  expect(s.status).toBe('saved');
  vi.spyOn(db.state, 'put').mockRejectedValueOnce(new Error('Disco pieno'));
  await expect(
    s.run((d) => confirmSet(d, activeSession(d)!.sets[0].id, '32', '8')),
  ).rejects.toThrow();
  expect(activeSession(s.data)!.sets[0].value).toBeUndefined();
  await s.retry();
  expect(activeSession(s.data)!.sets[0].value).toBeUndefined();
  await s.run((d) => confirmSet(d, activeSession(d)!.sets[0].id, '32', '8'));
  expect(activeSession(s.data)!.sets[0].value?.weight).toBe(32);
  await db.delete();
});
it('conserva anche input digitati dopo un errore, poi ritenta in ordine', async () => {
  const db = new SerieDB(crypto.randomUUID()),
    s = new Store(db);
  await s.load();
  await s.run((d) => Object.assign(d, fixture()));
  await s.run((d) => startSession(d, 'day'));
  vi.spyOn(db.state, 'put').mockRejectedValueOnce(new Error('Disco pieno'));
  await expect(
    s.run((d) => {
      activeSession(d)!.sets[0].draft.weight = '3';
    }, true),
  ).rejects.toThrow();
  await s
    .run((d) => {
      activeSession(d)!.sets[0].draft.weight = '32,';
    }, true)
    .catch(() => {});
  expect(activeSession(s.data)!.sets[0].draft.weight).toBe('32,');
  await s.retry();
  expect(activeSession((await readData(db)).data)!.sets[0].draft.weight).toBe('32,');
  await db.delete();
});
it('un’importazione fallita e annullata non viene rieseguita da Riprova', async () => {
  const db = new SerieDB(crypto.randomUUID()),
    s = new Store(db);
  await s.load();
  await s.run((d) => Object.assign(d, fixture()));
  vi.spyOn(db.state, 'put').mockRejectedValueOnce(new Error('Disco pieno'));
  await expect(
    s.run((d) => {
      d.program = null;
      d.exercises = [];
    }),
  ).rejects.toThrow();
  await s.retry();
  expect(s.data.program?.name).toBe('Forza');
  expect((await readData(db)).data.program?.name).toBe('Forza');
  await db.delete();
});
