import { expect, test } from '@playwright/test';

const SOURCE = '【1】\n简体：1. 数码世界\nEnglish: 1. Keep it alive.\n\n【2】\n简体：2. 完整建模\nEnglish: 2. Full 3D!';

test('把提取英文的步骤存为流程，刷新后对新文本一键执行并一次撤销', async ({ page }) => {
  await page.goto('/');
  const editor = page.getByRole('textbox', { name: '文本输入区域' });
  const rail = page.getByRole('complementary', { name: '文本操作' });
  await editor.fill(SOURCE);
  await rail.getByRole('button', { name: '去除括号' }).click();
  await rail.getByRole('button', { name: '去除中文行' }).click();
  await rail.getByRole('button', { name: '查找替换' }).click();
  await page.getByRole('textbox', { name: '查找内容' }).fill('English:');
  await page.getByRole('button', { name: '替换所有匹配项' }).click();
  await expect(editor).not.toHaveValue(/English/);
  await rail.getByRole('button', { name: '去除数字前缀' }).click();
  await rail.getByRole('button', { name: '去除空行' }).click();
  await expect(editor).toHaveValue('Keep it alive.\nFull 3D!');

  await page.getByRole('button', { name: '存为流程' }).click();
  const dialog = page.getByRole('dialog', { name: '存为流程' });
  await expect(dialog.getByRole('listitem')).toHaveText([
    /去除括号/,
    /去除中文行/,
    /删除 “English:”/,
    /去除数字前缀/,
    /去除空行/,
  ]);
  await dialog.getByRole('textbox', { name: '流程名称' }).fill('提取英文');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();

  await page.reload();
  const next = SOURCE.replace('Keep it alive.', 'Another line.');
  await editor.fill(next);
  await rail.getByRole('button', { name: '提取英文', exact: true }).click();
  await expect(editor).toHaveValue('Another line.\nFull 3D!');
  await expect(
    page.getByRole('complementary', { name: '文本状态与历史' }).getByRole('button', { name: /^提取英文/ }),
  ).toContainText('5 步');
  await page.getByRole('button', { name: '撤销' }).click();
  await expect(editor).toHaveValue(next);
});

for (const [width, height] of [
  [375, 667],
  [1024, 768],
  [1440, 800],
]) {
  test(`流程存满时复制全文仍在视口内：${width}×${height}`, async ({ page }) => {
    await page.addInitScript(() => {
      const actions = [{ type: 'transform', id: 'remove-empty-lines' }];
      const recipes = Array.from({ length: 20 }, (_, i) => ({
        id: `${i}`,
        name: `一个名称比较长的整理流程第${i}号`,
        actions,
      }));
      localStorage.setItem('recipes', JSON.stringify(recipes));
    });
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.getByRole('textbox', { name: '文本输入区域' }).fill('正文');
    await expect(page.getByRole('list', { name: '流程' }).getByRole('listitem')).toHaveCount(20);
    await expect(page.getByRole('button', { name: '复制全文' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('textbox', { name: '文本输入区域' })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
