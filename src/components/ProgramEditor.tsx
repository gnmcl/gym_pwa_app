import { useEffect, useRef, useState } from 'react';
import type { AppData, Program, Exercise, Day } from '../core/model';
import { clone, id, activeSession } from '../core/model';
import { validateProgram } from '../core/logic';
import { applyScan } from '../core/scan';
import type { ScanResult } from '../core/scan';
import { photoImportAvailable, scanPhoto } from '../core/photoImport';
import { Button, Icon, Modal, NameInput } from './ui';
const weekdays = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
/** What the editor would save, ignoring blank exercises that no day uses. */
function snapshot(program: Program, exercises: Exercise[]) {
  const used = new Set(program.days.flatMap((d) => d.prescriptions.map((p) => p.exerciseId)));
  return JSON.stringify([program, exercises.filter((e) => e.name.trim() || used.has(e.id))]);
}
export function ProgramEditor({
  data,
  onSave,
  onDelete,
  onDirty,
  busy,
}: {
  data: AppData;
  onSave: (p: Program, e: Exercise[]) => Promise<boolean>;
  /** Deletes the saved plan for good; history stays. */
  onDelete: () => Promise<boolean>;
  onDirty: (dirty: boolean) => void;
  busy: boolean;
}) {
  const [program, setProgram] = useState<Program>(() =>
    clone(data.program ?? { id: id(), name: 'La mia scheda', demo: false, days: [] }),
  );
  const [exercises, setExercises] = useState(() => clone(data.exercises));
  const [error, setError] = useState(''),
    [saved, setSaved] = useState(false),
    [remove, setRemove] = useState<{ title: string; action: () => void } | null>(null),
    [deleting, setDeleting] = useState(false);
  const editVersion = useRef(0);
  const photoInput = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false),
    [scanError, setScanError] = useState(''),
    [scanChoice, setScanChoice] = useState<ScanResult | null>(null),
    [imported, setImported] = useState<{ days: number; items: number; skipped: string[] } | null>(
      null,
    ),
    [uncertain, setUncertain] = useState<Set<string>>(() => new Set());
  // the last saved state: the save bar shows only while the editor differs from it
  const [baseline, setBaseline] = useState(() => snapshot(program, exercises));
  const dirty = snapshot(program, exercises) !== baseline;
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  function change(fn: (p: Program) => void) {
    editVersion.current++;
    setProgram((p) => {
      const n = clone(p);
      fn(n);
      return n;
    });
    setSaved(false);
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
  async function readPhoto(file: File) {
    setScanError('');
    setScanning(true);
    try {
      const scan = await scanPhoto(file);
      if (!scan.days.length)
        setScanError(
          'Non ho trovato esercizi nella foto. Prova con una foto più nitida, dritta e ben illuminata.',
        );
      else if (!program.demo && program.days.some((d) => d.prescriptions.length))
        setScanChoice(scan);
      else importScan(scan, 'replace');
    } catch (e) {
      setScanError((e as Error).message || 'Lettura della foto non riuscita.');
    } finally {
      setScanning(false);
    }
  }
  /** Fills the editor with what the photo says; the user checks it and saves. */
  function importScan(scan: ScanResult, mode: 'replace' | 'append') {
    const result = applyScan(program, exercises, scan, mode);
    editVersion.current++;
    setProgram(result.program);
    setExercises(result.exercises);
    setUncertain(new Set(result.uncertain));
    setImported({
      days: scan.days.length,
      items: scan.days.reduce((n, d) => n + d.items.length, 0),
      skipped: scan.skipped,
    });
    setSaved(false);
    setError('');
  }
  async function save() {
    setError('');
    const savingVersion = editVersion.current;
    const savingSnapshot = snapshot(program, exercises);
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
      if (ok) setBaseline(savingSnapshot);
      if (ok && savingVersion === editVersion.current) {
        setSaved(true);
        setImported(null);
        setUncertain(new Set());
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
      {photoImportAvailable() && (
        <div className="photo-import">
          <Button onClick={() => photoInput.current?.click()} disabled={scanning || busy}>
            <Icon name="camera" /> {scanning ? 'Lettura della foto…' : 'Importa da foto'}
          </Button>
          <p className="muted">
            Fotografa la scheda della palestra: il testo viene letto sul telefono, senza inviarlo.
          </p>
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            hidden
            aria-label="Foto della scheda"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void readPhoto(file);
            }}
          />
          {scanError && (
            <p className="error-text" role="alert">
              {scanError}
            </p>
          )}
        </div>
      )}
      {imported && (
        <div className="notice import-notice" role="status">
          <p>
            Ho letto {imported.items} {imported.items === 1 ? 'esercizio' : 'esercizi'} in{' '}
            {imported.days} {imported.days === 1 ? 'giornata' : 'giornate'}. Controlla serie,
            ripetizioni e recuperi, soprattutto quelli segnati “Da verificare”, poi salva.
          </p>
          {imported.skipped.length > 0 && (
            <details>
              <summary>Righe non riconosciute ({imported.skipped.length})</summary>
              <ul>
                {imported.skipped.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      <label className="program-name">
        Nome della scheda
        <NameInput
          value={program.name}
          maxLength={150}
          onValue={(name) =>
            change((p) => {
              p.name = name;
            })
          }
        />
      </label>
      {program.days.map((day, di) => (
        <section className="editor-day" key={day.id}>
          <div className="day-editor-heading">
            <label>
              Giornata {di + 1}
              <NameInput
                aria-label={`Nome giornata ${di + 1}`}
                value={day.name}
                maxLength={150}
                onValue={(name) =>
                  editDay(day.id, (d) => {
                    d.name = name;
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
                <label key={w} title={w}>
                  <input
                    type="checkbox"
                    aria-label={w}
                    checked={day.weekdays.includes(idx)}
                    onChange={() =>
                      editDay(day.id, (d) => {
                        d.weekdays = d.weekdays.includes(idx)
                          ? d.weekdays.filter((x) => x !== idx)
                          : [...d.weekdays, idx].sort();
                      })
                    }
                  />
                  <span aria-hidden="true">{w[0]}</span>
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
                    <span className="muted">
                      Esercizio {pi + 1}
                      {uncertain.has(p.id) && <span className="badge warning">Da verificare</span>}
                    </span>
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
                    <NameInput
                      value={ex.name}
                      placeholder="Es. Panca piana"
                      maxLength={200}
                      onValue={(name) => {
                        editVersion.current++;
                        setExercises((es) => es.map((x) => (x.id === ex.id ? { ...x, name } : x)));
                        setSaved(false);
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
      {data.program && (
        <div className="editor-delete">
          <Button variant="danger" disabled={busy} onClick={() => setDeleting(true)}>
            Elimina scheda
          </Button>
        </div>
      )}
      <div className="editor-status" aria-live="polite">
        {saved && !dirty && <p className="success-text">Scheda salvata.</p>}
      </div>
      {dirty && (
        <div className="editor-save">
          <div>
            {error ? (
              <p className="error-text" role="alert">
                {error}
              </p>
            ) : (
              <p className="muted">Salva per applicare le modifiche.</p>
            )}
          </div>
          <Button variant="primary" onClick={() => void save()} disabled={busy}>
            Salva scheda <Icon name="check" />
          </Button>
        </div>
      )}
      {scanChoice && (
        <Modal title="Hai già una scheda" onClose={() => setScanChoice(null)}>
          <p>
            Vuoi sostituire le giornate attuali con quelle della foto, o aggiungerle in fondo? Nulla
            viene salvato finché non premi Salva scheda.
          </p>
          <div className="actions">
            <Button
              onClick={() => {
                importScan(scanChoice, 'append');
                setScanChoice(null);
              }}
            >
              Aggiungi in fondo
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                importScan(scanChoice, 'replace');
                setScanChoice(null);
              }}
            >
              Sostituisci
            </Button>
          </div>
        </Modal>
      )}
      {deleting && data.program && (
        <Modal title="Elimina scheda" onClose={() => setDeleting(false)}>
          {activeSession(data) ? (
            <>
              <p>C’è un allenamento in corso. Terminalo o scartalo prima di eliminare la scheda.</p>
              <div className="actions">
                <Button onClick={() => setDeleting(false)}>Ho capito</Button>
              </div>
            </>
          ) : (
            <>
              <p>
                «{data.program.name}» verrà eliminata con tutte le giornate e gli esercizi. Lo
                storico degli allenamenti resta. Non si può annullare.
              </p>
              <div className="actions">
                <Button onClick={() => setDeleting(false)}>Annulla</Button>
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() => {
                    void onDelete().then((ok) => {
                      if (!ok) setDeleting(false);
                    });
                  }}
                >
                  Elimina definitivamente
                </Button>
              </div>
            </>
          )}
        </Modal>
      )}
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
