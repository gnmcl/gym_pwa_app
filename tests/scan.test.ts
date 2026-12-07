import { describe, it, expect } from 'vitest';
import { applyScan, groupRows, matchExercise, parsePlan } from '../src/core/scan';
import type { OcrLine } from '../src/core/scan';
import { validateProgram } from '../src/core/logic';
import type { Exercise, Program } from '../src/core/model';

const rows = (text: string, confidence = 0.9) =>
  text
    .trim()
    .split('\n')
    .map((t) => ({ text: t.trim(), confidence }));
const items = (text: string) =>
  parsePlan(rows(text)).days.flatMap((d) =>
    d.items.map(({ name, sets, reps, rest }) => [name, sets, reps, rest]),
  );

describe('parsePlan', () => {
  it('legge una scheda scritta riga per riga, con giornate e recuperi', () => {
    const r = parsePlan(
      rows(`
        SCHEDA DI ALLENAMENTO
        Giorno 1 – Petto e tricipiti
        1. Panca piana 4x8-10 rec 90"
        2. Croci con manubri 3 x 12 rec. 1'
        3) Dip 3x10 rec 1'30
        Giorno 2: Dorso
        - Trazioni 4x6 rec 2'
        - Rematore bilanciere 4 x 10/8/6/6 120"
      `),
    );
    expect(r.days.map((d) => d.name)).toEqual(['Giorno 1 – Petto e tricipiti', 'Giorno 2: Dorso']);
    expect(
      r.days.flatMap((d) => d.items.map(({ name, sets, reps, rest }) => [name, sets, reps, rest])),
    ).toEqual([
      ['Panca piana', 4, '8–10', 90],
      ['Croci con manubri', 3, '12', 60],
      ['Dip', 3, '10', 90],
      ['Trazioni', 4, '6', 120],
      ['Rematore bilanciere', 4, '6–10', 120],
    ]);
    expect(r.days.flatMap((d) => d.items).every((i) => !i.uncertain)).toBe(true);
    expect(r.skipped).toEqual(['SCHEDA DI ALLENAMENTO']);
  });

  it('legge una tabella a colonne e il recupero comune', () => {
    expect(
      items(`
        Esercizio Serie Ripetizioni Recupero
        Squat 5 5 3'
        Leg press 4 10-12 90
        Leg curl 3 12
        Recupero 60" tra le serie
      `),
    ).toEqual([
      ['Squat', 5, '5', 180],
      ['Leg press', 4, '10–12', 90],
      ['Leg curl', 3, '12', 60],
    ]);
  });

  it('applica il recupero comune agli esercizi che non lo indicano', () => {
    expect(
      items(`
        Giorno A
        Recupero 75 sec
        Military press 4x8
        Alzate laterali 3x15 rec 45"
      `),
    ).toEqual([
      ['Military press', 4, '8', 75],
      ['Alzate laterali', 3, '15', 45],
    ]);
  });

  it('unisce il nome con le serie scritte sulla riga sotto', () => {
    expect(
      items(`
        Distensioni su panca inclinata
        3x10 rec 90"
      `),
    ).toEqual([['Distensioni su panca inclinata', 3, '10', 90]]);
  });

  it('capisce "serie da", le ripetizioni sole e le maiuscole', () => {
    expect(
      items(`
        STACCO RUMENO 3 serie da 10 ripetizioni
        Curl manubri 12 rip
        Plank 3x30" rec 30"
      `),
    ).toEqual([
      ['Stacco rumeno', 3, '10', 90],
      ['Curl manubri', 3, '12', 90],
      ['Plank', 3, '30', 30],
    ]);
  });

  it('segna come da verificare ciò che ha dovuto indovinare', () => {
    const r = parsePlan(
      rows(`
        Crunch 3 x max
        Curl manubri 12 rip
        Panca 4x8
      `),
    );
    expect(r.days[0].items.map((i) => i.uncertain)).toEqual([true, true, false]);
    expect(parsePlan(rows('Panca 4x8', 0.2)).days[0].items[0].uncertain).toBe(true);
  });

  it('riconosce i giorni della settimana e le giornate a lettera', () => {
    const r = parsePlan(
      rows(`
        Lunedì e giovedì
        Squat 4x8
        B)
        Panca 4x8
      `),
    );
    expect(r.days.map((d) => [d.name, d.weekdays])).toEqual([
      ['Lunedì e giovedì', [0, 3]],
      ['Giornata B', []],
    ]);
  });

  it('corregge gli errori tipici della lettura', () => {
    expect(items('Panca piana 4×1O rec 9O”')).toEqual([['Panca piana', 4, '10', 90]]);
  });

  it('legge le cifre scambiate per lettere da Vision', () => {
    expect(items('Leg press 4 x l0\nCurl 3xI2 rec 6O"')).toEqual([
      ['Leg press', 4, '10', 90],
      ['Curl', 3, '12', 60],
    ]);
  });

  it('applica a tutta la scheda la nota sul recupero scritta in fondo', () => {
    expect(
      items(`
        Giorno 1
        Panca 4x8 rec 2'
        Croci 3x12
        Giorno 2
        Squat 5x5
        Dove non indicato: recupero 75" tra le serie
      `),
    ).toEqual([
      ['Panca', 4, '8', 120],
      ['Croci', 3, '12', 75],
      ['Squat', 5, '5', 75],
    ]);
  });

  it('legge il testo reale restituito da Vision per una scheda di prova', () => {
    // Output of VNRecognizeTextRequest on a sample card: note "rec l'" and "I. Squat".
    expect(
      items(`
        SCHEDA DI ALLENAMENTO
        Giorno 1 - Petto e tricipiti
        1. Panca piana 4x8-10 rec 90"
        2. Croci con manubri 3 x 12 rec l'
        3. Dip alle parallele 3x10 rec 1'30"
        4. French press 3x12
        Giorno 2 - Dorso e bicipiti
        1. Trazioni alla sbarra 4x6 rec 2'
        2. Rematore bilanciere 4x12/10/8/6 rec 90"
        3. Lat machine 3x10-12
        4. Curl manubri 3 serie da 12
        Giorno 3 - Gambe
        I. Squat 5x5 rec 3'
        2. Leg press 4x10
        3. Crunch 3 x max
        Dove non indicato: recupero 75" tra le serie
      `),
    ).toEqual([
      ['Panca piana', 4, '8–10', 90],
      ['Croci con manubri', 3, '12', 60],
      ['Dip alle parallele', 3, '10', 90],
      ['French press', 3, '12', 75],
      ['Trazioni alla sbarra', 4, '6', 120],
      ['Rematore bilanciere', 4, '6–12', 90],
      ['Lat machine', 3, '10–12', 75],
      ['Curl manubri', 3, '12', 75],
      ['Squat', 5, '5', 180],
      ['Leg press', 4, '10', 75],
      ['Crunch', 3, '10', 75],
    ]);
  });

  it('segnala un recupero che Vision non è riuscito a leggere', () => {
    // On iOS Vision read "rec 1'" as "rec \"'": the digit is gone.
    const [item] = parsePlan(rows(`2. Croci con manubri 3 x 12 rec "'`)).days[0].items;
    expect([item.name, item.sets, item.reps, item.rest, item.uncertain]).toEqual([
      'Croci con manubri',
      3,
      '12',
      90,
      true,
    ]);
  });

  it('ignora il carico e non confonde i gradi con le serie', () => {
    expect(items('Panca inclinata 30° 4x8 80kg')).toEqual([['Panca inclinata 30°', 4, '8', 90]]);
  });

  it('non trova nulla in una foto senza esercizi', () => {
    const r = parsePlan(rows('Palestra Fitness Club\nNome: Mario\nData 12/03'));
    expect(r.days).toEqual([]);
  });
});

describe('groupRows', () => {
  it('ricompone le colonne di una tabella nella stessa riga', () => {
    const l = (text: string, x: number, y: number): OcrLine => ({
      text,
      confidence: 0.9,
      x,
      y,
      width: 0.1,
      height: 0.03,
    });
    const r = groupRows([
      l('4', 0.5, 0.101),
      l('Panca', 0.1, 0.1),
      l('8', 0.6, 0.099),
      l('Squat', 0.1, 0.2),
      l('5x5', 0.5, 0.205),
    ]);
    expect(r.map((x) => x.text)).toEqual(['Panca 4 8', 'Squat 5x5']);
  });
});

describe('applyScan', () => {
  const exercises: Exercise[] = [
    { id: 'e1', name: 'Panca piana', archived: false },
    { id: 'e2', name: 'Lat machine', archived: true },
  ];
  const program: Program = { id: 'p', name: 'La tua prima scheda', demo: true, days: [] };
  const scan = parsePlan(
    rows('Giorno 1\nPANCA PIANA 4x8\nLat machina 3x10\nCurl 3 x max\nGiorno 2\nPanca piana 3x5'),
  );

  it('riusa gli esercizi esistenti, anche con una lettera sbagliata', () => {
    const r = applyScan(program, exercises, scan, 'replace');
    const ids = r.program.days.flatMap((d) => d.prescriptions.map((p) => p.exerciseId));
    expect(ids.slice(0, 2)).toEqual(['e1', 'e2']);
    expect(ids[3]).toBe('e1');
    expect(r.exercises).toHaveLength(3);
    expect(r.program.demo).toBe(false);
    expect(r.program.name).toBe('Scheda importata');
    expect(r.uncertain).toHaveLength(1);
    expect(() => validateProgram(r.program, r.exercises)).not.toThrow();
  });

  it('in aggiunta mantiene le giornate esistenti', () => {
    const own = {
      ...program,
      demo: false,
      name: 'Mia',
      days: [{ id: 'd', name: 'X', weekdays: [], prescriptions: [] }],
    };
    const r = applyScan(own, exercises, scan, 'append');
    expect(r.program.days.map((d) => d.name)).toEqual(['X', 'Giorno 1', 'Giorno 2']);
    expect(r.program.name).toBe('Mia');
  });

  it('non abbina nomi brevi solo simili', () => {
    expect(matchExercise('Dip', [{ id: 'x', name: 'Dips', archived: false }])).toBeUndefined();
  });
});
