# Serie — Piano di implementazione della PWA

## Stato del progetto

- Fase: pianificazione completata, implementazione da avviare.
- Cartella locale: `/Users/gianmichelecancellaro/Documents/ChatGPT/Gym App`.
- Repository: https://github.com/gnmcl/gym_pwa_app
- Remote previsto: `https://github.com/gnmcl/gym_pwa_app.git`.
- Stato verificato: cartella senza codice, Git inizializzato sul ramo `main`, nessun `origin`; repository remoto senza commit.
- Prima di intervenire, ricontrollare lo stato locale e remoto e preservare eventuali contenuti aggiunti nel frattempo.
- Nessuna decisione bloccante emersa.

## 1. Obiettivo e perimetro

Realizzare una PWA personale in italiano, utilizzabile sul telefono durante un allenamento.

Flusso principale:

**Apri → scegli la giornata → consulta esercizi e precedenti → registra una serie → recupera → termina → consulta lo storico.**

### Funzionalità incluse

- Creazione e modifica della scheda.
- Organizzazione delle giornate nella settimana.
- Registrazione delle singole serie.
- Visualizzazione dei carichi e delle ripetizioni precedenti.
- Recupero con timer persistente.
- Salvataggio automatico e ripresa della sessione.
- Storico e confronto delle prestazioni per esercizio.
- Esportazione e importazione di backup JSON.
- Installazione come PWA e funzionamento offline.

### Fuori perimetro

Nessun account, backend, sincronizzazione cloud, social, classifica, abbonamento, nutrizione, coaching AI, video degli esercizi o integrazione con dispositivi indossabili.

Le immagini di riferimento orientano lo stile e non introducono ulteriori funzionalità.

La pubblicazione online non è richiesta.

## 2. Stack e organizzazione tecnica

### Stack

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- IndexedDB tramite Dexie.
- vite-plugin-pwa.
- Vitest e IndexedDB simulato per i test della logica e della persistenza.
- Strumenti di automazione del browser per i flussi completi.

Dipendenze aggiuntive soltanto quando necessarie.

### Separazione delle responsabilità

- Componenti e navigazione.
- Gestione della scheda.
- Logica delle sessioni e delle serie.
- Accesso ai dati e transazioni Dexie.
- Timer.
- Storico e interrogazione dei precedenti.
- Validazione, esportazione e importazione dei backup.
- Integrazione PWA.
- Componenti e token del sistema visivo.

Dexie sarà la fonte persistente. Lo stato React gestirà l’interazione e le modifiche in corso.

### Repository

All’inizio dell’implementazione:

- Ricontrollare file, istruzioni locali e stato Git.
- Ricontrollare il repository remoto.
- Collegare `origin` a `https://github.com/gnmcl/gym_pwa_app.git`.
- Preservare eventuali contenuti locali o remoti aggiunti dopo la pianificazione.
- Lavorare nel progetto locale, senza avviare un deploy.

## 3. Guida UX/UI e riferimenti visivi

### Impeccable

Usare esplicitamente `impeccable:impeccable` come guida principale.

Percorsi pertinenti:

- `shape` per struttura e progettazione.
- Modalità `Operate` per l’interfaccia operativa.
- `critique` per gerarchia e qualità del flusso.
- `audit` per accessibilità, responsive e integrità.
- `polish` per la rifinitura finale.

Leggibilità, coerenza e rapidità d’uso hanno precedenza sulla decorazione.

### Riferimenti forniti dall’utente

- **Foto 2:** riferimento principale per tema scuro, gerarchia, titoli compatti e grandi dati numerici.
- **Foto 1:** riferimento per contrasto, evidenza delle azioni e accento lime.

Conservare entrambe le immagini nella documentazione del progetto.

### Direzione visiva

Il tema scuro sostituisce la precedente proposta chiara.

- Fondo antracite.
- Superfici grafite leggermente più chiare.
- Testo principale bianco e testo secondario grigio chiaro.
- Accento lime per azione principale, navigazione attiva e avanzamento.
- Errori e avvisi con colori semantici distinti e indicazioni testuali.
- Titoli brevi con carattere condensato in grassetto.
- Testo operativo, etichette e campi con sans leggibile.
- Eventuali font aggiuntivi distribuiti localmente.
- Cifre tabulari e allineate.
- Carichi, ripetizioni e timer immediatamente leggibili.
- Pulsanti ampi e angoli arrotondati.
- Card soltanto quando aiutano a raggruppare informazioni.
- Spaziature precise e separatori per gli elenchi.
- Fotografia limitata alla schermata iniziale, con un asset locale.
- Superfici pulite durante la registrazione delle serie.
- Animazioni brevi soltanto per comunicare cambiamenti di stato.
- Rispetto di `prefers-reduced-motion`.

### Documentazione

- `PRODUCT.md`: utenti, obiettivo, vincoli e contesto.
- Surface brief Impeccable: flusso e strategia della schermata di allenamento.
- `DESIGN.md`: sistema visivo effettivamente realizzato, token, componenti e stati.

## 4. Architettura delle schermate

Tre aree principali:

1. Allenamento.
2. Scheda.
3. Storico.

Impostazioni in una zona secondaria accessibile dall’intestazione.

Navigazione inferiore con icone ed etichette sul telefono; laterale su desktop.

### Primo utilizzo

Presentare due azioni:

- “Crea la tua scheda”.
- “Carica scheda dimostrativa”.

La demo deve essere chiaramente identificata e non deve contenere sessioni concluse o progressi personali inventati.

### Allenamento

Mostrare:

- Giornata o giornate previste oggi.
- Tutte le altre giornate disponibili.
- Azione “Inizia allenamento”.
- Azione prioritaria “Riprendi allenamento” quando esiste una sessione aperta.

È sempre possibile svolgere una giornata diversa da quella prevista.

Consentire una sola sessione in corso.

### Sessione in corso

Composizione principale:

1. Nome della giornata e avanzamento.
2. Elenco degli esercizi, con quello corrente aperto.
3. Serie previste e precedenti disponibili.
4. Campi grandi per carico e ripetizioni.
5. Pulsante lime “Conferma serie”.
6. Recupero persistente in una fascia compatta.

### Riepilogo

Mostrare:

- Data.
- Giornata svolta.
- Durata trascorsa.
- Esercizi e serie effettivamente completate.
- Serie previste ma non svolte.

### Scheda

Gestire:

- Nome della scheda.
- Giornate.
- Assegnazioni settimanali.
- Esercizi e relativo ordine.
- Prescrizioni di serie, ripetizioni e recupero.

### Storico

Comprendere:

- Elenco delle sessioni dalla più recente.
- Dettaglio delle singole serie.
- Confronto per esercizio raggruppato per settimana.

### Impostazioni

Comprendere:

- Esportazione e importazione backup.
- Spiegazione dei dati locali.
- Preferenze di suono e vibrazione.
- Installazione.
- Aggiornamenti.
- Limiti del timer.

## 5. Gestione della scheda

Una scheda corrente composta da più giornate.

Le assegnazioni settimanali sono facoltative: una giornata può essere associata a più giorni della settimana.

La settimana inizia il lunedì.

### Dati degli esercizi

Per ogni esercizio:

- Nome.
- Numero di serie.
- Ripetizioni previste, come valore singolo o intervallo.
- Recupero predefinito in secondi.

### Operazioni

- Aggiungere.
- Modificare.
- Rimuovere.
- Riordinare.

Riordino tramite “Sposta su” e “Sposta giù”, utilizzabili anche da tastiera.

Inserimento manuale, senza cataloghi o API esterne.

Gli esercizi già creati possono essere riutilizzati nelle altre giornate mantenendo la stessa identità.

Salvataggio delle modifiche alla scheda con azione esplicita e relativo esito.

Le modifiche alla scheda riguardano gli allenamenti successivi e non alterano una sessione già avviata.

## 6. Registrazione dell’allenamento

### Avvio

Alla scelta della giornata:

- Creare la sessione.
- Salvare una fotografia completa della giornata e delle prescrizioni.
- Registrare istante di inizio e data locale.
- Aprire il primo esercizio.

### Precedenti

Per ogni serie mostrare un precedente disponibile, ad esempio:

> Ultima volta: 32,5 kg × 10

Ricercare nelle sessioni concluse dello stesso ID esercizio, anche se svolto in giornate diverse.

Non associare esercizi soltanto perché hanno lo stesso nome.

I valori precedenti possono essere proposti nei campi come suggerimenti, ma devono restare da confermare.

I suggerimenti non contano come serie svolte.

### Conferma della serie

Alla pressione di “Conferma serie”:

1. Validare carico e ripetizioni.
2. Salvare serie e scadenza del recupero nella stessa transazione.
3. Mostrare il completamento soltanto dopo il salvataggio riuscito.
4. Predisporre la serie successiva senza imporre cambi di esercizio o scorrimenti inattesi.

Proteggere la conferma dal doppio tocco.

### Correzione e annullamento

Ogni serie confermata dispone di:

- “Modifica”.
- “Annulla conferma”.

Entrambe rimangono disponibili durante tutta la sessione.

Modificare i valori non riavvia il recupero.

Annullare la serie che ha avviato il timer corrente cancella anche quel timer.

### Conclusione

“Termina allenamento” mostra un riepilogo prima della chiusura.

Se rimangono serie non svolte:

- Evidenziarle.
- Consentire il salvataggio della sessione parziale con conferma esplicita.

Una sessione senza serie completate può essere ripresa oppure scartata.

## 7. Modello dei dati e persistenza

### Entità

| Entità | Contenuto |
|---|---|
| Scheda | ID stabile, nome, indicatore demo e giornate ordinate. |
| Giornata | ID, nome, assegnazioni settimanali e prescrizioni ordinate. |
| Esercizio | ID stabile, nome e stato archiviato. |
| Prescrizione | ID, esercizio, serie, ripetizioni previste e recupero. |
| Sessione | ID, stato, inizio/fine, data locale, riferimenti originali e snapshot della giornata. |
| Serie registrata | ID, posizione, bozza, valori confermati e istante di conferma. |
| Recupero | Sessione e serie di origine, durata e scadenza assoluta. |
| Preferenze | Impostazioni degli avvisi e preferenze locali. |

### Snapshot e storico

Gli snapshot devono conservare:

- Nomi originali.
- Ordine degli esercizi.
- Prescrizioni originali.
- Riferimenti stabili.
- Dati necessari a ricostruire la sessione.

Modificare o rimuovere elementi dalla scheda non deve alterare né eliminare lo storico.

### Validazione

- Carichi non negativi.
- Massimo due decimali.
- Accettazione di virgola e punto.
- Zero ammesso esplicitamente.
- Campo vuoto diverso da zero.
- Ripetizioni effettive intere positive.

### Salvataggio automatico

- Persistenza delle bozze durante l’inserimento.
- Conservazione anche di valori temporaneamente incompleti, come `32,`.
- Ripristino della sessione e dell’esercizio corrente dopo refresh o riapertura.
- Scritture ordinate.
- Controllo di revisione contro sovrascritture da altre schede del browser.

Stati visibili:

- “Salvataggio…”.
- “Salvato”.
- “Salvataggio non riuscito”.

Su errore:

- Conservare l’input.
- Offrire “Riprova”.
- Non mostrare una conferma ingannevole.
- Non avanzare come se il salvataggio fosse riuscito.

Distinguere un database vuoto da un errore di lettura.

Finalizzazione della sessione e importazione tramite transazioni atomiche.

## 8. Recupero

### Comportamento

- Avvio alla conferma della serie.
- Durata iniziale ricavata dall’esercizio.
- Durata zero: nessun recupero.
- Preset 60, 90 e 120 secondi.
- Durata personalizzata.
- “+15 s”.
- “Salta”.

Scegliere una durata durante il recupero lo riavvia da quel momento.

“+15 s” estende la scadenza corrente.

### Persistenza temporale

Salvare la scadenza assoluta.

Calcolare il residuo come:

**scadenza − ora corrente**

Non affidarsi ai tick accumulati.

Ricalcolare alla riapertura e al ritorno in primo piano.

Se il tempo è trascorso, mostrare “Recupero terminato”.

### Avvisi

- Suono e vibrazione opzionali.
- Disattivati inizialmente.
- Disponibili soltanto quando supportati.
- Riscontro visivo sempre disponibile.

Non promettere avvisi puntuali con app chiusa o schermo bloccato.

Spiegare questo limite nelle impostazioni e nel README.

## 9. Storico e progressi

### Elenco delle sessioni

Mostrare:

- Data.
- Giornata svolta.
- Informazioni essenziali della sessione.

Ordinare dalla più recente.

### Dettaglio

Mostrare i dati originali della sessione:

- Esercizi.
- Serie.
- Carichi.
- Ripetizioni.
- Serie non svolte.

### Confronto per esercizio

Raggruppare per settimana e mostrare:

- Date.
- Serie svolte.
- Coppie carico/ripetizioni.

Usare liste o tabelle leggibili.

Nessun grafico necessario nella prima versione.

Non dedurre automaticamente miglioramenti da prestazioni non direttamente confrontabili.

## 10. Backup

### Formato

JSON contenente:

- Identificativo dell’app.
- `schemaVersion: 1`.
- Data di esportazione.
- Scheda.
- Esercizi.
- Sessioni.
- Eventuale sessione aperta.
- Recupero.
- Preferenze.

### Importazione

1. Leggere il file.
2. Validare struttura, versione, valori, ID univoci e riferimenti.
3. Mostrare un’anteprima dei contenuti.
4. Spiegare che l’importazione sostituirà i dati presenti.
5. Offrire l’esportazione dei dati attuali.
6. Chiedere conferma.
7. Sostituire tutto in una transazione.

In caso di errore, conservare il database precedente.

La prima versione supporta la sostituzione, senza fusione di backup.

Versioni sconosciute e dati incoerenti devono essere respinti prima di modificare il database.

### Informazioni per l’utente

Spiegare che:

- I dati sono locali al browser e all’origine dell’app.
- Cancellare i dati del sito può eliminarli.
- Il backup serve per recuperarli o trasferirli.

## 11. PWA e offline

### Manifest e asset

- Manifest italiano.
- Modalità standalone.
- Icone 192 e 512 px.
- Variante maskable.
- Icona Apple.
- Font e immagini necessari distribuiti localmente.

### Offline

- Precache dell’applicazione e degli asset essenziali.
- Nessuna dipendenza operativa da CDN.
- Scheda, sessioni, storico e backup utilizzabili offline dopo il primo caricamento completo.
- Messaggio “Disponibile offline” soltanto quando la cache è pronta.

### Installazione

- Pulsante “Installa” soltanto quando supportato e disponibile.
- Negli altri casi, istruzioni pertinenti al browser.
- Indicazioni specifiche per iOS.
- Nessun pulsante che simuli una capacità non disponibile.

### Aggiornamenti

- Nessun ricaricamento automatico.
- Applicazione dell’aggiornamento dopo il salvataggio delle modifiche.
- Nessuna applicazione dell’aggiornamento con una sessione aperta.
- Azione esplicita dell’utente.
- Aggiornare l’app non deve cancellare o ricreare il database personale.

## 12. Responsive e accessibilità

- Progettare prima per smartphone.
- Adattare tablet e desktop.
- Controlli touch di almeno 44 × 44 px.
- Azioni principali alte almeno 48 px.
- Tastiera decimale per il carico.
- Tastiera numerica per le ripetizioni.
- Pulsante di conferma nel flusso, vicino ai campi.
- Timer compatto e visibile senza sovrapposizioni.
- Safe area rispettate.
- Spazio riservato alla navigazione inferiore.
- Con tastiera aperta, campi e conferma devono restare raggiungibili.
- La navigazione inferiore può nascondersi durante l’immissione.
- Nomi lunghi a capo.
- Focus visibile.
- Etichette accessibili.
- Contrasto verificato sul tema scuro.
- Informazioni di stato espresse anche tramite testo o simboli.
- Supporto a zoom e movimento ridotto.

Su desktop, elenco esercizi e registrazione possono occupare due colonne.

## 13. Sequenza di implementazione

### Fase 1 — Fondazioni

- [ ] Ricontrollare cartella, istruzioni e stato Git.
- [ ] Verificare il repository remoto.
- [ ] Configurare `origin`.
- [ ] Inizializzare lo stack.
- [ ] Documentare contesto e riferimenti visivi.
- [ ] Definire token e componenti fondamentali.
- [ ] Impostare Dexie e il modello dei dati.

### Fase 2 — Flusso centrale

- [ ] Realizzare la schermata di sessione.
- [ ] Registrare carichi e ripetizioni.
- [ ] Implementare suggerimenti dai precedenti.
- [ ] Implementare conferma, modifica e annullamento.
- [ ] Implementare autosalvataggio e ripresa.
- [ ] Implementare il recupero persistente.

### Fase 3 — Scheda e primo utilizzo

- [ ] Creazione e modifica della scheda.
- [ ] Gestione delle giornate.
- [ ] Assegnazioni settimanali.
- [ ] Inserimento e riutilizzo degli esercizi.
- [ ] Riordino.
- [ ] Scheda dimostrativa identificata.

### Fase 4 — Storico e backup

- [ ] Conclusione e riepilogo della sessione.
- [ ] Elenco e dettaglio dello storico.
- [ ] Confronto per esercizio.
- [ ] Esportazione JSON.
- [ ] Validazione e importazione atomica.

### Fase 5 — PWA e robustezza

- [ ] Manifest e icone.
- [ ] Cache offline.
- [ ] Installazione contestuale.
- [ ] Aggiornamenti non invasivi.
- [ ] Stati di errore.
- [ ] Gestione delle interruzioni.
- [ ] Preferenze degli avvisi.

### Fase 6 — Verifica e consegna

- [ ] Test automatici.
- [ ] Flusso completo nel browser.
- [ ] Verifica offline sulla produzione.
- [ ] Critique e audit Impeccable.
- [ ] Correzioni raggruppate e polish.
- [ ] Verifica visiva finale.
- [ ] Documentazione.
- [ ] Avvio dell’anteprima locale.

## 14. Verifiche automatiche

Eseguire controllo TypeScript, build di produzione e test mirati.

### Dati e registrazione

- Carichi con virgola e punto.
- Zero, campi vuoti e valori invalidi.
- Bozze.
- Conferma.
- Correzione.
- Annullamento.
- Doppio tocco.
- Persistenza.
- Ripresa della sessione.
- Conservazione dello storico dopo modifiche alla scheda.
- Errori di scrittura.

### Timer

Con orologio controllato:

- Avvio.
- Estensione.
- Cambio durata.
- Salto.
- Scadenza.
- Refresh.
- Riapertura.

### Backup

- Equivalenza dopo esportazione e importazione.
- JSON corrotto.
- Versione sconosciuta.
- ID duplicati.
- Riferimenti invalidi.
- Rollback su errore.
- Ripristino di una sessione aperta.

## 15. Verifiche nel browser

### Flusso completo

**Crea scheda → avvia sessione → registra serie → recupera → correggi → ricarica → riprendi → termina → consulta storico.**

### Layout e interazione

- Smartphone stretto a 360 px.
- Tablet.
- Desktop.
- Nomi lunghi.
- Carichi realistici.
- Molti esercizi.
- Sessioni parziali.
- Stati vuoti.
- Caricamenti.
- Errori.
- Navigazione da tastiera.
- Focus.
- Etichette.
- Contrasto.
- Zoom al 200%.
- Movimento ridotto.

### Produzione e offline

- Testare la build di produzione.
- Disattivare la rete.
- Ricaricare completamente l’app.
- Aprire tutte le sezioni essenziali.
- Registrare e salvare dati offline.
- Verificare un aggiornamento disponibile durante una sessione.
- Confermare assenza di interruzioni e perdita di dati.

## 16. Revisione Impeccable

### Prima ispezione

Coordinare mobile e desktop nella stessa raccolta di evidenze.

- Critique: gerarchia, rapidità del flusso e coerenza con le immagini.
- Audit: accessibilità, responsive, prestazioni e integrità.
- Valutazione visiva indipendente dalle evidenze del detector.
- Un’unica esecuzione del detector, riutilizzandone i risultati.

### Correzioni

Raggruppare gli interventi su:

- Problemi funzionali.
- Stati mancanti.
- Gerarchia.
- Spaziature.
- Tipografia.
- Controlli.
- Contrasto.
- Responsive.

### Verifica finale

Una sola verifica visiva finale dopo le correzioni, rispettando il limite di due passaggi.

Eventuali difetti funzionali bloccanti richiedono correzioni e test mirati, senza aprire cicli cosmetici continui.

## 17. Consegna

Consegnare:

- Applicazione funzionante nel progetto locale.
- Collegamento al repository indicato.
- README.
- Documentazione del sistema visivo.
- Resoconto delle verifiche eseguite.
- Elenco delle eventuali limitazioni residue.
- Anteprima di produzione avviata.

### README

Documentare:

- Installazione delle dipendenze.
- Avvio locale.
- Controllo TypeScript.
- Test.
- Build.
- Anteprima di produzione.
- Funzionamento dei dati.
- Backup e ripristino.
- Offline.
- Installazione PWA.
- Aggiornamenti.
- Limiti del timer.

Anteprima prevista indicativamente su:

`http://localhost:4173`

Comunicare l’indirizzo effettivo alla consegna.

### Verifiche su telefono reale

Distinguere dalle prove automatizzate:

- Installazione iOS e Android.
- Tastiera del dispositivo.
- Safe area.
- Blocco schermo.
- Sospensione dell’app.
- Audio.
- Vibrazione.

Per verificare pienamente la PWA sul telefono è necessaria un’origine sicura.

## 18. Criteri di completamento

La prima versione è pronta quando:

- [ ] Il flusso principale funziona dall’inizio allo storico.
- [ ] Tutti i controlli visibili hanno un comportamento reale.
- [ ] Le serie sono salvate e recuperabili dopo refresh.
- [ ] I suggerimenti non vengono conteggiati come serie svolte.
- [ ] Il timer riprende dalla scadenza corretta.
- [ ] Correzione e annullamento funzionano.
- [ ] Le modifiche alla scheda non alterano lo storico.
- [ ] Il backup è validato prima della sostituzione.
- [ ] Gli errori di salvataggio sono espliciti.
- [ ] L’app funziona offline dopo la preparazione iniziale.
- [ ] Gli aggiornamenti non interrompono una sessione.
- [ ] Il layout funziona su smartphone stretto e desktop.
- [ ] Lo stile riflette i riferimenti fotografici approvati.
- [ ] TypeScript, build e test pertinenti passano.
- [ ] README e documentazione sono completi.
- [ ] L’anteprima locale è avviata e accessibile.
