import { useState } from 'react';
import type { AppData, Backup } from '../core/model';
import { activeSession } from '../core/model';
import { parseBackup } from '../core/backup';
import { exportBackup, vibrationAvailable } from '../core/native';
import type { PWAState } from '../core/pwa';
import { Button, Icon, Modal } from './ui';
export function Settings({
  data,
  act,
  pwa,
  busy,
  dirty,
  onImported,
}: {
  data: AppData;
  act: (fn: (d: AppData) => void) => Promise<boolean>;
  pwa: PWAState;
  busy: boolean;
  dirty: boolean;
  onImported: () => void;
}) {
  const [backup, setBackup] = useState<Backup | null>(null),
    [error, setError] = useState(''),
    [reading, setReading] = useState(false);
  const active = activeSession(data);
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  async function read(file: File) {
    setError('');
    setReading(true);
    try {
      if (file.size > 20_000_000) throw new Error('Il backup supera il limite di 20 MB.');
      setBackup(parseBackup(await file.text()));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setReading(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Il tuo spazio.</h1>
          <p>Dati, avvisi e app. Tutto sotto controllo.</p>
        </div>
      </div>
      <section className="settings-section">
        <h2>I tuoi dati restano qui.</h2>
        <p>
          {pwa.native
            ? 'Serie salva i dati solo su questo iPhone, senza account e senza server. Eliminare l’app li cancella. Un backup ti permette di recuperarli o trasferirli.'
            : 'Serie salva i dati in questo browser, su questo dispositivo e all’indirizzo dell’app. Cancellare i dati del sito può eliminarli. Un backup ti permette di recuperarli o trasferirli.'}
        </p>
        <div className="actions">
          <Button
            disabled={busy}
            onClick={() => {
              setError('');
              exportBackup(data).catch(() => setError('Backup non esportato. Riprova.'));
            }}
          >
            <Icon name="download" /> Esporta backup JSON
          </Button>
          <label className={`button secondary file-button ${busy ? 'disabled' : ''}`}>
            {reading ? 'Lettura…' : 'Importa backup JSON'}
            <input
              type="file"
              accept=".json,application/json"
              disabled={busy || reading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void read(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
      </section>
      <section className="settings-section">
        <h2>Quando finisce il recupero.</h2>
        <label className="toggle">
          <span>
            <strong>Suono</strong>
            <small>
              {'AudioContext' in window
                ? 'Un breve segnale alla fine del recupero.'
                : 'Audio non supportato da questo browser.'}
            </small>
          </span>
          <input
            type="checkbox"
            disabled={busy || !('AudioContext' in window)}
            checked={data.preferences.sound}
            onChange={(e) => {
              const checked = e.target.checked;
              if (checked) {
                try {
                  const ctx = new AudioContext();
                  void ctx.resume().then(() => ctx.close());
                } catch {
                  /* optional */
                }
              }
              void act((d) => {
                d.preferences.sound = checked;
              });
            }}
          />
        </label>
        <label className="toggle">
          <span>
            <strong>Vibrazione</strong>
            <small>
              {vibrationAvailable()
                ? 'Un avviso breve, se consentito dal dispositivo.'
                : 'Vibrazione non supportata da questo browser.'}
            </small>
          </span>
          <input
            type="checkbox"
            checked={data.preferences.vibration}
            disabled={busy || !vibrationAvailable()}
            onChange={(e) => {
              const checked = e.target.checked;
              void act((d) => {
                d.preferences.vibration = checked;
              });
            }}
          />
        </label>
        {pwa.native && (
          <p>
            Il conto alla rovescia resta visibile nella Dynamic Island e sulla schermata di blocco,
            e una notifica ti avvisa quando il recupero finisce. Puoi gestirli da Impostazioni iOS ›
            Serie.
          </p>
        )}
        {!pwa.native && (
          <p className="notice">
            Con app chiusa o schermo bloccato, suono e vibrazione potrebbero non arrivare. Quando
            riapri Serie, il timer viene ricalcolato dalla sua scadenza reale.
          </p>
        )}
      </section>
      <section className="settings-section">
        <h2>Sempre a portata di mano.</h2>
        {pwa.installed ? (
          <p>
            {pwa.native
              ? 'Serie è installata come app per iPhone.'
              : 'Serie è aperta come app installata.'}
          </p>
        ) : pwa.canInstall ? (
          <Button variant="primary" onClick={() => void pwa.install()}>
            Installa Serie
          </Button>
        ) : (
          <p>
            {ios
              ? 'Su Safari, tocca Condividi e scegli “Aggiungi alla schermata Home”.'
              : 'Per installare Serie, apri il menu del browser e cerca “Installa app” o “Aggiungi alla schermata Home”. Se l’opzione non compare, puoi continuare a usarla nel browser.'}
          </p>
        )}
        <p className="offline-state">
          <Icon name="check" size={18} />
          {pwa.offlineReady
            ? 'Disponibile offline'
            : navigator.onLine
              ? 'Preparazione offline: completa il primo caricamento con una connessione attiva.'
              : 'Connessione assente. I dati restano disponibili sul dispositivo.'}
        </p>
        {pwa.error && <p className="error-text">{pwa.error}</p>}
      </section>
      {!pwa.native && (
        <section className="settings-section">
          <h2>Aggiornamenti senza interruzioni.</h2>
          {pwa.needRefresh ? (
            <>
              <p>Una nuova versione di Serie è pronta.</p>
              <Button disabled={busy || !!active || dirty} onClick={() => void pwa.update()}>
                Aggiorna e riapri
              </Button>
              {(active || dirty || busy) && (
                <p className="notice">
                  {active
                    ? 'Termina o scarta la sessione prima di aggiornare.'
                    : dirty
                      ? 'Salva le modifiche alla scheda prima di aggiornare.'
                      : 'Attendi il salvataggio dei dati.'}
                </p>
              )}
            </>
          ) : (
            <p>
              Nessun aggiornamento in attesa. Quando sarà disponibile, potrai applicarlo dopo aver
              salvato le modifiche e concluso la sessione.
            </p>
          )}
        </section>
      )}
      <p className="version">Serie · versione 1.0 · fatto per allenarti.</p>
      {backup && (
        <Modal title="Importa il tuo backup" onClose={() => setBackup(null)}>
          <p>
            <strong>{backup.data.program?.name ?? 'Nessuna scheda'}</strong>
          </p>
          <ul className="backup-preview">
            <li>{backup.data.exercises.length} esercizi</li>
            <li>
              {backup.data.sessions.filter((s) => s.status === 'completed').length} allenamenti
              conclusi
            </li>
            <li>
              {activeSession(backup.data)
                ? 'Una sessione in corso da riprendere'
                : 'Nessuna sessione in corso'}
            </li>
            <li>Esportato il {new Date(backup.exportedAt).toLocaleString('it-IT')}</li>
          </ul>
          <p className="notice">
            L’importazione sostituirà tutti i dati presenti, inclusa un’eventuale sessione in corso.
            Non unisce i due archivi.
          </p>
          <Button
            onClick={() => {
              setError('');
              exportBackup(data).catch(() => setError('Backup non esportato. Riprova.'));
            }}
          >
            Esporta prima i dati attuali
          </Button>
          <div className="actions">
            <Button onClick={() => setBackup(null)}>Annulla</Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                const validated = parseBackup(JSON.stringify(backup));
                void act((d) => {
                  Object.assign(d, validated.data);
                }).then((ok) => {
                  if (ok) {
                    setBackup(null);
                    onImported();
                  }
                });
              }}
            >
              Conferma e sostituisci i dati
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
