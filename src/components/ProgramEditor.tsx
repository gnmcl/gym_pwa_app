import { useRef, useState } from 'react';
import type { AppData, Program, Exercise, Day } from '../core/model';
import { clone, id, activeSession } from '../core/model';
import { validateProgram } from '../core/logic';
import { Button, Icon, Modal } from './ui';
const weekdays = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
export function ProgramEditor({
  data,
  onSave,
  onDirty,
  busy,
}: {
  data: AppData;
  onSave: (p: Program, e: Exercise[]) => Promise<boolean>;
  onDirty: (dirty: boolean) => void;
  busy: boolean;
}) {
  const [program, setProgram] = useState<Program>(() =>
    clone(data.program ?? { id: id(), name: 'La mia scheda', demo: false, days: [] }),
  );
  const [exercises, setExercises] = useState(() => clone(data.exercises));
  const [error, setError] = useState(''),
    [saved, setSaved] = useState(false),
    [remove, setRemove] = useState<{ title: string; action: () => void } | null>(null);
  const editVersion = useRef(0);
  function change(fn: (p: Program) => void) {
    editVersion.current++;
    setProgram((p) => {
      const n = clone(p);
      fn(n);
      return n;
    });
    setSaved(false);
    onDirty(true);
  }
  function editDay(dayId: string, fn: (d: Day) => void) {
    change((p) => fn(p.days.find((d) => d.id === dayId)!));
  }
  function move<T>(arr: T[], index: number, delta: number) {
    const next = index + delta;
    if (next >= 0 && next < arr.length) [arr[index], arr[next]] = [arr[next], arr[index]];
  }
  function addExercise(dayId: string, exerciseId?: string) {
    let eid = exerciseId;
    if (!eid) {
      eid = id();
      setExercises((es) => [...es, { id: eid!, name: '', archived: false }]);
    }
    editDay(dayId, (d) =>
      d.prescriptions.push({ id: id(), exerciseId: eid!, sets: 3, reps: '8–12', rest: 90 }),
    );
  }
  async function save() {
    setError('');
    const savingVersion = editVersion.current;
    try {
      validateProgram(program, exercises);
      const used = new Set(program.days.flatMap((d) => d.prescriptions.map((p) => p.exerciseId)));
      const ok = await onSave(
        program,
        exercises.flatMap((e) => {
          if (!e.name.trim() && !used.has(e.id)) {
            const previous = data.exercises.find((x) => x.id === e.id);
            const snapshot = data.sessions
              .flatMap((s) => s.exercises)
              .find((x) => x.exerciseId === e.id);
            const name = previous?.name.trim() || snapshot?.name;
            return name ? [{ ...e, name, archived: true }] : [];
          }
          return [{ ...e, archived: !used.has(e.id) }];
        }),
      );
      if (ok && savingVersion === editVersion.current) {
        setSaved(true);
        onDirty(false);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>La tua scheda.</h1>
          <p>Organizza le giornate. Al resto pensi in palestra.</p>
        </div>
        {program.demo && <span className="badge">Scheda dimostrativa</span>}
      </div>
      {activeSession(data) && (
        <p className="notice">
          Le modifiche valgono dal prossimo allenamento. La sessione in corso conserva la sua scheda
          originale.
        </p>
      )}
      <label className="program-name">
        Nome della scheda
        <input
          value={program.name}
          maxLength={150}
          onChange={(e) =>
            change((p) => {
              p.name = e.target.value;
            })
          }
        />
      </label>
      {program.days.map((day, di) => (
        <section className="editor-day" key={day.id}>
          <div className="day-editor-heading">
            <label>
              Giornata {di + 1}
              <input
                aria-label={`Nome giornata ${di + 1}`}
                value={day.name}
                maxLength={150}
                onChange={(e) =>
                  editDay(day.id, (d) => {
                    d.name = e.target.value;
                  })
                }
              />
            </label>
            <div className="row">
              <Button
                variant="ghost"
                aria-label={`Sposta su ${day.name}`}
                disabled={!di}
                onClick={() => change((p) => move(p.days, di, -1))}
              >
                <Icon name="up" />
              </Button>
              <Button
                variant="ghost"
                aria-label={`Sposta giù ${day.name}`}
                disabled={di === program.days.length - 1}
                onClick={() => change((p) => move(p.days, di, 1))}
              >
                <Icon name="down" />
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  setRemove({
                    title: `Rimuovere ${day.name}?`,
                    action: () =>
                      change((p) => {
                        p.days = p.days.filter((d) => d.id !== day.id);
                      }),
                  })
                }
              >
                Rimuovi giornata
              </Button>
            </div>
          </div>
          <fieldset className="weekday-field">
            <legend>
              Giorni della settimana <span>(facoltativo)</span>
            </legend>
            <div className="weekdays">
              {weekdays.map((w, idx) => (
                <label key={w}>
                  <input
                    type="checkbox"
                    checked={day.weekdays.includes(idx)}
                    onChange={() =>
                      editDay(day.id, (d) => {
                        d.weekdays = d.weekdays.includes(idx)
                          ? d.weekdays.filter((x) => x !== idx)
                          : [...d.weekdays, idx].sort();
                      })
                    }
                  />
                  <span>{w}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="prescriptions">
            {day.prescriptions.map((p, pi) => {
              const ex = exercises.find((e) => e.id === p.exerciseId)!;
              return (
                <div className="prescription" key={p.id}>
                  <div className="row between">
                    <span className="muted">Esercizio {pi + 1}</span>
                    <div className="row compact">
                      <Button
                        variant="ghost"
                        aria-label={`Sposta su esercizio ${pi + 1} di ${day.name}`}
                        disabled={!pi}
                        onClick={() => editDay(day.id, (d) => move(d.prescriptions, pi, -1))}
                      >
                        <Icon name="up" />
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={`Sposta giù esercizio ${pi + 1} di ${day.name}`}
                        disabled={pi === day.prescriptions.length - 1}
                        onClick={() => editDay(day.id, (d) => move(d.prescriptions, pi, 1))}
                      >
                        <Icon name="down" />
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={`Rimuovi ${ex.name || 'esercizio'}`}
                        onClick={() =>
                          editDay(day.id, (d) => {
                            d.prescriptions = d.prescriptions.filter((x) => x.id !== p.id);
                          })
                        }
                      >
                        <Icon name="close" />
                      </Button>
                    </div>
                  </div>
                  <label>
                    Nome esercizio
                    <input
                      value={ex.name}
                      placeholder="Es. Panca piana"
                      maxLength={200}
                      onChange={(e) => {
                        editVersion.current++;
                        setExercises((es) =>
                          es.map((x) => (x.id === ex.id ? { ...x, name: e.target.value } : x)),
                        );
                        setSaved(false);
                        onDirty(true);
                      }}
                    />
                  </label>
                  <div className="prescription-fields">
                    <label>
                      Serie
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={p.sets || ''}
                        onChange={(e) =>
                          editDay(day.id, (d) => {
                            d.prescriptions[pi].sets = Number(e.target.value);
                          })
                        }
                      />
                    </label>
                    <label>
                      Ripetizioni
                      <input
                        value={p.reps}
                        placeholder="8–12"
                        maxLength={30}
                        onChange={(e) =>
                          editDay(day.id, (d) => {
                            d.prescriptions[pi].reps = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label>
                      Recupero (s)
                      <input
                        type="number"
                        min="0"
                        max="3600"
                        value={p.rest}
                        onChange={(e) =>
                          editDay(day.id, (d) => {
                            d.prescriptions[pi].rest = Number(e.target.value);
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="editor-add">
            <Button onClick={() => addExercise(day.id)}>
              <Icon name="plus" /> Nuovo esercizio
            </Button>
            {exercises.some((e) => e.name.trim()) && (
              <label>
                Riutilizza un esercizio
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) addExercise(day.id, e.target.value);
                  }}
                >
                  <option value="">Scegli dall’elenco</option>
                  {exercises
                    .filter((e) => e.name.trim())
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </div>
        </section>
      ))}
      {!program.days.length && (
        <div className="empty">
          <h2>Da quale giornata cominci?</h2>
          <p>Aggiungi una giornata, poi gli esercizi e le serie previste.</p>
        </div>
      )}
      <Button
        onClick={() =>
          change((p) =>
            p.days.push({
              id: id(),
              name: `Giornata ${p.days.length + 1}`,
              weekdays: [],
              prescriptions: [],
            }),
          )
        }
      >
        <Icon name="plus" /> Aggiungi giornata
      </Button>
      <div className="editor-save">
        <div aria-live="polite">
          {error ? (
            <p className="error-text" role="alert">
              {error}
            </p>
          ) : saved ? (
            <p className="success-text">Scheda salvata.</p>
          ) : (
            <p className="muted">Salva per applicare le modifiche.</p>
          )}
        </div>
        <Button variant="primary" onClick={() => void save()} disabled={busy}>
          Salva scheda <Icon name="check" />
        </Button>
      </div>
      {remove && (
        <Modal title={remove.title} onClose={() => setRemove(null)}>
          <p>
            La giornata verrà rimossa al salvataggio della scheda. Lo storico rimane disponibile.
          </p>
          <div className="actions">
            <Button onClick={() => setRemove(null)}>Mantieni</Button>
            <Button
              variant="danger"
              onClick={() => {
                remove.action();
                setRemove(null);
              }}
            >
              Rimuovi giornata
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
