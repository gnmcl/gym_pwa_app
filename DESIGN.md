# DESIGN.md: Serie

Regole visive di Serie. Ogni modifica all'interfaccia le segue; se una regola va cambiata, si cambia prima qui.

> **Stato.** I colori, i font e il movimento descritti sotto sono già nel codice (`src/styles.css`). Le regole su card, pulsanti, campi, angoli e badge sono l'**obiettivo**: le schermate esistenti vanno portate verso di esse un po' alla volta, partendo dall'allenamento. Il codice nuovo le segue da subito.

## 1. Carattere

Un quaderno da palestra digitale: scuro, asciutto, una sola cosa per volta. Si usa con una mano, tra una serie e l'altra, spesso sudati.

- **Calmo.** Poche superfici, nessuna decorazione. Lo stacco tra gli elementi lo fanno lo spazio e il tono, non bordi e ombre.
- **Diretto.** In ogni schermata un'azione principale, evidente. Il resto si fa da parte.
- **Numerico.** Pesi, ripetizioni e tempi sono i protagonisti: grandi, allineati, leggibili da un metro.

## 2. Colori

Tre superfici, tre livelli di testo, un accento. Niente altri verdi scritti a mano: ogni colore nuovo passa da qui.

| Token | Valore | Uso |
|---|---|---|
| `--bg` | `#111410` | Fondo dell'app |
| `--surface` | `#1b1f1a` | Card, pannelli, campi |
| `--raised` | `#252a23` | Pulsante tonale, hover, elemento selezionato |
| `--line` | `#2a3026` | Divisori sottili (1px). Mai come contorno di una card |
| `--text` | `#f2f4ee` | Testo principale |
| `--muted` | `#aeb6a7` | Testo secondario, etichette |
| `--subtle` | `#8e9885` | Placeholder, metadati minori |
| `--lime` | `#cdf264` | Accento: azione principale, stato attivo, progresso |
| `--lime-hover` / `--lime-press` | `#dbff83` / `#bfe24f` | Stati del pulsante principale |
| `--on-lime` | `#18200c` | Testo e icone sopra il lime |
| `--lime-tint` | `#29341a` | Fondo di un elemento attivo (tab, giorno scelto) |
| `--danger` | `#ffac9e` | Errori e azioni distruttive, solo come colore del testo |
| `--warning` | `#f2cf89` | Avvisi, solo come colore del testo o di un punto |

Regole:
- Il **lime** è raro: azioni principali, elemento attivo, serie completate, barra di avanzamento, freccia per tornare indietro. Mai per decorare un titolo o riempire una card.
- Una schermata non mostra più di **un blocco pieno di lime** alla volta.
- Testo su `--bg` e `--surface`: contrasto minimo 4.5:1. `--subtle` solo per testo che si può non leggere.
- Solo tema scuro.

## 3. Tipografia

Due famiglie, già installate:

- **Barlow Condensed** (600–700): titoli, numeri grandi (peso, ripetizioni, timer, indice del giorno), logo.
- **Manrope Variable** (450–700): tutto il resto.

Numeri sempre con `font-variant-numeric: tabular-nums`.

| Ruolo | Font | Dimensione | Peso |
|---|---|---|---|
| Titolo di pagina | Barlow | 2.25rem (telefono) / 2.75rem | 600 |
| Titolo di sezione | Barlow | 1.75rem | 600 |
| Titolo di card | Barlow | 1.5rem | 600 |
| Numero protagonista | Barlow | 2.5–3rem | 600 |
| Testo | Manrope | 1rem | 450 |
| Etichetta, pulsante | Manrope | 0.875rem | 650 |
| Testo secondario | Manrope | 0.8125rem | 450 |
| Minimo assoluto | Manrope | 0.75rem | — |

Regole:
- I titoli sono brevi e non portano il punto finale come vezzo ripetuto: al massimo il titolo della pagina principale.
- Niente testo sotto 0.75rem. Niente maiuscolo con spaziatura larga come decorazione.
- I titoli di pagina non devono spingere il contenuto utile sotto metà schermo.

## 4. Spazi, angoli, dimensioni

**Spaziatura:** solo multipli di 4. Scala: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64`.
- Dentro un controllo: 12–16.
- Tra elementi di un gruppo: 8–12.
- Tra gruppi: 24–32.
- Tra sezioni: 48.
- Margine laterale: 20 su telefono, 32–56 su schermi grandi.

**Angoli:** due valori, più il cerchio.
- `--radius-control: 12px`: pulsanti, campi, chip, righe selezionabili.
- `--radius-card: 20px`: card, pannelli, finestre di dialogo.
- `999px`: solo interruttori, punti di stato, pulsanti tondi con sola icona, giorni della settimana.

**Ombre:** nessuna, tranne sulle finestre di dialogo e sul pannello di recupero quando galleggia sopra il contenuto.

**Tocco:** ogni elemento cliccabile è alto almeno **48px** (44px solo dentro liste fitte e per i chip; i giorni della settimana possono stringersi in larghezza per stare su una riga). Le azioni frequenti in allenamento stanno nella metà bassa dello schermo.

## 5. Componenti

I componenti vivono in `src/components/ui.tsx`. Prima di scrivere uno stile nuovo in una schermata, si usa o si estende un componente esistente.

### Pulsante (`Button`)
Tre livelli d'importanza, più il distruttivo:

| Variante | Aspetto | Quando |
|---|---|---|
| `primary` | Fondo lime, testo `--on-lime` | L'azione principale. **Una sola per schermata** |
| `secondary` (tonale) | Fondo `--raised`, testo `--text`, nessun bordo | Azioni secondarie |
| `ghost` | Solo testo `--muted`, fondo `--raised` all'hover | Azioni terziarie, icone |
| `danger` | Come `ghost` ma testo `--danger` | Eliminare, terminare. La conferma avviene in una finestra |

- Altezza 48px, angolo 12px, padding orizzontale 20px, etichetta 0.875rem/650.
- Icona a destra solo se indica una direzione (freccia) o un esito (spunta). Distanza dall'etichetta: 8px.
- Un'azione che sembra testo deve comunque avere un'area cliccabile da 48px.
- **Indietro** (`BackButton`): sola freccia `‹` lime, tonda da 48px, senza fondo (`--raised` all'hover), in alto a sinistra sopra il titolo. Il nome della destinazione va nell'etichetta accessibile.

### Card (`Card`)
- Fondo `--surface`, angolo 20px, padding 24px (20px su telefono), **nessun bordo**.
- Mai una card dentro un'altra card. Dentro una card si separa con spazio o con un divisore `--line`.
- Una card attiva o selezionata cambia fondo (`--raised` o `--lime-tint`), non aggiunge un bordo.
- Liste lunghe (storico, serie) non sono card: righe con divisore sottile.

### Campo di testo (`Field`)
- Etichetta sopra, 0.8125rem/600, colore `--muted`, distanza 8px.
- Campo: fondo `--surface` (o `--raised` se sta già su una card), **nessun bordo**, angolo 12px, altezza 48px, testo 1rem.
- Focus: anello lime di 2px più alone tenue. Errore: anello `--danger` e messaggio sotto, in `--danger`.
- Aiuto o errore sotto il campo, 0.8125rem.

### Stepper numerico (`Stepper`)
Per peso e ripetizioni in allenamento, al posto della tastiera.
- Numero centrale in Barlow 2.5–3rem, tabulare.
- Pulsanti `−` e `+` tondi da 48px, tonali, ai lati. Il valore resta modificabile toccando il numero.
- Passi: peso 2.5 kg (configurabile), ripetizioni 1.

### Badge e stato
- Niente scatole colorate. Un badge è testo 0.75rem/600 in `--muted`, eventualmente preceduto da un punto colorato di 6px.
- Un avviso è una riga di testo con icona o punto `--warning`, non un riquadro giallo.
- Un errore che blocca è l'unico caso con fondo colorato (`error-banner`).

### Chip (giorni della settimana, recuperi)
- Altezza 44px, angolo 12px, fondo `--surface` (`--raised` se sta già su una card), testo `--muted`.
- Selezionato: fondo `--lime-tint`, testo `--lime`. Nessun bordo in entrambi gli stati.
- **Giorni della settimana:** cerchi con la sola iniziale maiuscola (L M M G V S D), sempre su una riga. Diametro 44px; sui telefoni stretti scende quanto serve per far stare i sette giorni (circa 37px a 360px). Il nome intero resta per i lettori di schermo.

### Interruttore
- Checkbox nativa con aspetto da switch (già in `styles.css`, `.toggle`). Acceso = lime.

### Finestra di dialogo (`Modal`)
- Fondo `--surface`, angolo 20px, padding 24px, ombra morbida, sfondo dietro scurito.
- Titolo in Barlow 1.75rem, chiusura con pulsante `ghost` a icona.
- Azioni in basso: principale a destra; su telefono a tutta larghezza.

### Icone (`Icon`)
- Un'unica famiglia: griglia 24px, tratto 1.7px, estremità arrotondate. Dimensione standard 20–22px.
- Niente icone di altre librerie, niente emoji nell'interfaccia.

## 6. Movimento

Già definito in `styles.css`; si riusano i token, non si inventano durate.

- `--ease` per gli stati, `--ease-enter` per ciò che entra.
- Hover 150ms, uscita 120ms, pressione 90ms, pannelli 200ms.
- Pressione: lieve abbassamento e scala 0.985. Hover con spostamento solo con puntatore fine.
- Nulla si muove allo scorrimento. Nessun rimbalzo.
- Con `prefers-reduced-motion` restano solo i cambi di colore.

## 7. Da non fare

- Bordi su ogni card, card dentro card, ombre diffuse.
- Gradienti, effetti vetro, bagliori, sfondi decorativi.
- Più di un pulsante lime per schermata.
- Nuovi colori, raggi o durate scritti direttamente in una regola invece che come token.
- Badge a pillola colorati, avvisi in riquadri colorati.
- Testo sotto 0.75rem o grigio su grigio illeggibile.
- Librerie di componenti esterne (shadcn, MUI, ecc.): lo stile resta nostro.
- Stili scritti per una singola schermata quando esiste un componente adatto.

## 8. Controllo prima di consegnare

- [ ] La schermata ha una sola azione principale riconoscibile.
- [ ] Colori, angoli, spazi e durate vengono tutti dai token qui sopra.
- [ ] Nessuna card ha bordo; nessuna card è dentro un'altra.
- [ ] Tutto il cliccabile è alto almeno 48px (44px nelle liste fitte).
- [ ] Verificata su telefono (375px) e su desktop.
- [ ] Navigabile da tastiera, con focus visibile.
- [ ] Funziona con `prefers-reduced-motion`.
