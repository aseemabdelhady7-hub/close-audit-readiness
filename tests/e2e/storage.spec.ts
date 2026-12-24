import { writeFileSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { COMPANY, createWorkspace, exportBackup, PASSWORD, saveWithPassword, storedText, unlock } from './helpers';

test('work before the first save stays in memory and says so', async ({ page }) => {
  await page.goto('./');
  await createWorkspace(page);
  await expect(page.getByText('عملك غير محفوظ')).toBeVisible();
  expect(await storedText(page)).not.toContain(COMPANY);
});

test('saved data is unreadable without the password', async ({ page }) => {
  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  const stored = await storedText(page);
  expect(stored).toContain('workspace/');
  for (const secret of [COMPANY, 'المركز الرئيسي', PASSWORD]) expect(stored).not.toContain(secret);

  await page.reload();
  await expect(page.getByText(COMPANY)).toHaveCount(0);
  await unlock(page, 'كلمة سر خاطئة تمامًا');
  await expect(page.getByRole('alert')).toContainText('كلمة السر غير صحيحة');
  await unlock(page);
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();
});

test('edits and deletions survive a reload', async ({ page }) => {
  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  await createWorkspace(page, 'ملف ثان');
  const row = page.getByRole('listitem').filter({ hasText: COMPANY });
  await row.getByRole('button', { name: 'تعديل' }).click();
  await page.getByRole('button', { name: 'أضف فرعًا' }).click();
  await page.getByRole('button', { name: 'حفظ التعديلات' }).click();
  await expect(page.getByRole('alert')).toContainText('الكود والاسم لكل فرع');
  await page.getByLabel('كود الفرع').last().fill('02');
  await page.getByLabel('اسم الفرع').last().fill('جدة');
  await page.getByRole('button', { name: 'حفظ التعديلات' }).click();
  await expect(row.getByText('عدد الفروع: 2')).toBeVisible();
  await page.getByRole('listitem').filter({ hasText: 'ملف ثان' }).getByRole('button', { name: 'حذف' }).click();
  await page.getByRole('button', { name: 'احذف ملف العمل' }).click();
  await expect(page.getByText('محفوظ ومشفّر')).toBeVisible();

  await page.reload();
  await unlock(page);
  await expect(row.getByText('عدد الفروع: 2')).toBeVisible();
  await expect(page.getByText('ملف ثان')).toHaveCount(0);
});

test('backup, erase everything, restore', async ({ page }) => {
  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  const backup = await exportBackup(page);
  expect(readFileSync(backup, 'utf8')).not.toContain(COMPANY);

  await page.getByRole('button', { name: 'امسح كل بياناتي' }).click();
  const erase = page.getByRole('dialog').getByRole('button', { name: 'امسح كل بياناتي' });
  await expect(erase).toBeDisabled();
  await page.getByLabel(/للتأكيد/).fill('امسح');
  await erase.click();
  await expect(page.getByText('مُسحت كل البيانات من هذا المتصفح.')).toBeVisible();
  expect(await page.evaluate(async () => (await indexedDB.databases()).length + localStorage.length)).toBe(0);

  await page.getByRole('button', { name: 'استعد نسخة احتياطية' }).click();
  await page.getByLabel(/ملف النسخة الاحتياطية/).setInputFiles(backup);
  await page.getByLabel('كلمة سر النسخة').fill('كلمة سر خاطئة تمامًا');
  await page.getByRole('button', { name: 'استعد النسخة', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('كلمة السر غير صحيحة');
  await page.getByLabel('كلمة سر النسخة').fill(PASSWORD);
  await page.getByRole('button', { name: 'استعد النسخة', exact: true }).click();
  await expect(page.getByText('استُعيدت النسخة الاحتياطية.')).toBeVisible();
  await page.getByRole('link', { name: 'ملفات العمل' }).click();
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();
});

test('a damaged backup changes nothing', async ({ page }, info) => {
  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  const bytes = readFileSync(await exportBackup(page));
  bytes[bytes.length - 1]! ^= 1;
  const damaged = info.outputPath('damaged.ftcar');
  writeFileSync(damaged, bytes);
  await page.getByRole('button', { name: 'استعد نسخة احتياطية' }).click();
  await page.getByLabel(/ملف النسخة الاحتياطية/).setInputFiles(damaged);
  await page.getByLabel('كلمة سر النسخة').fill(PASSWORD);
  await page.getByLabel('أوافق على استبدال البيانات الحالية').check();
  await page.getByRole('button', { name: 'استعد النسخة', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.reload();
  await page.getByRole('link', { name: 'ملفات العمل' }).click();
  await unlock(page);
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();
});

test('locks by itself after inactivity', async ({ page }) => {
  await page.clock.install();
  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  await page.clock.fastForward('14:00');
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();
  await page.clock.fastForward('01:30');
  await expect(page.getByText('أُقفلت الأداة بعد فترة خمول.')).toBeVisible();
  await expect(page.getByText(COMPANY)).toHaveCount(0);
  await unlock(page);
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();
});

test('the new password replaces the old one', async ({ page }) => {
  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  await page.getByRole('link', { name: 'الإعدادات والحفظ' }).click();
  await page.getByRole('button', { name: 'غيّر كلمة السر' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('كلمة السر الحالية').fill(PASSWORD);
  await dialog.getByLabel('كلمة السر الجديدة').fill('new password 77');
  await dialog.getByLabel('أعد كتابة كلمة السر').fill('new password 77');
  await dialog.getByLabel(/أفهم أن نسيان/).check();
  await dialog.getByRole('button', { name: 'غيّر كلمة السر' }).click();
  await expect(page.getByText('تغيّرت كلمة السر.')).toBeVisible();
  await page.getByRole('button', { name: 'قفل', exact: true }).click();
  await unlock(page);
  await expect(page.getByRole('alert')).toContainText('كلمة السر غير صحيحة');
  await unlock(page, 'new password 77');
  await expect(page.getByRole('heading', { name: 'الإعدادات والحفظ' })).toBeVisible();
});

test('a second tab cannot overwrite newer data', async ({ page, context }) => {
  await page.goto('./');
  await createWorkspace(page);
  await saveWithPassword(page);
  const other = await context.newPage();
  await other.goto('./');
  await unlock(other);
  await createWorkspace(other, 'من النافذة الثانية');
  await expect(page.getByText(/حُفظت تعديلات من نافذة أخرى/)).toBeVisible();
  await unlock(page);
  await expect(page.getByRole('heading', { name: 'من النافذة الثانية' })).toBeVisible();
  await expect(page.getByRole('heading', { name: COMPANY })).toBeVisible();
});
