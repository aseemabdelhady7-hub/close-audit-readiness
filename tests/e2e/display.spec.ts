import { expect, test } from '@playwright/test';
import { createWorkspace } from './helpers';

test('starts in Arabic, right to left, and remembers English', async ({ page }, info) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Create a workspace' })).toBeVisible();
  await expect(page.getByText('not an audit opinion')).toBeVisible();
  for (const route of ['home', 'settings', 'privacy', 'about']) {
    await page.goto(`./#/${route}`);
    // The language menu names Arabic in Arabic; nothing else should.
    const text = (await page.locator('main').innerText()).replace('العربية', '');
    expect(text, route).not.toMatch(/[\u0621-\u064a]{2}/);
    await page.screenshot({ path: info.outputPath(`${route}-en.png`), fullPage: true });
  }
});

const SCREENS = [
  { name: 'laptop', width: 1280, height: 720 },
  { name: 'small-laptop', width: 1024, height: 600 },
  { name: 'phone', width: 390, height: 800 },
];

for (const scheme of ['light', 'dark'] as const) {
  for (const { name, ...viewport } of SCREENS) {
    test(`pages fit a ${name} screen in ${scheme}`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize(viewport);
      await page.goto('./');
      const check = async (label: string) => {
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, label).toBeLessThanOrEqual(0);
        await page.screenshot({ path: info.outputPath(`${label}.png`), fullPage: true });
      };
      await check('welcome');
      await createWorkspace(page);
      await check('workspaces');
      await page.getByRole('button', { name: 'تعديل' }).click();
      await check('form');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.getByRole('button', { name: 'احفظ بكلمة سر' }).click();
      await check('password');
      await page.keyboard.press('Escape');
      for (const [label, link] of [
        ['settings', 'الإعدادات والحفظ'],
        ['privacy', 'الخصوصية'],
        ['about', 'عن الأداة'],
      ] as const) {
        await page.getByRole('link', { name: link, exact: true }).click();
        await check(label);
      }
    });
  }
}
