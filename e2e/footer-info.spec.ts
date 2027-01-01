import { expect, test, type Page } from '@playwright/test';

async function revealFooter(page: Page) {
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.move(width / 2, height - 30);
  return page.locator('#footer-info');
}

async function openFooterEditor(page: Page) {
  await page.getByRole('button', { name: '打开设置' }).click();
  await page.getByRole('button', { name: '编辑底部信息栏' }).click();
  return page.getByRole('dialog', { name: '编辑底部信息栏' });
}

test('旧版内容自动迁移，修改后刷新保留', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2025-03-11T11:30'));
  await page.addInitScript(() => {
    if (!localStorage.getItem('footerInfo')) localStorage.setItem('savedTextStorageMode', 'local-cache');
  });
  await page.goto('/');
  const footer = await revealFooter(page);
  await expect(footer).toHaveText('🕘娟离开的第10天3小时😭');
  await expect(footer).toHaveCSS('opacity', '0.95');

  const dialog = await openFooterEditor(page);
  const preview = dialog.getByLabel('预览');
  await expect(dialog).toBeFocused();

  // 未聚焦过的输入框在末尾插入。
  await dialog.getByRole('button', { name: '在“到达后显示”中插入分钟' }).click();
  await expect(preview).toHaveText('🕘娟离开的第10天3小时😭30');

  await dialog.getByLabel('目标时间（可选）').fill('2025-03-13T12:30');
  const before = dialog.getByLabel('到达前显示', { exact: true });
  await before.fill('出发还有天');
  await before.evaluate((input: HTMLInputElement) => input.setSelectionRange(4, 4));
  await dialog.getByRole('button', { name: '在“到达前显示”中插入天数' }).click();
  await expect(before).toBeFocused();
  await expect(before).toHaveValue('出发还有{天数}天');
  await expect(preview).toHaveText('出发还有2天');
  await dialog.getByLabel('点击时飘出').fill('🚀');
  await dialog.getByRole('button', { name: '保存' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: '编辑底部信息栏' })).toBeFocused();

  await page.reload();
  await revealFooter(page);
  await expect(footer).toHaveText('出发还有2天');
  await footer.click();
  await expect(page.locator('#emoji-particle-container')).toHaveText('🚀');
});

test('新用户默认不显示，可设置固定文字', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('savedTextStorageMode'))).toBe('local-cache');
  await page.reload();
  const footer = await revealFooter(page);
  await expect(footer).toHaveText('');
  await expect(footer).toHaveAttribute('aria-hidden', 'true');

  await page.setViewportSize({ width: 375, height: 667 });
  const dialog = await openFooterEditor(page);
  const save = dialog.getByRole('button', { name: '保存' });
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByLabel('预览')).toHaveText('不显示');

  const content = dialog.getByLabel('显示内容');
  await content.fill('第{天数}天');
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(save).toBeDisabled();
  await content.fill('早点睡');
  await expect(dialog.getByRole('alert')).toBeHidden();
  await save.click();
  await expect(dialog).toBeHidden();

  await page.getByRole('button', { name: '编辑底部信息栏' }).click();
  await content.fill('放弃的修改');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('dialog', { name: '设置' })).toBeVisible();
  await page.keyboard.press('Escape');
  await revealFooter(page);
  await expect(footer).toHaveText('早点睡');
  await expect(footer).toHaveCSS('opacity', '0.95');
});
