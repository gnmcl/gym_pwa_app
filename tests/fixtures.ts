import { emptyData } from '../src/core/model';
export function fixture() {
  const d = emptyData();
  d.exercises = [{ id: 'ex', name: 'Squat', archived: false }];
  d.program = {
    id: 'p',
    name: 'Forza',
    demo: false,
    days: [
      {
        id: 'day',
        name: 'Gambe',
        weekdays: [0],
        prescriptions: [{ id: 'rx', exerciseId: 'ex', sets: 2, reps: '8–10', rest: 90 }],
      },
    ],
  };
  return d;
}
