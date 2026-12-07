import type { AppData, Backup } from './model';
import { activeSession } from './model';
import { parsePerformance, validateProgram } from './logic';
export const makeBackup = (data: AppData): Backup => ({
  app: 'serie',
  schemaVersion: 1,
  exportedAt: new Date().toISOString(),
  data: structuredClone(data),
});
const fail = (): never => {
  throw new Error(
    'Backup non valido: struttura, valori o riferimenti incoerenti. Nessun dato è stato sostituito.',
  );
};
function obj(v: unknown): asserts v is Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) fail();
}
function arr(v: unknown): asserts v is unknown[] {
  if (!Array.isArray(v) || v.length > 100000) fail();
}
function str(v: unknown, max = 200): asserts v is string {
  if (typeof v !== 'string' || !v.trim() || v.length > max) fail();
}
function num(v: unknown, min = 0, max = 8.64e15): asserts v is number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) fail();
}
function integer(v: unknown, min = 0, max = 10000) {
  num(v, min, max);
  if (!Number.isInteger(v)) fail();
}
function bool(v: unknown) {
  if (typeof v !== 'boolean') fail();
}
function unique(items: unknown[], global?: Set<string>) {
  const seen = global ?? new Set<string>();
  for (const i of items) {
    obj(i);
    str(i.id);
    if (seen.has(i.id)) fail();
    seen.add(i.id);
  }
  return seen;
}
function prescription(v: unknown, ids: Set<string>) {
  obj(v);
  str(v.id);
  str(v.exerciseId);
  if (!ids.has(v.exerciseId)) fail();
  integer(v.sets, 1, 50);
  integer(v.rest, 0, 3600);
  str(v.reps, 30);
  const m = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(v.reps);
  if (!m || +m[1] < 1 || +m[1] > 10000 || (m[2] && (+m[2] < +m[1] || +m[2] > 10000))) fail();
}
export function parseBackup(text: string): Backup {
  if (text.length > 20_000_000) throw new Error('Il backup supera il limite di 20 MB.');
  let b: unknown;
  try {
    b = JSON.parse(text);
  } catch {
    throw new Error('Il file non contiene JSON leggibile.');
  }
  obj(b);
  if (b.app !== 'serie') fail();
  if (b.schemaVersion !== 1)
    throw new Error('Versione del backup non supportata. È richiesta la versione 1.');
  str(b.exportedAt);
  if (!Number.isFinite(Date.parse(b.exportedAt))) fail();
  obj(b.data);
  const d = b.data;
  arr(d.exercises);
  arr(d.sessions);
  obj(d.preferences);
  bool(d.preferences.sound);
  bool(d.preferences.vibration);
  const ids = unique(d.exercises),
    global = new Set(ids);
  for (const e of d.exercises) {
    obj(e);
    str(e.name);
    bool(e.archived);
  }
  if (d.program !== null) {
    obj(d.program);
    const p = d.program;
    unique([p], global);
    str(p.name, 150);
    bool(p.demo);
    arr(p.days);
    unique(p.days, global);
    for (const day of p.days) {
      obj(day);
      str(day.name, 150);
      arr(day.weekdays);
      if (new Set(day.weekdays).size !== day.weekdays.length) fail();
      day.weekdays.forEach((x) => integer(x, 0, 6));
      arr(day.prescriptions);
      unique(day.prescriptions, global);
      day.prescriptions.forEach((x) => prescription(x, ids));
    }
  }
  unique(d.sessions, global);
  let active = 0;
  for (const session of d.sessions) {
    obj(session);
    const s = session;
    str(s.programId);
    str(s.dayId);
    str(s.programName, 150);
    str(s.dayName, 150);
    num(s.startedAt);
    str(s.localDate);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(s.localDate) ||
      !Number.isFinite(Date.parse(s.localDate)) ||
      new Date(s.localDate).toISOString().slice(0, 10) !== s.localDate
    )
      fail();
    if (s.status === 'active') {
      active++;
      if (s.endedAt !== undefined) fail();
    } else if (s.status === 'completed') {
      num(s.endedAt, s.startedAt);
    } else fail();
    arr(s.exercises);
    if (!s.exercises.length) fail();
    const rx = unique(s.exercises);
    for (const x of s.exercises) {
      prescription(x, ids);
      obj(x);
      str(x.name);
    }
    str(s.currentExerciseId);
    if (!rx.has(s.currentExerciseId)) fail();
    arr(s.sets);
    unique(s.sets, global);
    const positions = new Set<string>();
    for (const set of s.sets) {
      obj(set);
      str(set.prescriptionId);
      if (!rx.has(set.prescriptionId)) fail();
      const p = s.exercises.find(
        (x) => (x as Record<string, unknown>).id === set.prescriptionId,
      ) as Record<string, unknown>;
      integer(set.position, 0, (p.sets as number) - 1);
      const key = `${set.prescriptionId}:${set.position}`;
      if (positions.has(key)) fail();
      positions.add(key);
      obj(set.draft);
      if (
        typeof set.draft.weight !== 'string' ||
        typeof set.draft.reps !== 'string' ||
        set.draft.weight.length > 50 ||
        set.draft.reps.length > 50
      )
        fail();
      if (set.value !== undefined) {
        obj(set.value);
        num(set.value.weight, 0, 100000);
        integer(set.value.reps, 1, 10000);
        const v = parsePerformance(String(set.value.weight), String(set.value.reps));
        if (v.weight !== set.value.weight) fail();
        num(
          set.confirmedAt,
          s.startedAt,
          s.status === 'completed' ? (s.endedAt as number) : 8.64e15,
        );
      } else if (set.confirmedAt !== undefined) fail();
    }
    const expected = s.exercises.reduce<number>(
      (n, x) => n + (x as Record<string, number>).sets,
      0,
    );
    if (s.sets.length !== expected) fail();
    if (s.status === 'completed' && !s.sets.some((x) => (x as Record<string, unknown>).value))
      fail();
  }
  if (active > 1 || (active && d.program === null)) fail();
  const data = d as unknown as AppData;
  if (d.rest !== null) {
    obj(d.rest);
    str(d.rest.sessionId);
    str(d.rest.setId);
    integer(d.rest.duration, 1, 3600);
    num(d.rest.endsAt);
    const s = activeSession(data);
    const rest = d.rest;
    const set = s?.sets.find((x) => x.id === rest.setId);
    if (!s || s.id !== d.rest.sessionId || !set?.value || d.rest.endsAt < set.confirmedAt!) fail();
  }
  if (data.program) validateProgram(data.program, data.exercises);
  return b as unknown as Backup;
}
export const backupJson = (data: AppData) => JSON.stringify(makeBackup(data), null, 2);
export const backupFileName = (name = 'serie-backup') =>
  `${name}-${new Date().toISOString().slice(0, 10)}.json`;
export function downloadBackup(data: AppData, name = 'serie-backup') {
  const blob = new Blob([backupJson(data)], { type: 'application/json' }),
    url = URL.createObjectURL(blob),
    a = document.createElement('a');
  a.href = url;
  a.download = backupFileName(name);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
