import { useState } from 'react';
import type { AppData, Session } from '../core/model';
import { completedCount, weekStart } from '../core/model';
import { Button, Icon, dateLabel, number } from './ui';
import { SessionSummary } from './SessionView';
export function History({ data }: { data: AppData }) {
  const [selected, setSelected] = useState<Session | null>(null),
    [exercise, setExercise] = useState('');
  const sessions = data.sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => b.startedAt - a.startedAt);
  const exerciseNames = new Map<string, string>();
  sessions.forEach((s) =>
    s.exercises.forEach((e) => {
      if (!exerciseNames.has(e.exerciseId)) exerciseNames.set(e.exerciseId, e.name);
    }),
  );
  const weeks = new Map<string, Session[]>();
  if (exercise)
    for (const s of sessions) {
      if (
        s.exercises.some((e) => e.exerciseId === exercise) &&
        s.sets.some(
          (set) =>
            set.value &&
            s.exercises.some((e) => e.id === set.prescriptionId && e.exerciseId === exercise),
        )
      ) {
        const week = weekStart(s.localDate);
        weeks.set(week, [...(weeks.get(week) ?? []), s]);
      }
    }
  if (selected)
    return (
      <>
        <Button variant="ghost" onClick={() => setSelected(null)}>
          <Icon name="back" /> Tutto lo storico
        </Button>
        <div className="page-heading">
          <h1>{selected.dayName}</h1>
        </div>
        <SessionSummary session={selected} />
      </>
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Il tuo percorso.</h1>
          <p>Ogni serie rimane. Torna a guardarla quando serve.</p>
        </div>
        <span className="badge">
          {sessions.length} {sessions.length === 1 ? 'allenamento' : 'allenamenti'}
        </span>
      </div>
      {!sessions.length ? (
        <div className="empty history-empty">
          <Icon name="history" size={48} />
          <h2>La prima pagina è da scrivere.</h2>
          <p>
            Qui troverai gli allenamenti conclusi, con i carichi e le ripetizioni che hai
            registrato.
          </p>
        </div>
      ) : (
        <>
          <section>
            <h2>Allenamenti</h2>
            <div className="history-list">
              {sessions.map((s) => (
                <button key={s.id} onClick={() => setSelected(s)}>
                  <div className="history-date">
                    <strong>{new Date(s.localDate + 'T12:00:00').getDate()}</strong>
                    <span>
                      {new Date(s.localDate + 'T12:00:00').toLocaleDateString('it-IT', {
                        month: 'short',
                        year: '2-digit',
                      })}
                    </span>
                  </div>
                  <div>
                    <h3>{s.dayName}</h3>
                    <span>
                      {completedCount(s)} / {s.sets.length} serie ·{' '}
                      {Math.max(1, Math.round((s.endedAt! - s.startedAt) / 60000))} min
                    </span>
                  </div>
                  <Icon name="arrow" />
                </button>
              ))}
            </div>
          </section>
          <section className="comparison">
            <h2>Un esercizio, nel tempo.</h2>
            <p>Confronta carichi e ripetizioni settimana per settimana.</p>
            <label>
              Esercizio
              <select value={exercise} onChange={(e) => setExercise(e.target.value)}>
                <option value="">Scegli un esercizio</option>
                {[...exerciseNames].map(([eid, name]) => (
                  <option key={eid} value={eid}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {[...weeks].map(([week, items]) => (
              <section className="week-group" key={week}>
                <h3>Settimana del {dateLabel(week)}</h3>
                {items.map((s) => (
                  <div key={s.id} className="comparison-row">
                    <span>{dateLabel(s.localDate)}</span>
                    <ul>
                      {s.sets
                        .filter(
                          (set) =>
                            set.value &&
                            s.exercises.some(
                              (e) => e.id === set.prescriptionId && e.exerciseId === exercise,
                            ),
                        )
                        .map((set) => (
                          <li key={set.id}>
                            {number(set.value!.weight)} kg × {set.value!.reps}
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
          </section>
        </>
      )}
    </>
  );
}
