import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { AppData, Session } from './core/model';
import { activeSession, clone } from './core/model';
import { SerieDB, readData } from './core/database';
import { Store, message } from './core/store';
import { deleteProgram, demoProgram, startSession } from './core/logic';
import { downloadBackup } from './core/backup';
import { usePWA } from './core/pwa';
import { syncRestActivity } from './core/liveActivity';
import { Button, Icon, Modal, FeedbackContext } from './components/ui';
import { Home } from './components/Home';
import { ProgramEditor } from './components/ProgramEditor';
import { SessionSummary, SessionView } from './components/SessionView';
import { History } from './components/History';
import { Settings } from './components/Settings';
const store = new Store(new SerieDB());
type Tab = 'workout' | 'plan' | 'history' | 'settings';
export default function App() {
  useSyncExternalStore(store.subscribe, store.snapshot);
  const [tab, setTab] = useState<Tab>('workout'),
    [inSession, setInSession] = useState(false),
    [error, setError] = useState(''),
    [summary, setSummary] = useState<Session | null>(null),
    [dirty, setDirty] = useState(false),
    [editorKey, setEditorKey] = useState(0),
    [pendingTab, setPendingTab] = useState<Tab | null>(null);
  const pwa = usePWA(async () => {
      if (dirty || store.status !== 'saved' || activeSession(store.data)) return false;
      const latest = await readData(store.db);
      return !activeSession(latest.data) && !dirty && store.status === 'saved';
    }),
    data = store.data,
    busy = store.status === 'saving' || store.status === 'error',
    active = activeSession(data);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    void store.load().catch(() => {});
  }, []);
  useEffect(() => syncRestActivity(store), []);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty || store.status === 'saving' || store.status === 'error') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  useEffect(() => {
    main.current?.focus();
    window.scrollTo(0, 0);
  }, [tab, inSession]);
  async function act(fn: (d: AppData) => void, optimistic = false) {
    setError('');
    try {
      await store.run(fn, optimistic);
      return true;
    } catch (e) {
      setError(message(e));
      return false;
    }
  }
  function navigate(target: Tab) {
    if (tab === 'plan' && dirty && target !== 'plan') {
      setPendingTab(target);
      return;
    }
    setTab(target);
    setSummary(null);
  }
  if (!store.loaded)
    return (
      <main className="boot">
        <div className="wordmark">
          serie<span>.</span>
        </div>
        {store.status === 'error' ? (
          <>
            <h1>Non riesco a leggere i tuoi dati.</h1>
            <p role="alert">{store.error}</p>
            <p>Il database non è stato sostituito. Riprova a leggerlo.</p>
            <Button onClick={() => void store.load().catch(() => {})}>Riprova</Button>
          </>
        ) : (
          <p role="status">Apro la tua scheda…</p>
        )}
      </main>
    );
  return (
    <FeedbackContext.Provider
      value={{
        error: store.error || error,
        failed: store.status === 'error',
        retry: async () => {
          try {
            await store.retry();
            setError('');
          } catch (e) {
            setError(message(e));
          }
        },
      }}
    >
      <div className="app-shell">
        <a className="skip-link" href="#main">
          Vai al contenuto
        </a>
        <header className="app-header">
          <button
            className="wordmark"
            onClick={() => navigate('workout')}
            aria-label="Serie, vai all’allenamento"
          >
            serie<span>.</span>
          </button>
          <div className="header-right">
            <span className={`save-status ${store.status}`} role="status">
              {store.status === 'saving'
                ? 'Salvataggio…'
                : store.status === 'error'
                  ? 'Salvataggio non riuscito'
                  : 'Salvato'}
            </span>
            <button
              className={`settings-button ${tab === 'settings' ? 'active' : ''}`}
              aria-label="Impostazioni"
              aria-pressed={tab === 'settings'}
              onClick={() => navigate('settings')}
            >
              <Icon name="settings" />
            </button>
          </div>
        </header>
        <nav className="main-nav" aria-label="Navigazione principale">
          {(
            [
              { id: 'workout', label: 'Allenamento' },
              { id: 'plan', label: 'Scheda' },
              { id: 'history', label: 'Storico' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              className={tab === item.id ? 'active' : ''}
              aria-current={tab === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              <Icon name={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
          <div className="nav-footer">
            Una serie alla volta.<span>Salvato sul tuo dispositivo.</span>
          </div>
        </nav>
        <main id="main" ref={main} tabIndex={-1} className="main-content">
          {(error || store.status === 'error') && (
            <div className="error-banner" role="alert">
              <div>
                <strong>
                  {store.status === 'error'
                    ? 'Salvataggio non riuscito'
                    : 'Controlla questa operazione'}
                </strong>
                <p>{store.error || error}</p>
              </div>
              {store.status === 'error' ? (
                <div className="actions">
                  <Button
                    onClick={() =>
                      void store
                        .retry()
                        .then(() => setError(''))
                        .catch((e) => setError(message(e)))
                    }
                  >
                    Riprova
                  </Button>
                  <Button onClick={() => downloadBackup(data, 'serie-input-non-salvati')}>
                    Esporta gli input
                  </Button>
                  <Button onClick={() => location.reload()}>Ricarica dati salvati</Button>
                </div>
              ) : (
                <Button variant="ghost" aria-label="Chiudi messaggio" onClick={() => setError('')}>
                  <Icon name="close" />
                </Button>
              )}
            </div>
          )}
          {tab === 'workout' &&
            (summary ? (
              <>
                <Button variant="ghost" onClick={() => setSummary(null)}>
                  <Icon name="back" /> Allenamento
                </Button>
                <div className="page-heading">
                  <div>
                    <h1>Riepilogo allenamento</h1>
                    <p>Allenamento salvato. Anche oggi, una serie alla volta.</p>
                  </div>
                </div>
                <SessionSummary session={summary} />
                <Button
                  variant="primary"
                  onClick={() => {
                    setSummary(null);
                    setTab('history');
                  }}
                >
                  Vai allo storico <Icon name="arrow" />
                </Button>
              </>
            ) : inSession && active ? (
              <SessionView
                data={data}
                busy={busy}
                act={act}
                onFinished={(s) => {
                  setInSession(false);
                  setSummary(s);
                }}
                onBack={() => setInSession(false)}
              />
            ) : (
              <Home
                data={data}
                onCreate={() => navigate('plan')}
                onDemo={() =>
                  void act((d) => {
                    const demo = demoProgram();
                    d.program = demo.program;
                    d.exercises = demo.exercises;
                  })
                }
                onStart={(id) => {
                  void act((d) => startSession(d, id)).then((ok) => {
                    if (ok) setInSession(true);
                  });
                }}
                onResume={() => setInSession(true)}
              />
            ))}
          {tab === 'plan' && (
            <ProgramEditor
              key={editorKey}
              data={data}
              busy={busy}
              onDirty={setDirty}
              onSave={(program, exercises) =>
                act((d) => {
                  d.program = clone(program);
                  d.exercises = clone(exercises);
                })
              }
              onDelete={() =>
                act(deleteProgram).then((ok) => {
                  if (ok) {
                    setDirty(false);
                    setEditorKey((k) => k + 1);
                    setTab('workout');
                  }
                  return ok;
                })
              }
            />
          )}
          {tab === 'history' && <History data={data} />}
          {tab === 'settings' && (
            <Settings
              data={data}
              busy={busy}
              act={act}
              dirty={dirty}
              pwa={pwa}
              onImported={() => {
                setEditorKey((k) => k + 1);
                setInSession(false);
                setSummary(null);
                setDirty(false);
                setTab('workout');
              }}
            />
          )}
        </main>
        {pendingTab && (
          <Modal title="Modifiche da salvare" onClose={() => setPendingTab(null)}>
            <p>
              Le modifiche alla scheda non sono ancora salvate. Puoi tornare all’editor oppure
              uscire e scartarle.
            </p>
            <div className="actions">
              <Button variant="primary" onClick={() => setPendingTab(null)}>
                Torna alla scheda
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setDirty(false);
                  setTab(pendingTab);
                  setPendingTab(null);
                  setEditorKey((k) => k + 1);
                }}
              >
                Scarta modifiche ed esci
              </Button>
            </div>
          </Modal>
        )}
      </div>
    </FeedbackContext.Provider>
  );
}
