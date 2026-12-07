import { it, expect } from 'vitest';
import { fixture } from './fixtures';
import { makeBackup, parseBackup } from '../src/core/backup';
import { startSession, confirmSet } from '../src/core/logic';
import { activeSession } from '../src/core/model';
it('backup equivalente, sessione aperta, bozze e timer', () => {
  const d = fixture();
  startSession(d, 'day', 1000);
  confirmSet(d, activeSession(d)!.sets[0].id, '0', '8', 2000);
  activeSession(d)!.sets[1].draft.weight = '32,';
  const backup = makeBackup(d);
  expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
});
it.each(['{', 'null', '[]', '{}'])('rifiuta JSON invalido %s', (text) =>
  expect(() => parseBackup(text)).toThrow(),
);
it.each([
  'version',
  'duplicate',
  'reference',
  'negative',
  'fraction',
  'date',
  'timer',
  'position',
  'snapshot',
  'completed',
  'boolean',
  'weekdays',
])('rifiuta incoerenza %s', (kind) => {
  const d = fixture();
  startSession(d, 'day', 1000);
  confirmSet(d, activeSession(d)!.sets[0].id, '20', '8', 2000);
  const b = makeBackup(d);
  const s = b.data.sessions[0];
  switch (kind) {
    case 'version':
      Object.assign(b, { schemaVersion: 2 });
      break;
    case 'duplicate':
      b.data.exercises.push(b.data.exercises[0]);
      break;
    case 'reference':
      b.data.program!.days[0].prescriptions[0].exerciseId = 'missing';
      break;
    case 'negative':
      s.sets[0].value!.weight = -1;
      break;
    case 'fraction':
      s.sets[0].value!.reps = 1.5;
      break;
    case 'date':
      s.localDate = '2026-02-31';
      break;
    case 'timer':
      b.data.rest!.setId = 'missing';
      break;
    case 'position':
      s.sets[1].position = 0;
      break;
    case 'snapshot':
      s.currentExerciseId = 'missing';
      break;
    case 'completed':
      s.status = 'completed';
      break;
    case 'boolean':
      Object.assign(b.data.preferences, { sound: 'yes' });
      break;
    case 'weekdays':
      b.data.program!.days[0].weekdays = [7];
  }
  expect(() => parseBackup(JSON.stringify(b))).toThrow();
});
it('rifiuta sessione aperta senza scheda, che non sarebbe raggiungibile', () => {
  const d = fixture();
  startSession(d, 'day', 1000);
  d.program = null;
  expect(() => parseBackup(JSON.stringify(makeBackup(d)))).toThrow();
});
