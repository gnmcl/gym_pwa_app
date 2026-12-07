export interface Exercise {
  id: string;
  name: string;
  archived: boolean;
}
export interface Prescription {
  id: string;
  exerciseId: string;
  sets: number;
  reps: string;
  rest: number;
}
export interface Day {
  id: string;
  name: string;
  weekdays: number[];
  prescriptions: Prescription[];
}
export interface Program {
  id: string;
  name: string;
  demo: boolean;
  days: Day[];
}
export interface Snapshot extends Prescription {
  name: string;
}
export interface RecordedSet {
  id: string;
  prescriptionId: string;
  position: number;
  draft: { weight: string; reps: string };
  value?: { weight: number; reps: number };
  confirmedAt?: number;
}
export interface Session {
  id: string;
  programId: string;
  dayId: string;
  programName: string;
  dayName: string;
  status: 'active' | 'completed';
  startedAt: number;
  endedAt?: number;
  localDate: string;
  exercises: Snapshot[];
  sets: RecordedSet[];
  currentExerciseId: string;
}
export interface Rest {
  sessionId: string;
  setId: string;
  duration: number;
  endsAt: number;
}
export interface AppData {
  program: Program | null;
  exercises: Exercise[];
  sessions: Session[];
  rest: Rest | null;
  preferences: { sound: boolean; vibration: boolean };
}
export interface Backup {
  app: 'serie';
  schemaVersion: 1;
  exportedAt: string;
  data: AppData;
}
export const id = () => crypto.randomUUID();
export const emptyData = (): AppData => ({
  program: null,
  exercises: [],
  sessions: [],
  rest: null,
  preferences: { sound: false, vibration: false },
});
export const activeSession = (d: AppData) => d.sessions.find((s) => s.status === 'active');
export const clone = <T>(v: T): T => structuredClone(v);
export const localDate = (time = Date.now()) => {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const weekStart = (date: string) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return localDate(d.getTime());
};
export const completedCount = (s: Session) => s.sets.filter((x) => x.value).length;
export const remainingSeconds = (rest: Rest | null, now = Date.now()) =>
  rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;
