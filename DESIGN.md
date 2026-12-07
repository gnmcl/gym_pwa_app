---
name: Serie
description: Una serie alla volta, con dati leggibili e conferme esplicite.
colors:
  bg: "#111410"
  surface: "#1b1f1a"
  raised: "#252a23"
  line: "#394035"
  text: "#f2f4ee"
  muted: "#aeb6a7"
  lime: "#cdf264"
  danger: "#ffac9e"
  warning: "#f2cf89"
  primary-text: "#18200c"
  primary-hover: "#dbff83"
  secondary-hover: "#343c2c"
  input-bg: "#151912"
  input-line: "#495043"
  placeholder: "#8e9885"
  danger-bg: "#46251f"
  danger-text: "#ffd2c9"
  active-nav: "#29341a"
typography:
  display:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "5.7rem"
    fontWeight: 700
    lineHeight: 0.96
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.04
  body:
    fontFamily: "Manrope Variable, sans-serif"
    fontSize: "1rem"
    fontWeight: 450
    lineHeight: 1.65
  label:
    fontFamily: "Manrope Variable, sans-serif"
    fontSize: "0.82rem"
    fontWeight: 600
  numeric-input:
    fontFamily: "Manrope Variable, sans-serif"
    fontSize: "2.1rem"
    fontWeight: 650
rounded:
  badge: "6px"
  weekday: "8px"
  control: "10px"
  panel: "14px"
  dialog: "18px"
spacing:
  tight: "8px"
  compact: "12px"
  control-gap: "14px"
  small: "16px"
  medium: "20px"
  section: "24px"
  panel: "28px"
  large: "32px"
components:
  button-primary:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.primary-text}"
    rounded: "{rounded.control}"
    padding: "12px 19px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "12px 19px"
  button-secondary-hover:
    backgroundColor: "{colors.secondary-hover}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  button-danger:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger-text}"
    rounded: "{rounded.control}"
    padding: "12px 19px"
  input:
    backgroundColor: "{colors.input-bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "11px 13px"
  badge:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.muted}"
    rounded: "{rounded.badge}"
    padding: "5px 9px"
  day-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "26px"
  nav-active:
    backgroundColor: "{colors.active-nav}"
    textColor: "{colors.lime}"
    padding: "14px 18px"
  weekday:
    textColor: "{colors.muted}"
    rounded: "{rounded.weekday}"
    height: "44px"
    padding: "0 10px"
  rest-panel:
    backgroundColor: "#252e1d"
    rounded: "{rounded.panel}"
    padding: "18px 22px"
---

# Design System: Serie

## Overview

**Creative North Star: "Una serie alla volta"**

Serie usa superfici antracite e grafite con una lieve tinta verde, titoli condensati e numeri ben distinti. Il lime rende riconoscibili le azioni principali e gli stati selezionati o confermati. L'interfaccia privilegia la lettura rapida durante l'allenamento.

Questo documento descrive l'implementazione in `src/styles.css`, `src/App.tsx` e `src/components/`, non una proposta futura. La fotografia scurita appartiene alla schermata iniziale; le superfici operative sono prevalentemente tipografiche.

**Key Characteristics:**

- Contrasto tra titoli condensati e controlli in Manrope.
- Superfici scure separate da bordi sottili.
- Lime per azioni principali, selezione e conferma.
- Valori numerici tabulari e stati descritti anche con testo.

## Colors

### Primary

Il lime identifica conferma, avanzamento, selezione e focus. Il testo scuro sul pulsante primario mantiene la gerarchia anche accanto a controlli secondari.

### Neutral

`bg` è il fondo generale; `surface` ospita schede e moduli; `raised` distingue controlli secondari e indicatori. `line` separa contenuti. `text` porta i dati principali, `muted` descrizioni e metadati. I campi hanno fondo e bordo propri.

I colori semantici `danger` e `warning` accompagnano errori e avvisi. Le azioni distruttive hanno fondo rosso scuro e testo chiaro. Gli stati restano comprensibili tramite etichette, icone o messaggi: il colore non è l'unico segnale.

## Typography

Barlow Condensed è usato per titoli, marchio e numerazione delle giornate. Manrope Variable è usato per testo, etichette, controlli e dati. I valori nella frontmatter descrivono i ruoli base desktop; la scala non è un rapporto modulare unico.

Il titolo introduttivo scende a 4.7rem su mobile; il titolo pagina a 2.7rem e i titoli standard a 1.9rem. I titoli dell'esercizio hanno una scala dedicata, 2.7rem desktop e 2.5rem mobile. I sottotitoli ordinari usano Manrope, 1.1rem e peso 700. I paragrafi hanno misura massima di 70ch; molte descrizioni operative usano 0.8–0.9rem.

Le cifre sono tabulari. I campi di registrazione hanno peso 650 e testo centrato; scendono a 2rem entro 760px e 1.85rem entro 480px. Le etichette conservano maiuscole e minuscole naturali.

## Layout

Su desktop la testata misura 88px e la navigazione laterale 228px. Il contenuto ha padding 48px 56px 80px e larghezza massima 1420px. Da 1500px il contenitore si centra con una riserva laterale per la navigazione. Entro 1100px la barra laterale scende a 188px e il padding del contenuto si riduce.

Entro 760px la testata misura 76px, la navigazione diventa una barra inferiore fissa di 74px più safe area, e il contenuto ha margini laterali di 20px. Il fondo del contenuto lascia spazio alla barra. Le giornate passano da due colonne a una entro 480px.

La sessione ha elenco esercizi e area di registrazione affiancati su desktop. Su mobile l'elenco diventa una striscia orizzontale scorrevole, seguita dall'esercizio attivo. I campi carico/ripetizioni restano in due colonne. Il recupero attuale è nel flusso normale (`position: static`), sotto il modulo; non è sticky. La barra di salvataggio dell'editor è invece sticky, sopra la navigazione mobile. Con viewport bassa e campo a fuoco, la navigazione mobile scompare e il salvataggio torna nel flusso.

## Elevation & Depth

La profondità deriva principalmente da toni e bordi. Schede e campi non hanno ombre. Il pannello recupero usa un'ombra contenuta (`0 8px 22px #090e0860`); il dialogo una più ampia (`0 22px 70px #0008`) e un backdrop scuro. La foto introduttiva usa luminosità e saturazione ridotte, con gradiente scuro per sostenere il testo.

## Shapes

Controlli e campi condividono angoli morbidi; pannelli e dialoghi sono più arrotondati. Badge e selettori dei giorni hanno raggi più piccoli. Impostazioni, stato e numero della serie usano forme circolari. I bordi ordinari sono di 1px. Icone SVG lineari, senza riempimento, usano tratti arrotondati di 1.7px.

## Components

- **Pulsanti:** quattro varianti, `primary`, `secondary` (default), `ghost` e `danger`. Altezza minima ordinaria 48px; azioni compatte 44px. Hover cambia il fondo, pressione sposta di 1px; disabilitato usa opacità 0.45. Le transizioni di colore/fondo durano 0.16s e vengono rimosse con movimento ridotto.
- **Focus:** anello lime di 2px, offset 4px; i giorni selezionabili usano offset 3px. Input e select cambiano anche colore del bordo. Il caricamento file mostra focus sul contenitore.
- **Campi:** etichette visibili sopra il controllo, altezza minima 48px. I campi numerici principali misurano 80px su desktop e 74px su mobile. Valori suggeriti e valori confermati hanno testi distinti.
- **Badge e giorni:** badge piccoli per metadati, variante lime per evidenza. I giorni sono checkbox con etichette visive, alte almeno 44px; selezione verde scuro, testo lime e bordo più evidente.
- **Schede:** fondo `surface`, bordo `line`, padding dipendente dal contesto. La giornata mostra numero, titolo, riepilogo ed azione; il modulo serie porta due campi e una conferma a tutta larghezza, alta almeno 54px.
- **Navigazione:** icona e testo, stato corrente semantico. Desktop con fondo verde scuro sulla voce attiva; mobile con testo e icona lime su fondo trasparente.
- **Recupero:** tempo tabulare, stato testuale, incremento, salto e preset. Alla scadenza cambia il testo e il bordo diventa lime. Il pannello rimane sotto i campi.
- **Dialoghi:** elemento HTML `dialog`, titolo, chiusura esplicita, scroll interno e backdrop. Larghezza massima 580px, con spazio laterale e altezza limitata dal viewport.

## Do's and Don'ts

### Do:

- **Do** riusare i token CSS esistenti per sfondi, testo, bordi e lime.
- **Do** mantenere etichette, unità e conferme esplicite accanto ai valori.
- **Do** conservare focus visibile, safe area e controlli raggiungibili al tocco.
- **Do** verificare contenuti lunghi, viewport stretti e movimento ridotto.

### Don't:

- **Don't** usare il colore come unico indicatore di stato.
- **Don't** presentare valori precedenti come serie già confermate.
- **Don't** sovrapporre il recupero ai campi di registrazione.
- **Don't** aggiungere ombre alle schede ordinarie o trasformare i badge in pulsanti senza uno stato interattivo.
