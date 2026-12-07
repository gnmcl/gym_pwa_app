import { test, expect } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
async function record(page: import('@playwright/test').Page) {
  await page.getByLabel('Carico (kg)').fill('25');
  await page.getByLabel('Ripetizioni', { exact: true }).fill('8');
  await page.getByRole('button', { name: 'Conferma serie', exact: true }).click();
  await expect(page.getByText('Salvato', { exact: true })).toBeVisible();
}
test('backup esportabile, anteprima, sostituzione e ripristino sessione aperta', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Carica scheda dimostrativa' }).click();
  await page.getByRole('button', { name: 'Inizia allenamento' }).first().click();
  await record(page);
  await page.getByRole('button', { name: 'Impostazioni', exact: true }).click();
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Esporta backup JSON', exact: true }).click();
  const download = await dl;
  const path = (await download.path())!;
  const original = JSON.parse(await readFile(path, 'utf8'));
  expect(original.data.sessions[0].sets[0].value).toEqual({ weight: 25, reps: 8 });
  await page.locator('input[type=file]').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{'),
  });
  await expect(page.getByRole('alert')).toContainText('JSON');
  await page.locator('input[type=file]').setInputFiles(path);
  await expect(page.getByRole('dialog')).toContainText('Una sessione in corso da riprendere');
  await page.getByRole('button', { name: 'Conferma e sostituisci i dati' }).click();
  await page.getByRole('button', { name: 'Riprendi allenamento' }).click();
  await expect(page.getByText('1 / 9 serie')).toBeVisible();
  await page.getByRole('button', { name: 'Annulla conferma serie 1' }).click();
  await expect(page.getByText('0 / 9 serie')).toBeVisible();
  await expect(page.getByRole('button', { name: '+15 s' })).not.toBeVisible();
});
test('altra scheda non sovrascrive i dati e mostra il conflitto', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Carica scheda dimostrativa' }).click();
  await page.getByRole('button', { name: 'Inizia allenamento' }).first().click();
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: 'Riprendi allenamento' }).click();
  await record(page);
  await other.getByLabel('Carico (kg)').fill('99');
  await expect(other.getByRole('alert')).toContainText('altra scheda');
  await other.getByRole('button', { name: 'Riprova', exact: true }).click();
  await expect(other.getByRole('alert')).toContainText('altra scheda');
  await page.reload();
  await page.getByRole('button', { name: 'Riprendi allenamento' }).click();
  await expect(page.getByText('1 / 9 serie')).toBeVisible();
  await expect(page.getByText('25 kg')).toBeVisible();
});
test('aggiornamento resta in attesa durante una sessione e conserva i dati', async ({ page }) => {
  const path = 'dist/sw.js',
    original = await readFile(path, 'utf8');
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Carica scheda dimostrativa' }).click();
    await page.getByRole('button', { name: 'Inizia allenamento' }).first().click();
    await record(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.getByRole('button', { name: 'Riprendi allenamento' }).click();
    await writeFile(path, original + `\n// update integration ${Date.now()}\n`);
    await page.evaluate(async () => {
      const r = await navigator.serviceWorker.ready;
      await r.update();
    });
    await page.getByRole('button', { name: 'Impostazioni', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Aggiorna e riapri' })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByRole('button', { name: 'Aggiorna e riapri' })).toBeDisabled();
    await page.getByRole('button', { name: 'Allenamento', exact: true }).click();
    await expect(page.getByText('1 / 9 serie')).toBeVisible();
    await page.getByRole('button', { name: 'Termina allenamento' }).click();
    await page.getByRole('button', { name: 'Salva sessione parziale' }).click();
    await page.getByRole('button', { name: 'Impostazioni', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Aggiorna e riapri' })).toBeEnabled();
    await page.getByRole('button', { name: 'Aggiorna e riapri' }).click();
    await expect(page.getByRole('heading', { name: 'Il tuo allenamento.' })).toBeVisible();
    await page.getByRole('button', { name: 'Storico', exact: true }).click();
    await expect(page.getByRole('button', { name: /Full body A/ })).toBeVisible();
  } finally {
    await writeFile(path, original);
  }
});
test('una scheda non aggiornata non può applicare aggiornamenti durante la sessione di un’altra', async ({
  page,
  context,
}) => {
  const path = 'dist/sw.js',
    original = await readFile(path, 'utf8');
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Carica scheda dimostrativa' }).click();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    const other = await context.newPage();
    await other.goto('/');
    await other.getByRole('button', { name: 'Impostazioni', exact: true }).click();
    await page.getByRole('button', { name: 'Inizia allenamento' }).first().click();
    await record(page);
    await writeFile(path, original + `\n// stale-tab-test ${Date.now()}\n`);
    await other.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    await expect(other.getByRole('button', { name: 'Aggiorna e riapri' })).toBeVisible({
      timeout: 15000,
    });
    await other.getByRole('button', { name: 'Aggiorna e riapri' }).click();
    await expect(
      other.getByText(
        'Salva le modifiche e termina ogni sessione, anche nelle altre schede, prima di aggiornare.',
      ),
    ).toBeVisible();
    await expect(page.getByText('1 / 9 serie')).toBeVisible();
    expect(await page.evaluate(() => location.hash)).toBe('');
  } finally {
    await writeFile(path, original);
  }
});
test('la correzione invalida mostra l’errore dentro il dialog senza perdere input', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Carica scheda dimostrativa' }).click();
  await page.getByRole('button', { name: 'Inizia allenamento' }).first().click();
  await record(page);
  await page.getByRole('button', { name: 'Modifica serie 1' }).click();
  await page.getByLabel('Carico corretto (kg)').fill('-1');
  await page.getByRole('button', { name: 'Salva correzione' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
  await expect(page.getByLabel('Carico corretto (kg)')).toHaveValue('-1');
});
test('l’aggiornamento da un’altra scheda non ricarica un editor con modifiche', async ({
  page,
  context,
}) => {
  const path = 'dist/sw.js',
    original = await readFile(path, 'utf8');
  try {
    await page.goto('/');
    await page.getByRole('button', { name: 'Carica scheda dimostrativa' }).click();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    const other = await context.newPage();
    await other.goto('/');
    await other.getByRole('button', { name: 'Impostazioni', exact: true }).click();
    await page.getByRole('button', { name: 'Scheda', exact: true }).click();
    await page.getByLabel('Nome della scheda').fill('Bozza da conservare');
    await writeFile(path, original + `\n// external-activation ${Date.now()}\n`);
    await other.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    await expect(other.getByRole('button', { name: 'Aggiorna e riapri' })).toBeVisible({
      timeout: 15000,
    });
    await other.getByRole('button', { name: 'Aggiorna e riapri' }).click();
    await expect(other.getByRole('heading', { name: 'Il tuo allenamento.' })).toBeVisible();
    await expect(page.getByLabel('Nome della scheda')).toHaveValue('Bozza da conservare');
  } finally {
    await writeFile(path, original);
  }
});
