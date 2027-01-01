import { expect, test, type Page } from '@playwright/test';

// 在同源空页面预置数据，避免与应用启动时的读取竞争。
async function historyState(page: Page, seed = false) {
  return page.evaluate(async (seed) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('jianfan-text-tool', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('key-value');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction('key-value', seed ? 'readwrite' : 'readonly');
        const store = transaction.objectStore('key-value');
        if (seed) store.put(['甲', '乙'], 'saved-history');
        const legacy = store.get('saved-history');
        const timeline = store.get('timeline');
        const text = store.get('saved-text');
        transaction.oncomplete = () => resolve({ legacy: legacy.result, timeline: timeline.result, text: text.result });
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }, seed);
}

test('刷新后恢复清理步骤，可撤销和重做', async ({ page }) => {
  await page.goto('/');
  const editor = page.getByRole('textbox', { name: '文本输入区域' });
  const output = '文'.repeat(1500);
  const input = `${output}(备注)`;
  await editor.fill(input);
  await page.getByRole('button', { name: '去除括号', exact: true }).click();
  await expect(editor).toHaveValue(output);
  await expect
    .poll(() => historyState(page))
    .toMatchObject({ text: output, timeline: { cursor: 2, steps: [{ text: '' }, { text: input }, { text: output }] } });
  await page.reload();
  await expect(editor).toHaveValue(output);
  await page.getByRole('button', { name: '撤销' }).click();
  await expect(editor).toHaveValue(input);
  await page.getByRole('button', { name: '重做' }).click();
  await expect(editor).toHaveValue(output);
});

test('迁移旧历史，在新时间线写入后删除旧键', async ({ page }) => {
  await page.route('**/seed.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto('/seed.html');
  await historyState(page, true);
  await page.goto('/');
  const history = page.getByRole('complementary', { name: '文本状态与历史' });
  await expect(history.getByRole('button', { name: /^旧记录/ })).toHaveCount(2);
  await page.getByRole('textbox', { name: '文本输入区域' }).fill('丙');
  await expect
    .poll(() => historyState(page))
    .toMatchObject({
      legacy: undefined,
      timeline: { cursor: 3, steps: [{ text: '甲' }, { text: '乙' }, { text: '' }, { text: '丙' }] },
    });
});

test('中文输入法组词期间只更新正文，提交后一步撤回', async ({ page, context }) => {
  await page.goto('/');
  const editor = page.getByRole('textbox', { name: '文本输入区域' });
  const steps = page.getByRole('complementary', { name: '文本状态与历史' }).getByRole('listitem');
  await editor.focus();
  const session = await context.newCDPSession(page);
  for (const text of ['zhong', 'zhongwen']) {
    await session.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
    await expect(editor).toHaveValue(text);
    await expect(page.getByTestId('editor-mirror')).toHaveText(text);
    await expect(steps).toHaveCount(1);
    await expect(page.getByRole('button', { name: '撤销' })).toBeDisabled();
  }
  await session.send('Input.insertText', { text: '中文' });
  await expect(editor).toHaveValue('中文');
  await expect(steps).toHaveCount(2);
  await page.keyboard.press('Control+z');
  await expect(editor).toHaveValue('');
  await page.keyboard.press('Control+y');
  await expect(editor).toHaveValue('中文');
});
