import type { Day, Exercise, Program } from './model';
import { clone, id } from './model';

/** A piece of text found on the photo; coordinates are 0–1, origin top-left. */
export interface OcrLine {
  text: string;
  confidence: number;
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface ScanItem {
  name: string;
  sets: number;
  reps: string;
  rest: number;
  /** Something was guessed: the editor asks the user to check it. */
  uncertain: boolean;
}
export interface ScanDay {
  name: string;
  weekdays: number[];
  items: ScanItem[];
}
export interface ScanResult {
  days: ScanDay[];
  /** Lines with text that did not become a day or an exercise. */
  skipped: string[];
}
interface Row {
  text: string;
  confidence: number;
}

const DEFAULT_SETS = 3,
  DEFAULT_REPS = '10',
  DEFAULT_REST = 90;

/** Puts the pieces Vision found back into lines, so table columns read left to right. */
export function groupRows(lines: OcrLine[]): Row[] {
  const rows: { center: number; height: number; items: OcrLine[] }[] = [];
  for (const line of [...lines].sort((a, b) => a.y + a.height / 2 - (b.y + b.height / 2))) {
    if (!line.text.trim()) continue;
    const center = line.y + line.height / 2;
    const row = rows.find(
      (r) => Math.abs(r.center - center) < Math.min(r.height, line.height) * 0.6,
    );
    if (row) {
      row.items.push(line);
      row.center = row.items.reduce((s, l) => s + l.y + l.height / 2, 0) / row.items.length;
    } else rows.push({ center, height: line.height, items: [line] });
  }
  return rows
    .sort((a, b) => a.center - b.center)
    .map((r) => {
      const items = r.items.sort((a, b) => a.x - b.x);
      return {
        text: items.map((l) => l.text.trim()).join(' '),
        confidence: Math.min(...items.map((l) => l.confidence)),
      };
    });
}

// \b would treat accented letters as boundaries: "lunedì" needs its own edges.
const word = (body: string) => new RegExp(`(?<![a-zà-ü])(?:${body})(?![a-zà-ü])`, 'i');
const WEEKDAYS = [
  'lun(?:ed[iì])?',
  'mar(?:ted[iì])?',
  'mer(?:colled[iì])?',
  'gio(?:ved[iì])?',
  'ven(?:erd[iì])?',
  'sab(?:ato)?',
  'dom(?:enica)?',
].map(word);
const DAY_WORD = new RegExp(
  `^(?:giorno|giornata|day|allenamento|workout|seduta|sessione|training|luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)(?![a-zà-ü])`,
  'i',
);
const MUSCLES =
  'petto|pettorali|dorso|dorsali|schiena|spalle|deltoidi|gambe|quadricipiti|femorali|braccia|bicipiti|tricipiti|addome|addominali|core|glutei|polpacci|push|pull|legs|upper|lower|full ?body|total ?body';
const MUSCLE_LINE = new RegExp(
  `^(?:${MUSCLES})(?:\\s*(?:e|\\+|&|,|-|–|/)?\\s*(?:${MUSCLES}))*$`,
  'i',
);
const LETTER_DAY = /^(?:[A-F]|[IVX]{1,3})\s*[).:-]?$/;

/** OCR quirks: curly quotes, × for x, the letter O read in place of zero. */
function normalize(text: string) {
  return (
    text
      .replace(/[’‘`´′]/g, "'")
      .replace(/[”“″]|''/g, '"')
      .replace(/(\d)\s*[×X*]\s*(?=\d)/g, '$1x')
      // Vision often reads 1 as a lowercase l or capital I next to other digits: "4xl0".
      .replace(/(?<=^|[^a-zà-ü]|\d\s*x\s*)[lI|](?=\d|\s*['"’:])/gi, '1')
      .replace(/(?<=\d)[lI|](?=\d|\b)/g, '1')
      .replace(/(\d)[oO](?=\b|\d)/g, '$10')
      .replace(/\b[oO](?=\d)/g, '0')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/** Seconds from "90\"", "1'30", "2'", "1:30", "90 sec", "2 min". */
function seconds(text: string, bare: boolean): number | undefined {
  let m = /^(\d{1,2})\s*'\s*(\d{1,2})\s*"?$/.exec(text) ?? /^(\d{1,2}):([0-5]\d)$/.exec(text);
  if (m) return +m[1] * 60 + +m[2];
  if ((m = /^(\d{1,2}(?:[.,]5)?)\s*(?:'|min\w*|m)$/i.exec(text)))
    return Math.round(+m[1].replace(',', '.') * 60);
  if ((m = /^(\d{1,4})\s*(?:"|s|sec\w*)$/i.exec(text))) return +m[1];
  // A bare number after "rec": small ones are minutes, the rest seconds.
  if (bare && (m = /^(\d{1,4})$/.exec(text))) return +m[1] <= 5 ? +m[1] * 60 : +m[1];
}
const TIME = String.raw`\d{1,2}\s*'\s*\d{1,2}\s*"?|\d{1,2}:[0-5]\d|\d{1,2}(?:[.,]5)?\s*(?:'|min\w*)|\d{1,4}\s*(?:"|sec\w*|s\b)`;
const REST_LABELLED = new RegExp(
  String.raw`\b(?:rec(?:upero)?|pausa|riposo|rest|r)\b\.?\s*[:=]?\s*(${TIME}|\d{1,4})`,
  'i',
);
const REST_UNIT = new RegExp(`(?:^|\\s)(${TIME})(?=\\s|$|[,;)])`, 'i');
const REST_WORD = /\b(?:rec(?:upero)?|pausa|riposo|rest)\b/i;
const REPS = String.raw`\d{1,4}(?:\s*[-–/,]\s*\d{1,4})*`;
const SETS_X_REPS = new RegExp(
  String.raw`(?<![\d.,])(\d{1,2})\s*x\s*(${REPS}|max\w*|cedimento|esaurimento)`,
  'i',
);
const SETS_WORD = new RegExp(
  String.raw`(?<![\d.,])(\d{1,2})\s*(?:serie|set|sets)\b\s*(?:da|di|x|per)?\s*(?:(${REPS})\s*(?:rip\w*|reps?\b|ripetizioni)?)?`,
  'i',
);
const REPS_WORD = new RegExp(
  String.raw`(?<![\d.,])(${REPS})\s*(?:rip\w*|reps?\b|ripetizioni)`,
  'i',
);
const X_REPS = new RegExp(String.raw`(?:^|\s)x\s*(${REPS})\b`, 'i');
/** A table row: name, then sets, reps and optionally rest in their own columns. */
const COLUMNS = new RegExp(
  String.raw`^(.*[a-zà-ü].*?)\s+(\d{1,2})\s+(${REPS})(?:\s+(${TIME}|\d{1,4}))?\s*$`,
  'i',
);

function repsFrom(raw: string): { reps: string; count: number } | undefined {
  const values = raw.split(/\s*[-–/,]\s*/).map(Number);
  if (!values.length || values.some((v) => !Number.isInteger(v) || v < 1 || v > 10000)) return;
  if (values.length === 1) return { reps: String(values[0]), count: 1 };
  const lo = Math.min(...values),
    hi = Math.max(...values);
  // "8-10" is a range; "12-10-8" a pyramid, which becomes the range it spans.
  const pyramid = values.length > 2 || values[0] > values[1];
  return { reps: lo === hi ? String(lo) : `${lo}–${hi}`, count: pyramid ? values.length : 1 };
}

interface Parsed {
  name: string;
  sets?: number;
  reps?: string;
  rest?: number;
  guessed: boolean;
}

function cleanName(text: string) {
  let name = text
    .replace(/\d+(?:[.,]\d+)?\s*kg\b/gi, ' ')
    .replace(/[|:;,=_–\-.()[\]'"’\s]+$/g, '')
    .replace(
      /\b(?:serie|set|sets|rip\w*|reps?|ripetizioni|rec(?:upero)?|pausa|riposo|da|x)\b\.?\s*$/gi,
      ' ',
    )
    .replace(/[|:;,=_–\-.()[\]'"\s]+$/g, '')
    .replace(/^[|:;,=_–\-.()[\]'"\s]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Cards are often written in capitals: keep them readable in the app.
  if (name === name.toUpperCase() && /[A-Z]{3}/.test(name))
    name = name.charAt(0) + name.slice(1).toLowerCase();
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Pulls sets, reps and rest out of one line; whatever is left is the exercise name. */
function parseLine(text: string): Parsed {
  let rest: number | undefined;
  let rem = text;
  const take = (re: RegExp) => {
    const m = re.exec(rem);
    if (m) rem = rem.slice(0, m.index) + ' ' + rem.slice(m.index + m[0].length);
    return m;
  };
  let m = take(REST_LABELLED);
  if (m) rest = seconds(m[1].trim(), true);
  let sets: number | undefined, reps: string | undefined;
  let guessed = false;
  if ((m = take(SETS_X_REPS)) || (m = take(SETS_WORD))) {
    sets = +m[1];
    const r = m[2] && repsFrom(m[2]);
    if (r) reps = r.reps;
    else guessed = true;
  } else if ((m = take(REPS_WORD)) || (m = take(X_REPS))) {
    const r = repsFrom(m[1]);
    if (r) {
      reps = r.reps;
      sets = r.count > 1 ? r.count : undefined;
    }
  } else if ((m = COLUMNS.exec(rem))) {
    const r = repsFrom(m[3]);
    if (r) {
      sets = +m[2];
      reps = r.reps;
      if (m[4] && rest === undefined) rest = seconds(m[4].trim(), true);
      rem = m[1];
    }
  }
  if (rest === undefined && (m = take(REST_UNIT))) rest = seconds(m[1].trim(), false);
  // "rec" with a value Vision could not read: the rest has to be checked by hand.
  if (rest === undefined && REST_WORD.test(rem)) guessed = true;
  return { name: cleanName(rem), sets, reps, rest, guessed };
}

const hasLetters = (s: string) => (s.match(/[a-zà-ü]/gi) ?? []).length >= 2;

function headerOf(text: string): { name: string; weekdays: number[] } | undefined {
  const t = text.replace(/[:.\-–]+$/, '').trim();
  if (/\d\s*x\s*\d/i.test(t) || t.length > 60) return;
  if (!DAY_WORD.test(t) && !MUSCLE_LINE.test(t) && !LETTER_DAY.test(t)) return;
  const weekdays = WEEKDAYS.flatMap((re, i) => (re.test(t) && DAY_WORD.test(t) ? [i] : []));
  const name = cleanName(LETTER_DAY.test(t) ? `Giornata ${t.replace(/[).:-]/g, '').trim()}` : t);
  return { name, weekdays };
}

/** Turns the rows of a photographed plan into days and exercises. */
export function parsePlan(rows: Row[]): ScanResult {
  const days: (ScanDay & { fromHeader: boolean; defaultRest?: number })[] = [];
  const skipped: string[] = [];
  let globalRest: number | undefined;
  let pending: { name: string; text: string; confidence: number } | undefined;
  const current = () => {
    if (!days.length) days.push({ name: 'Giornata 1', weekdays: [], items: [], fromHeader: false });
    return days[days.length - 1];
  };
  const flush = () => {
    if (pending) skipped.push(pending.text);
    pending = undefined;
  };

  for (const row of rows) {
    const raw = row.text.trim();
    const text = normalize(raw).replace(/^(?:[-•*·>]+|(?:\d{1,2}|[lI])\s*[.)]|[a-z]\))\s+/i, '');
    if (!/[a-z0-9]/i.test(text)) continue;

    const header = headerOf(text);
    if (header) {
      flush();
      const last = days[days.length - 1];
      // "Giorno 1" followed by "Petto e tricipiti": one day, both names.
      if (
        last?.fromHeader &&
        !last.items.length &&
        MUSCLE_LINE.test(text.replace(/[:.\-–]+$/, '').trim())
      ) {
        last.name = `${last.name} – ${header.name}`;
        last.weekdays = [...new Set([...last.weekdays, ...header.weekdays])].sort();
      } else days.push({ ...header, items: [], fromHeader: true });
      continue;
    }

    const p = parseLine(text);
    const lowConfidence = row.confidence < 0.4;
    if (p.sets === undefined && p.reps === undefined) {
      if (
        p.rest !== undefined &&
        (REST_WORD.test(text) ||
          !hasLetters(p.name.replace(/\b(?:tra|fra|le|gli|serie|esercizi)\b/gi, '')))
      ) {
        // "Recupero 90'' tra le serie": at the top of a day it is that day's rest,
        // after exercises it is a note for the whole plan.
        const day = days[days.length - 1];
        if (day && !day.items.length) day.defaultRest = p.rest;
        else globalRest = p.rest;
        continue;
      }
      if (hasLetters(p.name)) {
        flush();
        pending = { name: p.name, text: raw, confidence: row.confidence };
      } else skipped.push(raw);
      continue;
    }
    // Sets and reps without a name: they belong to the name on the line above.
    let name = p.name;
    let confidence = lowConfidence;
    if (!hasLetters(name)) {
      if (!pending) {
        skipped.push(raw);
        continue;
      }
      name = pending.name;
      confidence ||= pending.confidence < 0.4;
      pending = undefined;
    } else flush();
    let sets = p.sets,
      guessed = p.guessed;
    if (sets === undefined || sets < 1 || sets > 50) {
      sets = DEFAULT_SETS;
      guessed = true;
    }
    if (p.reps === undefined) guessed = true;
    const rest = p.rest !== undefined && p.rest <= 3600 ? p.rest : undefined;
    current().items.push({
      name: name.slice(0, 200),
      sets,
      reps: p.reps ?? DEFAULT_REPS,
      rest: rest ?? -1,
      uncertain: guessed || confidence,
    });
  }
  flush();

  const result = days.filter((d) => d.items.length);
  for (const day of days.filter((d) => !d.items.length && d.fromHeader)) skipped.push(day.name);
  return {
    days: result.map((d, i) => ({
      name: (d.fromHeader ? d.name : `Giornata ${i + 1}`).slice(0, 150),
      weekdays: d.weekdays,
      items: d.items.map((item) => ({
        ...item,
        rest: item.rest >= 0 ? item.rest : (d.defaultRest ?? globalRest ?? DEFAULT_REST),
      })),
    })),
    skipped,
  };
}

const key = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function distance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++)
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

/** The existing exercise with this name, allowing for a letter or two misread. */
export function matchExercise(name: string, exercises: Exercise[]) {
  const k = key(name);
  if (!k) return;
  const exact = exercises.find((e) => key(e.name) === k);
  if (exact) return exact;
  const allowed = k.length >= 10 ? 2 : k.length >= 5 ? 1 : 0;
  if (!allowed) return;
  return exercises.find((e) => distance(key(e.name), k) <= allowed);
}

/**
 * Puts the scanned days into the program being edited, reusing exercises the
 * user already has so their history stays connected. Nothing is saved here.
 */
export function applyScan(
  program: Program,
  exercises: Exercise[],
  scan: ScanResult,
  mode: 'replace' | 'append',
) {
  const next = clone(program),
    list = clone(exercises),
    uncertain: string[] = [];
  const days: Day[] = scan.days.map((d) => ({
    id: id(),
    name: d.name,
    weekdays: d.weekdays,
    prescriptions: d.items.map((item) => {
      let exercise = matchExercise(item.name, list);
      if (!exercise) {
        exercise = { id: id(), name: item.name, archived: false };
        list.push(exercise);
      }
      const prescription = {
        id: id(),
        exerciseId: exercise.id,
        sets: item.sets,
        reps: item.reps,
        rest: item.rest,
      };
      if (item.uncertain) uncertain.push(prescription.id);
      return prescription;
    }),
  }));
  if (mode === 'replace') {
    if (next.demo || !next.name.trim()) next.name = 'Scheda importata';
    next.days = days;
  } else next.days.push(...days);
  next.demo = false;
  return { program: next, exercises: list, uncertain };
}
