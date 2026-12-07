# Verifica di Serie — 7 dicembre 2026

## Risultato

PWA implementata dal piano e verificata sulla build di produzione locale. Il ramo di lavoro è `codex/serie-pwa`; `origin` punta al repository richiesto. Nessun deploy o push.

## Test automatici

- 52 test Vitest: validazione, zero/campi vuoti/virgola/punto, snapshot, serie, doppio tocco, correzione, annullamento, timer assoluto, precedenti, finalizzazione parziale, persistenza dopo riapertura, revisioni, errori e retry, backup incoerenti, regressioni dell’editor.
- TypeScript: nessun errore.
- Build Vite/PWA: riuscita; precache 26 risorse, circa 796 KiB, inclusi asset locali.
- 9 test browser su Chrome: flusso creazione→storico, offline e riapertura, import/export con sessione aperta, annullamento e timer, conflitto tra schede, aggiornamento in attesa, guardia contro schede obsolete, nessun reload di editor non salvati, feedback nel dialog; prova mobile a 360 px con nome lungo e otto esercizi.

I test del service worker usano una modifica temporanea della build, ripristinata al termine. Non alterano il database di una sessione personale: ogni prova usa un contesto browser isolato.

## Critique Impeccable

Metodo: revisione visiva indipendente dell’agente `visual_review`, seguita da una sola conferma finale; evidenza meccanica separata e verifica indipendente dell’agente `design_documenter`. La revisione del codice è stata condotta da `code_review_fallback`. Il primo tentativo del revisore del codice si è fermato per limite di utilizzo prima di analizzare i file; il sostituto ha completato la revisione.

La prima valutazione della gerarchia e del flusso è 31/40 sulle euristiche Nielsen. Punti forti: dati operativi leggibili, stato da confermare esplicito, navigazione coerente, testi chiari sui dati locali. La verifica non attesta corrispondenza alle Foto 1 e 2, non disponibili.

| Rilievo visivo | Disposizione finale del revisore |
|---|---|
| Timer sovrapposto ai campi | Risolto: nel normale flusso del documento |
| Nomi frammentati con testo ingrandito | Risolto: larghezza degli esercizi in rem |
| Target dei giorni troppo stretti | Risolto nel codice; misure verificate anche nel test browser mobile |

Il timer ora scorre con la pagina. La sua persistenza riguarda la scadenza salvata e la ripresa, non una posizione fissa sullo schermo. La conferma è raggiungibile durante il recupero, verificata anche facendo clic nel test mobile. Alcuni screenshot iniziali a pagina intera presentavano duplicazioni di compositing; il passaggio finale usa immagini di viewport, senza attribuire gli artefatti all’app.

Dettaglio minore conservato: il pulsante visibile **Annulla** usa il nome accessibile completo **Annulla conferma serie N**. Espandere la scritta visibile resta una rifinitura facoltativa.

## Audit Impeccable

Detector eseguito una sola volta: `impeccable-detector.json` contiene zero rilievi. Il risultato meccanico non è stato usato come sostituto della revisione visiva.

Passaggio finale registrato in `final/browser-audit.json`:

- 15 schermate/regioni, a 360 px, 768 px, 1440 px e con testo al 200%.
- Nessuna violazione axe sui criteri WCAG 2 A/AA e 2.1 AA analizzati.
- Nessun overflow orizzontale del documento.
- Nessun pulsante sotto 44×44 px nei campioni finali.
- Nessun errore JavaScript non gestito osservato.
- Focus da tastiera verificato sul pulsante con contorno visibile.
- `prefers-reduced-motion` disattiva transizioni e animazioni nel CSS; asset necessari locali.

Questi controlli non costituiscono una certificazione completa di accessibilità, né una verifica con screen reader umano. I giorni sono stati anche misurati come etichette cliccabili nel test mobile, oltre ai pulsanti rilevati dal report.

## Robustezza e limiti

Le correzioni della revisione codice e i relativi test sono elencati in `code-review.md`. Le scritture usano confronto di revisione nella transazione: i conflitti sono espliciti. L’importazione sostituisce un unico documento revisionato, così un errore non lascia uno stato parziale.

`npm audit` ha segnalato quattro voci moderate nella catena di sviluppo `vite-plugin-pwa → workbox-build → glob/minimatch`. Non fanno parte del codice runtime dell’app. Non è stato applicato il downgrade/aggiornamento incompatibile proposto da `--force`; conservarne il monitoraggio nelle manutenzioni delle dipendenze.

## Da verificare su telefono reale

Installazione iOS e Android, comportamento della tastiera, safe area hardware, blocco e sospensione, riproduzione audio e vibrazione. Le prove desktop con viewport mobile e rete offline non simulano questi aspetti. Per verificare completamente la PWA sul telefono serve un’origine HTTPS attendibile.

## Anteprima

`http://localhost:4173`, tramite `npm run preview`. Gli archivi di questa origine sono distinti da quelli del server di sviluppo sulla porta 5173. Il server rimane avviato per la consegna.
