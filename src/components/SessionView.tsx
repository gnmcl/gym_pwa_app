import { useEffect, useRef, useState } from 'react';
import type { AppData, RecordedSet, Session } from '../core/model';
import { activeSession, completedCount, remainingSeconds } from '../core/model';
import {
  amendSet,
  changeRest,
  confirmSet,
  finishSession,
  previousSet,
  undoSet,
} from '../core/logic';
import { BackButton, Button, Icon, Modal, clock, number, dateLabel } from './ui';
import { confirmTap, restEndVibration } from '../core/native';
type Act = (fn: (d: AppData) => void, optimistic?: boolean) => Promise<boolean>;
export function SessionSummary({ session }: { session: Session }) {
  const count = completedCount(session),
    missing = session.sets.length - count;
  return (
    <>
      <p className="muted">
        {dateLabel(session.localDate)} · {session.dayName}
      </p>
      <div className="summary-stats">
        <div>
          <strong>
            {count}
            <span>/{session.sets.length}</span>
          </strong>
          <span>serie completate</span>
        </div>
        <div>
          <strong>
            {Math.max(1, Math.round(((session.endedAt ?? Date.now()) - session.startedAt) / 60000))}
            <span> min</span>
          </strong>
          <span>durata trascorsa</span>
        </div>
      </div>
      {missing > 0 && (
        <p className="notice">
          {missing} {missing === 1 ? 'serie non svolta' : 'serie non svolte'}.
        </p>
      )}
      <div className="summary-exercises">
        {session.exercises.map((ex) => (
          <section key={ex.id}>
            <h3>{ex.name}</h3>
            <ul>
              {session.sets
                .filter((s) => s.prescriptionId === ex.id)
                .map((s) => (
                  <li key={s.id}>
                    <span>Serie {s.position + 1}</span>
                    <strong>
                      {s.value ? `${number(s.value.weight)} kg × ${s.value.reps}` : 'Non svolta'}
                    </strong>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
function RestTimer({ data, act, busy }: { data: AppData; act: Act; busy: boolean }) {
  const [now, setNow] = useState(Date.now()),
    [custom, setCustom] = useState('90'),
    [showCustom, setShowCustom] = useState(false),
    [error, setError] = useState('');
  const notified = useRef<string>('');
  const rest = data.rest,
    remaining = remainingSeconds(rest, now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const t = setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, []);
  useEffect(() => {
    if (!rest || remaining > 0 || document.hidden) return;
    const key = `${rest.setId}:${rest.endsAt}`;
    if (notified.current === key) return;
    notified.current = key;
    if (data.preferences.vibration) restEndVibration();
    if (data.preferences.sound && 'AudioContext' in window) {
      try {
        const ctx = new AudioContext(),
          osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.frequency.value = 740;
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
        osc.onended = () => void ctx.close();
      } catch {
        /* Visual feedback is always available. */
      }
    }
  }, [rest, remaining, data.preferences]);
  if (!rest) return null;
  return (
    <aside
      className={`rest-panel ${remaining === 0 ? 'rest-done' : ''}`}
      aria-label="Timer di recupero"
    >
      <div className="rest-top">
        <div className="row">
          <Icon name="clock" />
          <div>
            <span className="rest-label" role="status">
              {remaining ? 'Recupero' : 'Recupero terminato'}
            </span>
            <strong className="timer" aria-label={`${remaining} secondi rimanenti`}>
              {clock(remaining)}
            </strong>
          </div>
        </div>
        <div className="row compact">
          <Button
            disabled={busy}
            onClick={() =>
              void act((d) => {
                if (d.rest) d.rest.endsAt += 15000;
              })
            }
          >
            +15 s
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() =>
              void act((d) => {
                d.rest = null;
              })
            }
          >
            Salta
          </Button>
        </div>
      </div>
      <div className="rest-presets">
        {[60, 90, 120].map((s) => (
          <button disabled={busy} key={s} onClick={() => void act((d) => changeRest(d, s))}>
            {s} s
          </button>
        ))}
        <button onClick={() => setShowCustom(!showCustom)} aria-expanded={showCustom}>
          Personalizza
        </button>
      </div>
      {showCustom && (
        <form
          className="row custom-rest"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(custom);
            if (!custom || !Number.isInteger(n) || n < 0 || n > 3600) {
              setError('Inserisci da 0 a 3.600 secondi.');
              return;
            }
            setError('');
            void act((d) => changeRest(d, n));
          }}
        >
          <label>
            Secondi
            <input inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value)} />
          </label>
          <Button type="submit" disabled={busy}>
            Imposta
          </Button>
          {error && <span role="alert">{error}</span>}
        </form>
      )}
    </aside>
  );
}
function SetForm({
  set,
  previous,
  act,
  busy,
}: {
  set: RecordedSet;
  previous: ReturnType<typeof previousSet>;
  act: Act;
  busy: boolean;
}) {
  const [weight, setWeight] = useState(set.draft.weight),
    [reps, setReps] = useState(set.draft.reps),
    [error, setError] = useState('');
  const lock = useRef(false);
  function draft(w: string, r: string) {
    void act((d) => {
      const s = activeSession(d)?.sets.find((s) => s.id === set.id);
      if (s && !s.value) s.draft = { weight: w, reps: r };
    }, true);
  }
  async function confirm(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current || busy) return;
    lock.current = true;
    setError('');
    try {
      const ok = await act((d) => confirmSet(d, set.id, weight, reps));
      if (ok) confirmTap();
      else setError('Serie non confermata. Controlla i valori o riprova dopo il salvataggio.');
    } finally {
      lock.current = false;
    }
  }
  return (
    <form className="set-form" onSubmit={confirm}>
      <div className="row between">
        <h3>Serie {set.position + 1}</h3>
        <span className="muted">Da confermare</span>
      </div>
      <p className="previous">
        {previous ? (
          <>
            Ultima volta:{' '}
            <strong>
              {number(previous.weight)} kg × {previous.reps}
            </strong>
          </>
        ) : (
          'Prima volta: scegli il tuo carico.'
        )}
      </p>
      {previous && (
        <Button
          variant="ghost"
          className="use-previous"
          disabled={busy}
          onClick={() => {
            const w = String(previous.weight).replace('.', ','),
              r = String(previous.reps);
            setWeight(w);
            setReps(r);
            draft(w, r);
          }}
        >
          Usa i valori precedenti
        </Button>
      )}
      <div className="performance-fields">
        <label>
          Carico (kg)
          <input
            autoComplete="off"
            inputMode="decimal"
            value={weight}
            maxLength={50}
            placeholder={previous ? number(previous.weight) : '0'}
            onChange={(e) => {
              setWeight(e.target.value);
              draft(e.target.value, reps);
            }}
          />
          <small>0 per corpo libero</small>
        </label>
        <label>
          Ripetizioni
          <input
            autoComplete="off"
            inputMode="numeric"
            value={reps}
            maxLength={50}
            placeholder={previous ? String(previous.reps) : '—'}
            onChange={(e) => {
              setReps(e.target.value);
              draft(weight, e.target.value);
            }}
          />
        </label>
      </div>
      <Button variant="primary" type="submit" disabled={busy} className="confirm-button">
        <Icon name="check" /> Conferma serie
      </Button>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
export function SessionView({
  data,
  act,
  busy,
  onFinished,
  onBack,
}: {
  data: AppData;
  act: Act;
  busy: boolean;
  onFinished: (session: Session | null) => void;
  /** Back to the workout list; the session stays open and can be resumed. */
  onBack: () => void;
}) {
  const s = activeSession(data)!;
  const ex = s.exercises.find((e) => e.id === s.currentExerciseId) ?? s.exercises[0];
  const sets = s.sets.filter((x) => x.prescriptionId === ex.id),
    next = sets.find((x) => !x.value),
    count = completedCount(s);
  const [edit, setEdit] = useState<RecordedSet | null>(null),
    [ew, setEw] = useState(''),
    [er, setEr] = useState(''),
    [ending, setEnding] = useState(false),
    [endError, setEndError] = useState('');
  async function finish() {
    setEndError('');
    const copy = structuredClone(s);
    if (await act((d) => finishSession(d, true))) {
      copy.status = 'completed';
      copy.endedAt = Date.now();
      onFinished(copy);
    } else setEndError('Salvataggio non riuscito. La sessione resta aperta.');
  }
  return (
    <>
      <BackButton label="Torna agli allenamenti" onClick={onBack} />
      <div className="page-heading session-heading">
        <div>
          <h1>{s.dayName}</h1>
          <p>
            {s.programName} · {count} / {s.sets.length} serie
          </p>
        </div>
        <Button variant="danger" disabled={busy} onClick={() => setEnding(true)}>
          Termina allenamento
        </Button>
      </div>
      <progress
        className="session-progress"
        max={s.sets.length}
        value={count}
        aria-label="Avanzamento allenamento"
      />
      <div className="session-layout">
        <aside className="exercise-list" aria-label="Esercizi della sessione">
          {s.exercises.map((e, i) => {
            const done = s.sets.filter((x) => x.prescriptionId === e.id && x.value).length;
            return (
              <button
                key={e.id}
                className={e.id === ex.id ? 'selected' : ''}
                aria-current={e.id === ex.id ? 'step' : undefined}
                disabled={busy}
                onClick={() =>
                  void act((d) => {
                    activeSession(d)!.currentExerciseId = e.id;
                  })
                }
              >
                <span className="exercise-number">
                  {done === e.sets ? (
                    <Icon name="check" size={18} />
                  ) : (
                    String(i + 1).padStart(2, '0')
                  )}
                </span>
                <span className="exercise-list-name">
                  {e.name}
                  <small>
                    {e.sets} serie · {e.reps} rip.
                  </small>
                </span>
                <span className="exercise-count">
                  {done}/{e.sets}
                </span>
              </button>
            );
          })}
        </aside>
        <div className="exercise-work">
          <div className="exercise-title">
            <h2>{ex.name}</h2>
            <p>
              {ex.sets} serie <span>×</span> {ex.reps} ripetizioni <span>·</span> {ex.rest} s
              recupero
            </p>
          </div>
          <ol className="set-list">
            {sets.map((set) => (
              <li
                key={set.id}
                className={set.value ? 'is-complete' : set.id === next?.id ? 'is-next' : ''}
              >
                <span className="set-position">
                  {set.value ? <Icon name="check" size={16} /> : set.position + 1}
                </span>
                <div className="set-values">
                  {set.value ? (
                    <strong>
                      {number(set.value.weight)} kg <span>×</span> {set.value.reps}
                    </strong>
                  ) : (
                    <span>{set.id === next?.id ? 'Serie corrente' : 'Da svolgere'}</span>
                  )}
                  {!set.value && previousSet(data, ex.exerciseId, set.position) && (
                    <small>
                      Ultima volta: {number(previousSet(data, ex.exerciseId, set.position)!.weight)}{' '}
                      kg × {previousSet(data, ex.exerciseId, set.position)!.reps}
                    </small>
                  )}
                </div>
                {set.value && (
                  <div className="set-actions">
                    <Button
                      variant="ghost"
                      disabled={busy}
                      aria-label={`Modifica serie ${set.position + 1}`}
                      onClick={() => {
                        setEdit(set);
                        setEw(String(set.value!.weight).replace('.', ','));
                        setEr(String(set.value!.reps));
                      }}
                    >
                      Modifica
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      aria-label={`Annulla conferma serie ${set.position + 1}`}
                      onClick={() => void act((d) => undoSet(d, set.id))}
                    >
                      Annulla
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ol>
          {next ? (
            <SetForm
              key={next.id}
              set={next}
              previous={previousSet(data, ex.exerciseId, next.position)}
              act={act}
              busy={busy}
            />
          ) : (
            <div className="exercise-complete">
              <Icon name="check" />
              <h3>Esercizio completato.</h3>
              <p>Puoi correggere le serie qui sopra o scegliere un altro esercizio.</p>
              {s.exercises.find((e) =>
                s.sets.some((x) => x.prescriptionId === e.id && !x.value),
              ) ? (
                <Button
                  variant="primary"
                  disabled={busy}
                  onClick={() =>
                    void act((d) => {
                      const session = activeSession(d)!;
                      session.currentExerciseId = session.exercises.find((e) =>
                        session.sets.some((x) => x.prescriptionId === e.id && !x.value),
                      )!.id;
                    })
                  }
                >
                  Prossimo esercizio <Icon name="arrow" />
                </Button>
              ) : (
                <Button variant="primary" disabled={busy} onClick={() => setEnding(true)}>
                  Rivedi e termina <Icon name="arrow" />
                </Button>
              )}
            </div>
          )}
          <RestTimer data={data} act={act} busy={busy} />
        </div>
      </div>
      {edit && (
        <Modal title={`Modifica serie ${edit.position + 1}`} onClose={() => setEdit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void act((d) => amendSet(d, edit.id, ew, er)).then((ok) => {
                if (ok) setEdit(null);
              });
            }}
          >
            <p>Il recupero in corso non verrà riavviato.</p>
            <div className="performance-fields">
              <label>
                Carico corretto (kg)
                <input
                  inputMode="decimal"
                  maxLength={50}
                  value={ew}
                  onChange={(e) => setEw(e.target.value)}
                />
              </label>
              <label>
                Ripetizioni corrette
                <input
                  inputMode="numeric"
                  maxLength={50}
                  value={er}
                  onChange={(e) => setEr(e.target.value)}
                />
              </label>
            </div>
            <Button variant="primary" type="submit" disabled={busy}>
              Salva correzione
            </Button>
          </form>
        </Modal>
      )}
      {ending && (
        <Modal title="Termina allenamento" onClose={() => setEnding(false)}>
          <SessionSummary session={s} />
          {endError && (
            <p role="alert" className="error-text">
              {endError}
            </p>
          )}
          <div className="actions">
            <Button onClick={() => setEnding(false)}>Riprendi</Button>
            {count ? (
              <Button variant="primary" disabled={busy} onClick={() => void finish()}>
                {count < s.sets.length ? 'Salva sessione parziale' : 'Salva allenamento'}
              </Button>
            ) : (
              <Button
                variant="danger"
                disabled={busy}
                onClick={() =>
                  void act((d) => {
                    d.sessions = d.sessions.filter((x) => x.id !== s.id);
                    d.rest = null;
                  }).then((ok) => {
                    if (ok) onFinished(null);
                  })
                }
              >
                Scarta sessione vuota
              </Button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
