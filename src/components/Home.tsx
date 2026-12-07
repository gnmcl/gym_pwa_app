import type { AppData } from '../core/model';
import { activeSession, completedCount } from '../core/model';
import { Button, Icon } from './ui';
export function Home({
  data,
  onCreate,
  onDemo,
  onStart,
  onResume,
}: {
  data: AppData;
  onCreate: () => void;
  onDemo: () => void;
  onStart: (id: string) => void;
  onResume: () => void;
}) {
  const active = activeSession(data),
    today = (new Date().getDay() + 6) % 7;
  const days = data.program?.days ?? [],
    planned = days.filter((d) => d.weekdays.includes(today));
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Il tuo allenamento.</h1>
          <p>
            {new Date().toLocaleDateString('it-IT', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        </div>
        <span className="local-label">Il tuo spazio, i tuoi ritmi.</span>
      </div>
      {!data.program ? (
        <section className="welcome">
          <img src="/gym.jpg" alt="Pesi e attrezzature in palestra" />
          <div className="welcome-content">
            <h2>
              Una serie
              <br />
              alla volta.
            </h2>
            <p>
              La tua scheda, i tuoi carichi.
              <br />
              Tutto qui, anche senza connessione.
            </p>
            <Button variant="primary" onClick={onCreate}>
              Crea la tua scheda <Icon name="arrow" />
            </Button>
            <Button className="demo-button" onClick={onDemo}>
              Carica scheda dimostrativa
            </Button>
            <small>La demo contiene solo esercizi. Nessun progresso inventato.</small>
          </div>
        </section>
      ) : (
        <>
          {active ? (
            <section className="resume-panel">
              <div>
                <span className="status-dot" /> Allenamento in corso<h2>{active.dayName}</h2>
                <p>
                  {completedCount(active)} di {active.sets.length} serie completate. Riparti da dove
                  eri rimasto.
                </p>
              </div>
              <Button variant="primary" onClick={onResume}>
                Riprendi allenamento <Icon name="arrow" />
              </Button>
            </section>
          ) : (
            <section className="today-banner">
              <div>
                <h2>{planned.length ? 'Oggi ci alleniamo.' : 'Il prossimo passo è tuo.'}</h2>
                <p>
                  {planned.length
                    ? `${planned.map((d) => d.name).join(' · ')} in programma. Puoi scegliere anche un’altra giornata.`
                    : 'Scegli una giornata quando vuoi. La settimana la organizzi tu.'}
                </p>
              </div>
              <Icon name="workout" size={48} />
            </section>
          )}
          <div className="section-heading">
            <h2>Le tue giornate</h2>
            <span>
              {data.program.name} {data.program.demo && <span className="badge">Demo</span>}
            </span>
          </div>
          {!days.length ? (
            <div className="empty">
              <h3>La scheda prende forma da qui.</h3>
              <p>Aggiungi una giornata e i tuoi primi esercizi.</p>
              <Button onClick={onCreate}>Apri la scheda</Button>
            </div>
          ) : (
            <div className="day-grid">
              {days.map((day, index) => (
                <article className="day-card" key={day.id}>
                  <div className="row between">
                    <span className="day-index">{String(index + 1).padStart(2, '0')}</span>
                    {day.weekdays.includes(today) && <span className="badge lime">Oggi</span>}
                  </div>
                  <h3>{day.name}</h3>
                  <p>
                    {day.prescriptions.length} esercizi <span aria-hidden="true">·</span>{' '}
                    {day.prescriptions.reduce((n, x) => n + x.sets, 0)} serie
                  </p>
                  <div className="exercise-preview">
                    {day.prescriptions.slice(0, 3).map((p) => (
                      <span key={p.id}>
                        {data.exercises.find((e) => e.id === p.exerciseId)?.name}
                      </span>
                    ))}
                    {day.prescriptions.length > 3 && (
                      <span>+{day.prescriptions.length - 3} esercizi</span>
                    )}
                  </div>
                  <Button
                    variant={day.weekdays.includes(today) && !active ? 'primary' : 'secondary'}
                    disabled={!!active || !day.prescriptions.length}
                    onClick={() => onStart(day.id)}
                  >
                    Inizia allenamento <Icon name="arrow" />
                  </Button>
                  {!day.prescriptions.length && <small>Aggiungi esercizi dalla Scheda.</small>}
                </article>
              ))}
            </div>
          )}
          <p className="quiet-note">
            <Icon name="check" size={18} /> I tuoi allenamenti rimangono su questo dispositivo.
          </p>
        </>
      )}
    </>
  );
}
