import { expect, test, type Page } from '@playwright/test';

// 在同源空页面预置数据，避免与应用启动时的读取竞争。
async function historyState(page: Page, seed?: 'legacy' | 'v1' | 'future') {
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
        if (seed === 'legacy') store.put(['甲', '乙'], 'saved-history');
        if (seed === 'future') store.put({ version: 99, cursor: 0, steps: [] }, 'timeline');
        if (seed === 'v1') {
          const step = (id: string, text: string) => ({ id, kind: 'action', label: '旧步骤', text, updatedAt: 1 });
          store.put({ version: 1, cursor: 1, steps: [step('a', '甲'), step('b', '乙')] }, 'timeline');
          store.put('乙', 'saved-text');
        }
        const legacy = store.get('saved-history');
        const timeline = store.get('timeline');
        const steps = IDBKeyRange.bound('timeline-step:', 'timeline-step:\uffff');
        const stepKeys = store.getAllKeys(steps);
        const stepTexts = store.getAll(steps);
        const text = store.get('saved-text');
        transaction.oncomplete = () => {
          const texts = new Map(stepKeys.result.map((key, index) => [key, stepTexts.result[index]]));
          const record = timeline.result && {
            ...timeline.result,
            storedStepCount: texts.size,
            steps: timeline.result.steps.map((step: { id: string; updatedAt: number }) => ({
              ...step,
              text: texts.get(`timeline-step:${step.id}:${step.updatedAt}`),
            })),
          };
          resolve({ legacy: legacy.result, timeline: record, text: text.result });
        };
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
  await historyState(page, 'legacy');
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

test('读取单条记录存储的时间线，写入后每步分开存放并清除被替换的步骤', async ({ page }) => {
  await page.route('**/seed.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto('/seed.html');
  await historyState(page, 'v1');
  await page.goto('/');
  const editor = page.getByRole('textbox', { name: '文本输入区域' });
  await expect(editor).toHaveValue('乙');
  await expect.poll(() => historyState(page)).toMatchObject({ timeline: { version: 2, storedStepCount: 2 } });
  await page.keyboard.press('Control+z');
  await expect(editor).toHaveValue('甲');
  await editor.fill('丙');
  await expect
    .poll(() => historyState(page))
    .toMatchObject({ timeline: { cursor: 1, storedStepCount: 2, steps: [{ text: '甲' }, { text: '丙' }] } });
  await page.reload();
  await expect(editor).toHaveValue('丙');
  await page.getByRole('button', { name: '撤销' }).click();
  await expect(editor).toHaveValue('甲');
});

test('无法识别的历史记录不会被覆盖，清空历史后恢复保存', async ({ page }) => {
  await page.route('**/seed.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto('/seed.html');
  await historyState(page, 'future');
  await page.goto('/');
  await page.getByRole('textbox', { name: '文本输入区域' }).fill('新内容');
  await expect.poll(() => historyState(page)).toMatchObject({ text: '新内容' });
  await page.waitForTimeout(1000);
  expect(await historyState(page)).toMatchObject({ timeline: { version: 99 } });
  await page.getByRole('button', { name: '清空历史' }).click();
  await page.getByRole('button', { name: '清空', exact: true }).click();
  await expect
    .poll(() => historyState(page))
    .toMatchObject({ timeline: { version: 2, storedStepCount: 1, steps: [{ text: '新内容' }] } });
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
