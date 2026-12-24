import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'ميزان مراجعة 2026';
export const COMPANY = 'شركة الأفق التجريبية';

export async function createWorkspace(page: Page, name = COMPANY) {
  await page.getByRole('button', { name: /^(أنشئ ملف عمل|ملف عمل جديد)$/ }).click();
  await page.getByLabel('اسم الشركة أو ملف العمل').fill(name);
  await page.getByRole('button', { name: 'أنشئ ملف العمل' }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

export async function saveWithPassword(page: Page, password = PASSWORD) {
  await page.getByRole('button', { name: 'احفظ بكلمة سر' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('كلمة السر', { exact: true }).fill(password);
  await dialog.getByLabel('أعد كتابة كلمة السر').fill(password);
  await dialog.getByLabel(/أفهم أن نسيان/).check();
  await dialog.getByRole('button', { name: 'شفّر واحفظ' }).click();
  await expect(page.getByText('محفوظ ومشفّر')).toBeVisible();
}

export async function unlock(page: Page, password = PASSWORD) {
  await page.getByLabel('كلمة السر', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'فتح', exact: true }).click();
}

export async function exportBackup(page: Page): Promise<string> {
  await page.getByRole('link', { name: 'الإعدادات والحفظ' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'صدّر نسخة احتياطية' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^finance-talks-backup-\d{4}-\d\d-\d\d\.ftcar$/);
  return file.path();
}

/** Everything the browser stored for the site, as searchable text. */
export function storedText(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const parts: string[] = [JSON.stringify({ ...localStorage }), JSON.stringify({ ...sessionStorage })];
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(name!);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      for (const store of db.objectStoreNames) {
        const rows = await new Promise<unknown[]>((resolve) => {
          const request = db.transaction(store).objectStore(store).getAll();
          request.onsuccess = () => resolve(request.result);
        });
        parts.push(
          JSON.stringify(rows, (_key, value) =>
            value instanceof Uint8Array ? new TextDecoder().decode(value) : value,
          ),
        );
      }
      db.close();
    }
    return parts.join('\n');
  });
}
