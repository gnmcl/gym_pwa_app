import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const dir = 'docs/verification/final';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const issues = [],
  checks = [];
page.on('pageerror', (e) => issues.push(e.message));
async function capture(name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage: false });
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  checks.push({
    name,
    violations: scan.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      description: v.description,
      nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
    })),
    layout: await page.evaluate(() => ({
      viewport: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      smallButtons: [...document.querySelectorAll('button')]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
        })
        .map((e) => ({
          text: e.getAttribute('aria-label') || e.textContent?.trim(),
          width: e.getBoundingClientRect().width,
          height: e.getBoundingClientRect().height,
        })),
    })),
  });
}
await page.goto('http://localhost:4173');
await page.getByRole('button', { name: 'Crea la tua scheda' }).waitFor();
await capture('desktop-welcome');
await page.setViewportSize({ width: 360, height: 800 });
await capture('mobile-welcome');
await page.getByRole('button', { name: 'Carica scheda dimostrativa' }).click();
await capture('mobile-home');
await page.setViewportSize({ width: 1440, height: 1000 });
await capture('desktop-home');
await page.getByRole('button', { name: 'Inizia allenamento' }).first().click();
await page.getByLabel('Carico (kg)').fill('32,5');
await page.getByLabel('Ripetizioni', { exact: true }).fill('10');
await page.getByRole('button', { name: 'Conferma serie', exact: true }).click();
await page.getByText('Salvato', { exact: true }).waitFor();
await capture('desktop-session');
await page.locator('.set-form').scrollIntoViewIfNeeded();
await capture('desktop-recording');
await page.evaluate(() => window.scrollTo(0, 0));
await page.setViewportSize({ width: 360, height: 800 });
await capture('mobile-session');
await page.locator('.set-form').scrollIntoViewIfNeeded();
await capture('mobile-recording');
await page.evaluate(() => window.scrollTo(0, 0));
await page.setViewportSize({ width: 768, height: 1024 });
await capture('tablet-session');
await page.locator('.set-form').scrollIntoViewIfNeeded();
await capture('tablet-recording');
await page.evaluate(() => window.scrollTo(0, 0));
await page.setViewportSize({ width: 720, height: 900 });
await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
await capture('zoom-session');
await page.evaluate(() => (document.documentElement.style.fontSize = ''));
await page.setViewportSize({ width: 360, height: 800 });
await page.getByRole('button', { name: 'Scheda', exact: true }).click();
await capture('mobile-editor');
await page.locator('.weekday-field').first().scrollIntoViewIfNeeded();
await capture('mobile-weekdays');
await page.getByRole('button', { name: 'Impostazioni', exact: true }).click();
await capture('mobile-settings');
await page.getByRole('button', { name: 'Storico', exact: true }).click();
await capture('mobile-empty-history');
await page.getByRole('button', { name: 'Allenamento', exact: true }).focus();
await page.keyboard.press('Tab');
checks.push({
  focus: await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    outline: getComputedStyle(document.activeElement).outlineStyle,
  })),
});
await writeFile(`${dir}/browser-audit.json`, JSON.stringify({ issues, checks }, null, 2));
await browser.close();
console.log(
  JSON.stringify(
    {
      issues,
      checks: checks.map((c) => ({
        name: c.name,
        violations: c.violations?.map((v) => v.id),
        layout: c.layout,
        focus: c.focus,
      })),
    },
    null,
    2,
  ),
);
