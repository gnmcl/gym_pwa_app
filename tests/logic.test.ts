import { describe, it, expect } from 'vitest';
import { activeSession, remainingSeconds, weekStart } from '../src/core/model';
import {
  parsePerformance,
  startSession,
  confirmSet,
  amendSet,
  undoSet,
  changeRest,
  finishSession,
  previousSet,
  deleteProgram,
} from '../src/core/logic';
import { fixture } from './fixtures';
describe('registrazione', () => {
  it.each(['32,50', '32.50', '0'])('accetta %s', (w) =>
    expect(parsePerformance(w, '10').weight).toBe(Number(w.replace(',', '.'))),
  );
  it.each(['', ' ', '-1', '1.234', '2e3', 'Infinity', '32,'])(
    'rifiuta il carico %s senza confondere vuoto e zero',
    (w) => expect(() => parsePerformance(w, '10')).toThrow(),
  );
  it.each(['0', '-2', '1.5', '', '1e2'])('rifiuta ripetizioni %s', (r) =>
    expect(() => parsePerformance('0', r)).toThrow(),
  );
  it('snapshot stabile, sessione unica, suggerimenti non confermati', () => {
    const d = fixture();
    startSession(d, 'day', 1000);
    expect(activeSession(d)?.sets).toHaveLength(2);
    expect(activeSession(d)?.sets.every((s) => !s.value)).toBe(true);
    d.exercises[0].name = 'Nuovo';
    d.program!.days[0].prescriptions[0].sets = 8;
    expect(activeSession(d)?.exercises[0].name).toBe('Squat');
    expect(() => startSession(d, 'day')).toThrow();
  });
  it('conferma atomica logica e doppio tocco rifiutato', () => {
    const d = fixture();
    startSession(d, 'day', 1000);
    const s = activeSession(d)!.sets[0];
    confirmSet(d, s.id, '32,5', '10', 2000);
    expect(s.value).toEqual({ weight: 32.5, reps: 10 });
    expect(d.rest?.endsAt).toBe(92000);
    expect(() => confirmSet(d, s.id, '40', '8')).toThrow();
  });
  it('corregge senza riavviare e annulla solo il timer di origine', () => {
    const d = fixture();
    startSession(d, 'day', 1000);
    const [a, b] = activeSession(d)!.sets;
    confirmSet(d, a.id, '20', '8', 2000);
    amendSet(d, a.id, '25', '9');
    expect(d.rest?.endsAt).toBe(92000);
    confirmSet(d, b.id, '25', '8', 3000);
    undoSet(d, a.id);
    expect(d.rest?.setId).toBe(b.id);
    undoSet(d, b.id);
    expect(d.rest).toBeNull();
    expect(b.value).toBeUndefined();
  });
  it('timer assoluto, riavvio, estensione, scadenza, zero', () => {
    const d = fixture();
    startSession(d, 'day', 1000);
    confirmSet(d, activeSession(d)!.sets[0].id, '0', '8', 2000);
    changeRest(d, 60, 5000);
    expect(d.rest?.endsAt).toBe(65000);
    d.rest!.endsAt += 15000;
    expect(remainingSeconds(d.rest, 70000)).toBe(10);
    expect(remainingSeconds(d.rest, 90000)).toBe(0);
    changeRest(d, 0);
    expect(d.rest).toBeNull();
  });
  it('finalizzazione parziale esplicita e precedenti per ID anche da altra giornata', () => {
    const d = fixture();
    startSession(d, 'day', 1000);
    expect(() => finishSession(d, true, 2000)).toThrow();
    confirmSet(d, activeSession(d)!.sets[0].id, '20', '8', 2000);
    expect(() => finishSession(d, false, 3000)).toThrow();
    finishSession(d, true, 3000);
    expect(d.rest).toBeNull();
    expect(previousSet(d, 'ex', 0)).toEqual({ weight: 20, reps: 8 });
    expect(previousSet(d, 'other-id', 0)).toBeUndefined();
    d.program!.days[0].id = 'other-day';
    startSession(d, 'other-day', 4000);
    expect(activeSession(d)!.sets.every((s) => !s.value)).toBe(true);
  });
  it('settimana italiana inizia lunedì', () => expect(weekStart('2026-12-13')).toBe('2026-12-07'));
});
it('non accetta input troppo lunghi che il backup non potrebbe ripristinare', () => {
  const d = fixture();
  startSession(d, 'day', 1000);
  confirmSet(d, activeSession(d)!.sets[0].id, '0', '8', 2000);
  expect(() => amendSet(d, activeSession(d)!.sets[0].id, '0'.repeat(51), '8')).toThrow();
});
it('un recupero prescritto a zero non crea una scadenza', () => {
  const d = fixture();
  d.program!.days[0].prescriptions[0].rest = 0;
  startSession(d, 'day', 1000);
  confirmSet(d, activeSession(d)!.sets[0].id, '0', '1', 2000);
  expect(d.rest).toBeNull();
});
describe('elimina scheda', () => {
  it('toglie la scheda, archivia gli esercizi e conserva lo storico', () => {
    const d = fixture();
    startSession(d, 'day', 1000);
    confirmSet(d, activeSession(d)!.sets[0].id, '50', '8', 2000);
    finishSession(d, true, 3000);
    d.exercises.push({ id: 'vuoto', name: ' ', archived: false });
    deleteProgram(d);
    expect(d.program).toBeNull();
    expect(d.exercises).toEqual([{ id: 'ex', name: 'Squat', archived: true }]);
    expect(d.sessions).toHaveLength(1);
  });
  it('non elimina la scheda durante un allenamento in corso', () => {
    const d = fixture();
    startSession(d, 'day', 1000);
    expect(() => deleteProgram(d)).toThrow(/allenamento in corso/);
    expect(d.program).not.toBeNull();
  });
});
