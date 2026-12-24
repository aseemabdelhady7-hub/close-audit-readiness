import { appendFileSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import { writeServiceWorker } from '../../scripts/service-worker.mjs';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
let server: Server;
let root: string;

test.beforeEach(async ({ page }, info) => {
  root = info.outputPath('site');
  cpSync('dist', root, { recursive: true });
  server = createServer((request, response) => {
    const path = new URL(request.url!, 'http://x').pathname;
    try {
      const body = readFileSync(join(root, path === '/' ? 'index.html' : path));
      response.writeHead(200, { 'content-type': TYPES[extname(path) || '.html'] ?? 'text/plain' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  }).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
});
test.afterEach(() => {
  server.closeAllConnections();
  server.close();
});

const publish = () => {
  const index = join(root, 'index.html');
  writeFileSync(index, readFileSync(index, 'utf8').replace('<div id="root">', '<div id="root" data-next>'));
  writeServiceWorker(root, '9.9.9');
};

test('a new version waits for the user, then replaces the old one', async ({ page }) => {
  await expect(page.locator('#root[data-next]')).toHaveCount(0);
  publish();
  await page.reload();
  await expect(page.getByText('نسخة أحدث جاهزة.')).toBeVisible();
  await expect(page.locator('#root[data-next]')).toHaveCount(0);
  await page.getByRole('button', { name: 'حدّث الآن' }).click();
  await expect(page.locator('#root[data-next]')).toHaveCount(1);
  expect(await page.evaluate(async () => (await caches.keys()).length)).toBe(1);
});

test('a file that does not match its published hash is refused', async ({ page }) => {
  publish();
  appendFileSync(join(root, 'icon.svg'), '<!-- changed after the build -->');
  const outcome = await page.evaluate(async () => {
    const registration = (await navigator.serviceWorker.getRegistration())!;
    const found = new Promise<ServiceWorker>((resolve) =>
      registration.addEventListener('updatefound', () => resolve(registration.installing!)),
    );
    await registration.update();
    const worker = await found;
    return new Promise<string>((resolve) => {
      const check = () => ['installed', 'redundant'].includes(worker.state) && resolve(worker.state);
      worker.addEventListener('statechange', check);
      check();
    });
  });
  expect(outcome).toBe('redundant');
  await page.reload();
  await expect(page.locator('#root[data-next]')).toHaveCount(0);
});
