import { readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { SITE } from '../../playwright.config';
import { COMPANY, createWorkspace, exportBackup, saveWithPassword, unlock } from './helpers';

const tryToConnect = (url: string) =>
  fetch(url).then(
    () => 'connected',
    () => 'blocked',
  );

test('a full session requests only the files of the tool', async ({ page, context }) => {
  const requests: { url: string; method: string; body: string | null }[] = [];
  context.on('request', (r) => requests.push({ url: r.url(), method: r.method(), body: r.postData() }));

  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  await exportBackup(page);
  await page.getByRole('link', { name: 'الخصوصية' }).click();
  await page.getByRole('link', { name: 'عن الأداة' }).click();
  await page.reload();
  await page.getByRole('link', { name: 'ملفات العمل' }).click();
  await unlock(page);
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();

  const own = new Set(
    readdirSync('dist', { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => new URL(`${f.parentPath}/${f.name}`.replaceAll('\\', '/').replace(/^dist\//, ''), SITE).href),
  ).add(SITE);
  expect(requests.length).toBeGreaterThan(3);
  // blob: is the in-page worker and the backup download. edge: and chrome: are the browser's own
  // windows, such as the downloads popup; pages cannot request them. None of these is network.
  const network = requests.filter((r) => !/^(blob|data|edge|chrome):/.test(r.url));
  expect(network.filter((r) => !own.has(r.url) || r.method !== 'GET' || r.body)).toEqual([]);
});

test('the browser blocks connections from the page, even to its own site', async ({ page }) => {
  await page.goto('./');
  expect(await page.evaluate(tryToConnect, SITE)).toBe('blocked');
});

/** Starts a save and returns the encryption worker, which stays alive while unlocked. */
async function vaultWorker(page: Page) {
  await page.goto('./');
  await createWorkspace(page);
  const started = page.waitForEvent('worker');
  await saveWithPassword(page);
  return started;
}

test('the browser blocks connections from the worker too', async ({ page }) => {
  const worker = await vaultWorker(page);
  expect(worker.url()).toMatch(/^blob:/);
  expect(await worker.evaluate(tryToConnect, SITE)).toBe('blocked');
});

test('without the policy the same calls succeed, so the two tests above prove something', async ({ page }) => {
  await page.route(SITE, async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/, '');
    await route.fulfill({ response, body: html });
  });
  const worker = await vaultWorker(page);
  expect(await page.evaluate(tryToConnect, `${SITE}icon.svg`)).toBe('connected');
  expect(await worker.evaluate(tryToConnect, `${SITE}icon.svg`)).toBe('connected');
});
test('normal use triggers no policy violation and no console error', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  for (const name of ['الإعدادات والحفظ', 'الخصوصية', 'عن الأداة']) {
    await page.getByRole('link', { name, exact: true }).click();
  }
  expect(problems).toEqual([]);
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await createWorkspace(page);
  await saveWithPassword(page);
  await page.reload();
  await unlock(page);
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').length;
  });
  expect(fonts).toBeGreaterThan(0);
});

test('feedback opens an empty GitHub form with a warning beside it', async ({ page }) => {
  await page.goto('./#/about');
  const link = page.getByRole('link', { name: 'اكتب ملاحظة على GitHub' });
  await expect(link).toHaveAttribute(
    'href',
    'https://github.com/aseemabdelhady7-hub/close-audit-readiness/issues/new?template=feedback.yml',
  );
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.getByText(/لا ترفع ملفات حقيقية/)).toBeVisible();
  await expect(page.getByText('عاصم عبدالهادي')).toBeVisible();
});
