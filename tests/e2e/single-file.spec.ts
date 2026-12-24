import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { SITE } from '../../playwright.config';
import { COMPANY, createWorkspace, saveWithPassword, unlock } from './helpers';

const FILE = pathToFileURL(resolve('dist-offline/Finance-Talks-Close-Audit.html')).href;

test('the downloaded file works from disk with no network', async ({ page, context }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  context.on('request', (r) => requests.push(r.url()));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await context.setOffline(true);
  await page.goto(FILE);
  await createWorkspace(page);
  await saveWithPassword(page);
  await page.reload();
  await unlock(page);
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();
  expect(errors).toEqual([]);
  expect(requests.filter((u) => u !== FILE && !/^(blob|data):/.test(u))).toEqual([]);
});

test('its policy blocks connections from the page and the worker', async ({ page }) => {
  const connect = (url: string) =>
    fetch(url, { mode: 'no-cors' }).then(
      () => 'connected',
      () => 'blocked',
    );
  await page.goto(FILE);
  await createWorkspace(page);
  const started = page.waitForEvent('worker');
  await saveWithPassword(page);
  expect(await page.evaluate(connect, SITE)).toBe('blocked');
  expect(await (await started).evaluate(connect, SITE)).toBe('blocked');
});
