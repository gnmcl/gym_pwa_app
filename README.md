# Serie

Una PWA personale, in italiano, per seguire una scheda e registrare allenamenti. Funziona sul telefono e sul desktop, anche offline dopo il primo caricamento completo. Non richiede account o backend.

## Avvio locale

Richiede Node.js 22.12 o successivo e npm. Dipendenze bloccate in `package-lock.json`.

```sh
npm ci
npm run dev
```

Sviluppo: `http://localhost:5173`. Per verificare la PWA usa la produzione:

```sh
npm run build
npm run preview
```

Anteprima: `http://localhost:4173`. Per interromperla, premi Ctrl+C nel terminale che la esegue. Nessun deploy o push viene avviato da questi comandi.

## Uso

1. Crea la tua scheda oppure carica la demo, che contiene solo esercizi e nessuna sessione inventata.
2. Nella Scheda aggiungi giornate, assegnazioni settimanali facoltative ed esercizi. Salva esplicitamente le modifiche. Il riutilizzo conserva l’identità dell’esercizio; rinominarlo aggiorna il catalogo, senza riscrivere gli snapshot dello storico. Usa le frecce per riordinare.
3. Scegli una giornata, anche diversa da quella prevista. Può esserci un solo allenamento aperto.
4. Inserisci carico e ripetizioni e premi **Conferma serie**. Virgola e punto sono accettati, zero significa un carico di zero, il campo vuoto non vale zero. I precedenti sono suggerimenti da confermare.
5. Modifica o annulla le serie in qualsiasi momento della sessione. Le correzioni non riavviano il recupero; annullare la serie che lo ha avviato cancella il timer.
6. Termina, controlla il riepilogo e conferma anche un’eventuale sessione parziale. Una sessione vuota si può riprendere o scartare.
7. Consulta sessioni e confronti settimanali nello Storico.

## Dati e autosalvataggio

IndexedDB/Dexie è la fonte persistente. Un documento revisionato contiene scheda, catalogo, sessioni, recupero e preferenze. Ogni modifica passa attraverso una transazione con confronto della revisione: una scheda del browser non può sovrascrivere silenziosamente l’altra. Gli snapshot delle sessioni conservano nomi, ordine, prescrizioni e identità originali.

Le bozze delle serie vengono salvate in ordine, anche se temporaneamente incomplete (es. `32,`). La conferma è mostrata soltanto dopo il commit. Su errore l’input rimane visibile e **Riprova** ritenta le bozze. Un comando esplicito fallito (conferma, importazione, conclusione) deve essere ripetuto dopo aver risolto l’errore: un’importazione annullata non può essere riprodotta da una successiva riprova. Nel caso di conflitto, esporta gli input non salvati prima di ricaricare la versione persistita.

I dati sono locali al browser, al dispositivo e all’origine (protocollo, host, porta). `localhost:5173` e `localhost:4173` hanno archivi distinti. Cancellare i dati del sito può eliminarli. Non c’è sincronizzazione cloud. Il browser può liberare lo spazio del sito: conserva backup periodici.

## Backup

Da Impostazioni puoi esportare un JSON identificato da `app: "serie"`, `schemaVersion: 1`, data di esportazione e dati. Include anche sessione aperta, bozze, timer e preferenze.

L’importazione verifica struttura, versione, valori, unicità degli ID, riferimenti e coerenza delle sessioni. Mostra un’anteprima e offre l’esportazione dell’archivio corrente. Solo **Conferma e sostituisci i dati** effettua la sostituzione atomica; un errore mantiene i dati precedenti. Non è prevista la fusione. Dimensione massima 20 MB.

Limiti espliciti: nomi scheda/giornata 150 caratteri, esercizio 200; 1–50 serie per esercizio; 1–10.000 ripetizioni; carico 0–100.000 kg con due decimali; recupero 0–3.600 secondi. Servono a respingere input incoerenti e backup malformati.

## Recupero e avvisi

Il timer salva una scadenza assoluta e calcola il tempo rimanente rispetto all’orologio corrente. Refresh, riapertura e ritorno in primo piano non azzerano il recupero. I preset e la durata personalizzata lo riavviano; +15 s estende la scadenza corrente, Salta lo cancella. Zero non avvia il recupero.

Suono e vibrazione sono facoltativi, inizialmente disattivati e mostrati come disponibili solo se supportati. Il riscontro visivo è sempre presente. Non sono garantiti avvisi puntuali con app chiusa, dispositivo bloccato o browser sospeso. Anche le politiche di riproduzione audio del browser possono limitarli.

## App iOS e Dynamic Island

`ios/` contiene la stessa app web dentro un guscio [Capacitor](https://capacitorjs.com), con una Live Activity per il recupero. Quando confermi una serie, il conto alla rovescia compare nella Dynamic Island e sulla schermata di blocco, insieme all’esercizio, alla serie completata e a quella successiva. iOS fa avanzare il timer da solo, anche con l’app sospesa. A recupero scaduto mostra “Si riparte”. +15 s e i preset aggiornano l’attività, mentre Salta, la fine della sessione e il ritorno in app a recupero terminato la chiudono. Sul web non cambia nulla.

- `src/core/liveActivity.ts` ricava i contenuti da `rest` e li invia al plugin nativo solo quando cambiano.
- `ios/App/App/RestActivityPlugin.swift` avvia, aggiorna e chiude l’attività con ActivityKit.
- `ios/App/RestActivity/` è l’estensione widget con la grafica della Live Activity (palette di `DESIGN.md`).

Richiede Xcode 15 o successivo e iOS 16.2 o successivo sul telefono.

```bash
npm run ios:sync
npm run ios:open
```

In Xcode, sotto Signing & Capabilities, scegli il tuo Team sia per il target **App** sia per **RestActivityExtension**. Se `it.serie.app` è già in uso, cambia il bundle identifier: quello dell’estensione deve restare `<app>.RestActivity`. Poi avvia l’app su un iPhone collegato. Con un Apple ID gratuito l’installazione scade dopo 7 giorni. Dopo ogni modifica al codice web, ripeti `npm run ios:sync`.

## Offline, installazione e aggiornamenti

La build precachea applicazione, icone, font e fotografia locali. Non usa CDN o API nell’uso quotidiano. Dopo la preparazione offline, scheda, sessioni, storico e backup funzionano senza rete. Le prove offline vanno eseguite su `npm run preview`, non sul dev server.

**Installa Serie** compare solo se il browser fornisce l’evento di installazione. Su iPhone/iPad usa Safari → Condividi → Aggiungi alla schermata Home. Negli altri browser usa il menu di installazione quando disponibile. Le notifiche di aggiornamento non forzano ricaricamenti. L’applicazione è esplicita, dopo i salvataggi e senza sessioni aperte; la verifica legge anche l’archivio condiviso tra schede. L’attivazione da un’altra scheda non ricarica automaticamente quella in uso.

`localhost` è considerato attendibile. Da un telefono, un indirizzo HTTP della rete locale può mostrare l’interfaccia ma non basta per tutte le capacità PWA: per provarle completamente serve HTTPS. La pubblicazione non fa parte di questo progetto.

## Test e verifica

```sh
npm test
npm run typecheck
npm run build
npm run test:e2e
```

I test browser usano Google Chrome installato sul computer (`channel: chrome`). In CI si può installare Chrome con `npx playwright install chrome`. I test avviano l’anteprima se non è già disponibile. Alcune prove modificano temporaneamente `dist/sw.js` per simulare un aggiornamento e lo ripristinano in `finally`; si eseguono in sequenza.

`node scripts/inspect.mjs` raccoglie screenshot dei viewport, misure responsive e audit axe. I risultati di questa consegna sono in `docs/verification/`. Il detector Impeccable è stato eseguito una sola volta; il passaggio visivo finale segue le correzioni raggruppate.

Vedi `docs/verification/REPORT.md` per risultati, limiti e prove da completare su telefono reale: installazione iOS/Android, tastiera, safe area, blocco/sospensione, audio e vibrazione.

## Struttura

- `src/core/model.ts`: modello e funzioni temporali.
- `src/core/logic.ts`: scheda, sessioni, serie, precedenti e timer.
- `src/core/database.ts` e `store.ts`: transazioni, revisioni, coda e recupero errori.
- `src/core/backup.ts`: formato, validazione ed esportazione.
- `src/core/pwa.ts`: installazione e aggiornamenti.
- `src/components/`: schermate e componenti accessibili.
- `PRODUCT.md`, `DESIGN.md`, `docs/session-surface.md`: prodotto e sistema visivo.
- `plan.md`: piano originale; `IMPLEMENTATION.md`: stato di realizzazione.

## Asset

Font locali Barlow Condensed e Manrope, distribuiti tramite Fontsource con licenze SIL Open Font License nelle rispettive dipendenze. Icone applicative originali, percorsi SVG essenziali. Fotografia locale `public/gym.jpg`: [fonte Unsplash](https://images.unsplash.com/photo-1534438327276-14e5300c3a48), fornita come immagine ambientale della palestra, non come riferimento dell’utente. Foto 1 e Foto 2 del piano non erano disponibili: registrato in `docs/references/README.md`.
