import { expect, test } from '@playwright/test';

test('历史自动轮换，超大快照刷新后仍可撤销和重做', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('historyLimit', '1');
    localStorage.setItem('historyMaxChars', '1000');
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const editor = page.getByRole('textbox', { name: '文本输入区域' });
  const input = `${'文'.repeat(1500)}(备注)`;
  const output = '文'.repeat(1500);
  await editor.fill(input);
  await page.getByRole('button', { name: '去除括号', exact: true }).click();
  await expect(editor).toHaveValue(output);
  const historyButton = page.getByRole('button', { name: '打开历史记录', exact: true });
  await expect(historyButton).not.toHaveClass(/text-rose/);
  await expect(page.getByText(/历史记录已达上限/)).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('jianfan-text-tool');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          return await new Promise<unknown>((resolve, reject) => {
            const request = database.transaction('key-value').objectStore('key-value').get('saved-history');
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        } finally {
          database.close();
        }
      }),
    )
    .toEqual([input]);
  await page.reload();
  await expect(editor).toHaveValue(output);
  await page.getByRole('button', { name: '撤销编辑', exact: true }).click();
  await expect(editor).toHaveValue(input);
  await page.getByRole('button', { name: '重做编辑', exact: true }).click();
  await expect(editor).toHaveValue(output);

  await editor.fill('新的(备注)');
  await page.getByRole('button', { name: '去除括号', exact: true }).click();
  await historyButton.click();
  await expect(page.getByRole('dialog', { name: '历史记录', exact: true })).toContainText('新的(备注)');
  await expect(page.getByRole('button', { name: '恢复', exact: true })).toHaveCount(1);
  await page.getByRole('button', { name: '关闭历史记录', exact: true }).click();
  await page.getByRole('button', { name: '打开设置', exact: true }).click();
  const settings = page.getByRole('dialog', { name: '设置', exact: true });
  await expect(settings.getByRole('heading', { name: '历史记录保留' })).toBeVisible();
  expect(
    await settings.evaluate((element) => {
      const body = element.lastElementChild!;
      return body.scrollHeight <= body.clientHeight + 1;
    }),
  ).toBe(true);
});
