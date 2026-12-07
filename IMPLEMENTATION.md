# Realizzazione di plan.md

Il piano originale è conservato senza riscriverlo. Questa matrice registra l’implementazione e i limiti verificabili.

| Fase                        | Stato                          | Realizzazione                                                                                                                                   |
| --------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 — Fondazioni              | Completata                     | Remoto verificato vuoto; origin configurato; ramo codex/serie-pwa; React, TS, Vite, Tailwind, Dexie, PWA; PRODUCT e surface brief; asset locali |
| 2 — Flusso centrale         | Completata                     | Snapshot, serie, precedenti per identità, conferma atomica, correzione, annullamento, bozze ordinate e retry, ripresa, timer assoluto           |
| 3 — Scheda e primo utilizzo | Completata                     | Editor esplicito, giornate, assegnazioni, nuovi esercizi e riutilizzo, riordino, demo senza storico                                             |
| 4 — Storico e backup        | Completata                     | Riepilogo e sessioni parziali, dettaglio, confronto settimanale, JSON validato e sostituzione atomica                                           |
| 5 — PWA e robustezza        | Completata                     | Manifest, icone, cache, installazione contestuale, aggiornamento esplicito e protetto tra schede, errori, preferenze                            |
| 6 — Verifica e consegna     | Completata per ambiente locale | Test, browser reale automatizzato, produzione offline, revisione indipendente, correzioni, documentazione e anteprima                           |

## Decisioni di esecuzione

- Lavoro nella cartella locale indicata dal piano, su un ramo dedicato. Nessun deploy e nessun push.
- Le Foto 1 e 2 non sono disponibili. Si è seguita la direzione testuale approvata; non si attesta la corrispondenza alle immagini mancanti. Gli originali potranno essere conservati in `docs/references/` quando forniti.
- Le entità sono organizzate in un documento revisionato Dexie. Questo consente transazioni atomiche sull’intero archivio e validazione semplice per questa PWA personale senza backend. Per archivi molto grandi sarebbe opportuno normalizzare le tabelle.
- I comandi espliciti falliti non vengono rieseguiti silenziosamente da Riprova: rimangono da ripetere dall’interfaccia. Le bozze restano invece in coda, incluse quelle digitate dopo un errore.
- Il timer è nel flusso della registrazione: il posizionamento sticky iniziale copriva i campi su alcune altezze, quindi è stato rimosso nella revisione per rispettare il vincolo di assenza di sovrapposizioni.

## Verifiche esterne al computer

Restano da provare su dispositivi fisici: installazione iOS/Android, tastiera del telefono, safe area reali, blocco/sospensione, audio e vibrazione. Le prove automatizzate simulano viewport e disconnessione, non questi comportamenti hardware.

Dettagli e risultati in `docs/verification/REPORT.md`.
