# Serie

App per registrare gli allenamenti, offline e in italiano: React + Vite (PWA), con una versione iOS tramite Capacitor.

## Design

Qualsiasi modifica all'interfaccia (stili, componenti, schermate) segue le regole di DESIGN.md:

@DESIGN.md

- Prima di creare uno stile nuovo, usa o estendi un componente di `src/components/ui.tsx`.
- Colori, angoli, spaziature e durate vengono dai token in `src/styles.css`; se ne serve uno nuovo, aggiungilo prima a DESIGN.md.
- Se una richiesta va contro DESIGN.md, fallo notare invece di ignorare la regola.
- Controlla ogni schermata modificata a 375px e su desktop, usando il server `serie-dev` di `.claude/launch.json`.

## Comandi

- `npm run typecheck`: controllo dei tipi
- `npm test`: test unitari (Vitest)
- `npm run test:e2e`: test end-to-end (Playwright)
- `npm run build`: build di produzione
