import { test, expect } from '@playwright/test';
test('crea scheda, registra, corregge, ricarica, termina e consulta storico', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Crea la tua scheda' }).click();
  await page.getByRole('button', { name: 'Aggiungi giornata' }).click();
  await page.getByLabel('Nome giornata 1').fill('Gambe');
  await page.getByRole('button', { name: 'Nuovo esercizio' }).click();
  await page.getByLabel('Nome esercizio', { exact: true }).fill('Squat');
  await page.getByLabel('Serie', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Salva scheda' }).click();
  await expect(page.getByText('Scheda salvata.')).toBeVisible();
  await page.getByRole('button', { name: 'Allenamento', exact: true }).click();
  await page.getByRole('button', { name: 'Inizia allenamento' }).click();
  await page.getByLabel('Carico (kg)').fill('32,5');
  await page.getByLabel('Ripetizioni', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Conferma serie', exact: true }).click();
  await expect(page.getByText('1 / 2 serie')).toBeVisible();
  await expect(page.getByRole('button', { name: '+15 s' })).toBeVisible();
  await page.getByRole('button', { name: 'Modifica serie 1' }).click();
  await page.getByLabel('Carico corretto (kg)').fill('35');
  await page.getByRole('button', { name: 'Salva correzione' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByLabel('Carico (kg)').fill('32,');
  await expect(page.getByText('Salvato', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Riprendi allenamento' }).click();
  await expect(page.getByLabel('Carico (kg)')).toHaveValue('32,');
  // la freccia riporta alla lista degli allenamenti; la sessione resta aperta
  await page.getByRole('button', { name: 'Torna agli allenamenti' }).click();
  await expect(page.getByText('1 di 2 serie completate', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Riprendi allenamento' }).click();
  await expect(page.getByText('1 / 2 serie')).toBeVisible();
  await page.getByRole('button', { name: 'Termina allenamento' }).click();
  await expect(page.getByText('1 serie non svolta', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Salva sessione parziale' }).click();
  await expect(page.getByRole('heading', { name: 'Riepilogo allenamento' })).toBeVisible();
  await page.getByRole('button', { name: 'Storico', exact: true }).click();
  await page.getByRole('button', { name: /Gambe/ }).click();
  await expect(page.getByText('35 kg × 10')).toBeVisible();
});
test('demo non inventa progressi e conferme sopravvivono offline', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Carica scheda dimostrativa' }).click();
  await expect(page.getByText('Demo', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Storico', exact: true }).click();
  await expect(page.getByText('La prima pagina è da scrivere.')).toBeVisible();
  await page.getByRole('button', { name: 'Allenamento', exact: true }).click();
  await page.getByRole('button', { name: 'Inizia allenamento' }).first().click();
  await page.getByLabel('Carico (kg)').fill('0');
  await page.getByLabel('Ripetizioni', { exact: true }).fill('12');
  await page.getByRole('button', { name: 'Conferma serie', exact: true }).click();
  await expect(page.getByText('Salvato', { exact: true })).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Riprendi allenamento' }).click();
  await expect(page.getByText('1 / 9 serie')).toBeVisible();
  await page.getByLabel('Carico (kg)').fill('20');
  await page.getByLabel('Ripetizioni', { exact: true }).fill('8');
  await page.getByRole('button', { name: 'Conferma serie', exact: true }).click();
  await expect(page.getByText('2 / 9 serie')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Riprendi allenamento' }).click();
  await expect(page.getByText('2 / 9 serie')).toBeVisible();
});
test('telefono a 360 px: controlli raggiungibili, nomi lunghi, molte serie e giorni su una riga', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Crea la tua scheda' }).click();
  await page.getByRole('button', { name: 'Aggiungi giornata' }).click();
  const targets = await page.locator('.weekdays label').evaluateAll((nodes) =>
    nodes.map((n) => ({
      width: n.getBoundingClientRect().width,
      height: n.getBoundingClientRect().height,
      top: n.getBoundingClientRect().top,
    })),
  );
  // sette cerchi su una riga: alti 44 px, larghi almeno 36 px anche a 360 px
  expect(targets).toHaveLength(7);
  expect(new Set(targets.map((r) => Math.round(r.top))).size).toBe(1);
  expect(targets.every((r) => r.width >= 36 && r.height >= 44)).toBe(true);
  for (let i = 0; i < 8; i++) {
    await page.getByRole('button', { name: 'Nuovo esercizio' }).click();
    await page
      .getByLabel('Nome esercizio', { exact: true })
      .nth(i)
      .fill(
        i === 0
          ? 'Rematore con manubrio a un braccio con appoggio su panca, movimento controllato e pausa in contrazione'
          : 'Esercizio ' + (i + 1),
      );
  }
  await page.getByRole('button', { name: 'Salva scheda' }).click();
  await expect(page.getByText('Scheda salvata.')).toBeVisible();
  await page.getByRole('button', { name: 'Allenamento', exact: true }).click();
  await page.getByRole('button', { name: 'Inizia allenamento' }).click();
  await page.getByLabel('Carico (kg)').fill('32,5');
  await page.getByLabel('Ripetizioni', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Conferma serie', exact: true }).click();
  await expect(page.getByText('1 / 24 serie')).toBeVisible();
  await page.getByLabel('Carico (kg)').fill('35');
  await page.getByLabel('Ripetizioni', { exact: true }).fill('8');
  await page.getByRole('button', { name: 'Conferma serie', exact: true }).click();
  await expect(page.getByText('2 / 24 serie')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole('button', { name: 'Annulla conferma serie 2' }).click();
  await expect(page.getByText('1 / 24 serie')).toBeVisible();
});
test('elimina scheda dopo conferma e torna alla schermata iniziale', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Crea la tua scheda' }).click();
  await page.getByRole('button', { name: 'Aggiungi giornata' }).click();
  await page.getByRole('button', { name: 'Nuovo esercizio' }).click();
  await page.getByLabel('Nome esercizio', { exact: true }).fill('Squat');
  await page.getByRole('button', { name: 'Salva scheda' }).click();
  await expect(page.getByText('Scheda salvata.')).toBeVisible();
  await page.getByRole('button', { name: 'Elimina scheda' }).click();
  await page.getByRole('button', { name: 'Annulla' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'Elimina scheda' }).click();
  await page.getByRole('button', { name: 'Elimina definitivamente' }).click();
  await expect(page.getByRole('button', { name: 'Crea la tua scheda' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Crea la tua scheda' })).toBeVisible();
});
