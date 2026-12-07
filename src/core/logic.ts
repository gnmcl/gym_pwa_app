import { activeSession, clone, id, localDate } from './model';
import type { AppData, Program, Exercise } from './model';
export function parsePerformance(weight: string, reps: string) {
  if (weight.length > 50 || reps.length > 50)
    throw new Error('Il valore inserito è troppo lungo (massimo 50 caratteri).');
  const w = weight.trim(),
    r = reps.trim();
  if (
    !/^\d+(?:[.,]\d{1,2})?$/.test(w) ||
    !Number.isFinite(Number(w.replace(',', '.'))) ||
    Number(w.replace(',', '.')) > 100000
  )
    throw new Error('Inserisci un carico da 0 a 100.000 kg, con al massimo due decimali.');
  if (!/^\d+$/.test(r) || !Number.isSafeInteger(Number(r)) || Number(r) < 1 || Number(r) > 10000)
    throw new Error('Inserisci un numero intero di ripetizioni, da 1 a 10.000.');
  return { weight: Number(w.replace(',', '.')), reps: Number(r) };
}
export function validateProgram(program: Program, exercises: Exercise[]) {
  if (!program.name.trim() || program.name.length > 150)
    throw new Error('Dai un nome alla scheda (massimo 150 caratteri).');
  for (const day of program.days) {
    if (!day.name.trim() || day.name.length > 150)
      throw new Error('Dai un nome a ogni giornata (massimo 150 caratteri).');
    for (const p of day.prescriptions) {
      const e = exercises.find((e) => e.id === p.exerciseId);
      if (!e?.name.trim() || e.name.length > 200)
        throw new Error('Dai un nome a ogni esercizio (massimo 200 caratteri).');
      if (!Number.isInteger(p.sets) || p.sets < 1 || p.sets > 50)
        throw new Error('Imposta da 1 a 50 serie.');
      const match = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(p.reps);
      if (
        !match ||
        +match[1] < 1 ||
        +match[1] > 10000 ||
        (match[2] && (+match[2] < +match[1] || +match[2] > 10000))
      )
        throw new Error('Ripetizioni previste: usa un numero o un intervallo, per esempio 8–12.');
      if (!Number.isInteger(p.rest) || p.rest < 0 || p.rest > 3600)
        throw new Error('Il recupero deve essere tra 0 e 3.600 secondi.');
    }
  }
}
export function startSession(d: AppData, dayId: string, now = Date.now()) {
  if (activeSession(d))
    throw new Error('Hai già un allenamento in corso. Riprendilo prima di iniziarne un altro.');
  const day = d.program?.days.find((x) => x.id === dayId);
  if (!day?.prescriptions.length || !d.program)
    throw new Error('Aggiungi almeno un esercizio alla giornata.');
  validateProgram(d.program, d.exercises);
  const exercises = day.prescriptions.map((p) => ({
    ...clone(p),
    name: d.exercises.find((e) => e.id === p.exerciseId)!.name,
  }));
  d.sessions.push({
    id: id(),
    programId: d.program.id,
    dayId,
    programName: d.program.name,
    dayName: day.name,
    status: 'active',
    startedAt: now,
    localDate: localDate(now),
    exercises,
    currentExerciseId: exercises[0].id,
    sets: exercises.flatMap((p) =>
      Array.from({ length: p.sets }, (_, position) => ({
        id: id(),
        prescriptionId: p.id,
        position,
        draft: { weight: '', reps: '' },
      })),
    ),
  });
  d.rest = null;
}
function currentSet(d: AppData, setId: string) {
  const session = activeSession(d),
    set = session?.sets.find((s) => s.id === setId);
  if (!session || !set) throw new Error('La serie non appartiene alla sessione aperta.');
  return { session, set };
}
export function confirmSet(
  d: AppData,
  setId: string,
  weight: string,
  reps: string,
  now = Date.now(),
) {
  const { session, set } = currentSet(d, setId);
  if (set.value) throw new Error('Questa serie è già confermata. Usa Modifica per correggerla.');
  const value = parsePerformance(weight, reps);
  const duration = session.exercises.find((p) => p.id === set.prescriptionId)!.rest;
  set.value = value;
  set.confirmedAt = now;
  set.draft = { weight, reps };
  d.rest = duration
    ? { sessionId: session.id, setId, duration, endsAt: now + duration * 1000 }
    : null;
}
export function amendSet(d: AppData, setId: string, weight: string, reps: string) {
  const { set } = currentSet(d, setId);
  if (!set.value) throw new Error('Conferma prima questa serie.');
  set.value = parsePerformance(weight, reps);
  set.draft = { weight, reps };
}
export function undoSet(d: AppData, setId: string) {
  const { set } = currentSet(d, setId);
  delete set.value;
  delete set.confirmedAt;
  if (d.rest?.setId === setId) d.rest = null;
}
export function changeRest(d: AppData, seconds: number, now = Date.now()) {
  if (!Number.isInteger(seconds) || seconds < 0 || seconds > 3600)
    throw new Error('Scegli un recupero da 0 a 3.600 secondi.');
  if (!d.rest) throw new Error('Conferma una serie per avviare il recupero.');
  if (!seconds) {
    d.rest = null;
    return;
  }
  d.rest.duration = seconds;
  d.rest.endsAt = now + seconds * 1000;
}
export function finishSession(d: AppData, partial: boolean, now = Date.now()) {
  const s = activeSession(d);
  if (!s) throw new Error('Nessuna sessione aperta.');
  const count = s.sets.filter((x) => x.value).length;
  if (!count) throw new Error('La sessione non contiene serie: riprendila oppure scartala.');
  if (count < s.sets.length && !partial)
    throw new Error('Conferma il salvataggio della sessione parziale.');
  s.status = 'completed';
  s.endedAt = now;
  d.rest = null;
}
export function previousSet(d: AppData, exerciseId: string, position: number) {
  const sessions = d.sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => b.endedAt! - a.endedAt!);
  for (const s of sessions) {
    const prescriptions = s.exercises.filter((x) => x.exerciseId === exerciseId).map((x) => x.id);
    const set = s.sets.find(
      (x) => prescriptions.includes(x.prescriptionId) && x.position === position && x.value,
    );
    if (set?.value) return set.value;
  }
}
/**
 * Removes the plan for good. History stays: sessions keep their own copy of names and sets,
 * and the exercises are archived so past results still have a name.
 */
export function deleteProgram(d: AppData) {
  if (activeSession(d))
    throw new Error('Termina o scarta l’allenamento in corso prima di eliminare la scheda.');
  d.program = null;
  d.exercises = d.exercises.filter((e) => e.name.trim()).map((e) => ({ ...e, archived: true }));
}
export function demoProgram() {
  const exercises: Exercise[] = [
    'Squat',
    'Panca piana',
    'Rematore con manubrio',
    'Stacco rumeno',
    'Military press',
    'Lat machine',
  ].map((name) => ({ id: id(), name, archived: false }));
  const program: Program = {
    id: id(),
    name: 'La tua prima scheda',
    demo: true,
    days: [
      {
        id: id(),
        name: 'Full body A',
        weekdays: [0, 3],
        prescriptions: exercises
          .slice(0, 3)
          .map((e) => ({ id: id(), exerciseId: e.id, sets: 3, reps: '8–10', rest: 90 })),
      },
      {
        id: id(),
        name: 'Full body B',
        weekdays: [2, 5],
        prescriptions: exercises
          .slice(3)
          .map((e) => ({ id: id(), exerciseId: e.id, sets: 3, reps: '10–12', rest: 90 })),
      },
    ],
  };
  return { program, exercises };
}
