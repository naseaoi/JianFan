import { expect, test, type Locator, type Page } from '@playwright/test';

const LONG_TEXT = `${'长文本'.repeat(100001)}\n末尾`;

async function openApp(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

async function setTextareaValue(textarea: Locator, value: string) {
  await textarea.evaluate((element, nextValue) => {
    const textareaElement = element as HTMLTextAreaElement;
    const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
    valueSetter?.call(textareaElement, nextValue);
    textareaElement.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

test.describe('应用冒烟', () => {
  test('首次选中简：按 Ctrl+H 时允许查找和替换 Worker 冷启动', async ({ page }) => {
    await page.clock.install();
    let starts = 0;
    await page.route(/\/textSearchWorker(?:-[\w-]+)?\.(?:ts|js)(?:\?|$)/, async (route) => {
      // 加载时间超过查找和替换的运算预算，但在启动预算内。
      starts++;
      await page.clock.fastForward(2800);
      await route.continue();
    });
    await openApp(page);
    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await textarea.fill('简：第一段\n简：第二段');
    await textarea.evaluate((element: HTMLTextAreaElement) => {
      element.focus();
      element.setSelectionRange(0, 2);
    });
    await page.keyboard.press('ControlOrMeta+H');
    await expect(page.getByRole('textbox', { name: '查找内容' })).toHaveValue('简：');
    await expect(page.getByRole('textbox', { name: '替换内容' })).toBeFocused();
    await expect(page.getByText('1 / 2', { exact: true })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: '替换所有匹配项' }).click();
    await expect(textarea).toHaveValue('第一段\n第二段', { timeout: 10000 });
    expect(starts).toBeGreaterThanOrEqual(2);
  });

  test('提取英文后批量清理编号并正确处理分号和顿号', async ({ page }) => {
    await openApp(page);
    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await textarea.fill(
      '【1】\n简体：1. 数码世界\n繁體：1. 數碼世界\nEnglish: 1. Keep the Digital World alive.\n\n【2】\n简体：2. 完整建模\nEnglish: 2. Every detail; full 3D!',
    );
    await page.getByRole('button', { name: '去除括号' }).click();
    await page.getByRole('button', { name: '去除中文行' }).click();
    await page.getByRole('button', { name: '查找替换' }).click();
    await page.getByRole('textbox', { name: '查找内容' }).fill('English:');
    await page.getByRole('button', { name: '替换所有匹配项' }).click();
    await expect(textarea).toHaveValue('\n 1. Keep the Digital World alive.\n\n\n 2. Every detail; full 3D!');
    await page.getByRole('button', { name: '去除数字前缀' }).click();
    await page.getByRole('button', { name: '去除空行' }).click();
    await expect(textarea).toHaveValue('Keep the Digital World alive.\nEvery detail; full 3D!');
    await page.getByRole('button', { name: '自动换行' }).click();
    await expect(textarea).toHaveValue('Keep the Digital World alive.\nEvery detail;\nfull 3D!');

    await textarea.fill('First、\nSecond');
    await page.getByRole('textbox', { name: '自定义句末符号' }).fill('、');
    await page.getByRole('button', { name: '添加句末符号', exact: true }).click();
    await page.getByRole('button', { name: '添加句末符号', exact: true }).click();
    await expect(textarea).toHaveValue('First、\nSecond、');
  });

  test('深色主题在首帧前恢复', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('theme', 'dark');
      window.requestAnimationFrame(() => {
        (window as Window & { themeWasDarkAtFirstFrame?: boolean }).themeWasDarkAtFirstFrame =
          document.documentElement.style.colorScheme === 'dark';
      });
    });

    await openApp(page);

    await expect.poll(() => page.evaluate(() => document.documentElement.style.colorScheme === 'dark')).toBe(true);
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as Window & { themeWasDarkAtFirstFrame?: boolean }).themeWasDarkAtFirstFrame ?? false,
        ),
      )
      .toBe(true);
  });

  test('真实粘贴、滚动、查找替换后清理并编辑，焦点留在正文逐步撤销重做', async ({ context, page }) => {
    await openApp(page);

    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    const text = Array.from({ length: 80 }, (_, index) => `第 ${index + 1} 行 alpha beta(注)`).join('\n');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.evaluate(async (clipboardText) => navigator.clipboard.writeText(clipboardText), text);
    await textarea.click();
    await page.keyboard.press('ControlOrMeta+V');

    await expect(textarea).toHaveValue(text);
    const mirror = page.getByTestId('editor-mirror');
    await expect(mirror).toHaveText(text, { useInnerText: false });
    await page.mouse.wheel(0, 1200);
    await expect.poll(() => mirror.evaluate((node) => node.parentElement!.parentElement!.scrollTop)).toBeGreaterThan(0);
    expect(await textarea.evaluate((node) => node.scrollTop)).toBe(0);

    const selectedStart = text.indexOf('alpha');
    await textarea.evaluate((element, start) => {
      const textareaElement = element as HTMLTextAreaElement;
      textareaElement.focus();
      textareaElement.setSelectionRange(start, start + 5);
    }, selectedStart);

    await page.keyboard.press('ControlOrMeta+F');
    const findInput = page.getByRole('textbox', { name: '查找内容' });
    await expect(findInput).toBeFocused();
    await expect(findInput).toHaveValue('alpha');

    await page.keyboard.press('ControlOrMeta+H');
    const replaceInput = page.getByRole('textbox', { name: '替换内容' });
    await expect(replaceInput).toBeFocused();
    await expect(findInput).toHaveValue('alpha');
    await page.keyboard.press('Escape');
    await expect(textarea).toBeFocused();
    await expect(page.getByRole('list').getByRole('button', { name: /^粘贴/ })).toBeVisible();
    await page.getByRole('button', { name: '去除括号', exact: true }).click();
    const cleaned = text.replaceAll('(注)', '');
    await expect(textarea).toHaveValue(cleaned);
    await textarea.focus();
    await page.keyboard.press('Control+End');
    await page.keyboard.insertText('尾');
    const edited = cleaned + '尾';
    await expect(textarea).toHaveValue(edited);
    for (const [key, values] of [
      ['Control+z', [cleaned, text, '']],
      ['Control+y', [text, cleaned, edited]],
    ] as const) {
      for (const value of values) {
        await expect(textarea).toBeFocused();
        await page.keyboard.press(key);
        await expect(textarea).toHaveValue(value);
        await expect(textarea).toBeFocused();
      }
    }
    await page.getByRole('button', { name: '复制全文' }).click();
    await expect(page.getByRole('button', { name: '已复制' })).toBeVisible();
    // Windows 剪贴板将换行编码为 CRLF。
    expect((await page.evaluate(() => navigator.clipboard.readText())).replaceAll('\r\n', '\n')).toBe(edited);
    await expect(page.getByRole('button', { name: '复制全文' })).toBeVisible();
  });

  for (const name of ['设置', '历史']) {
    test(`${name}弹窗循环焦点并在关闭后归还焦点`, async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 768 });
      await openApp(page);
      await page.getByRole('textbox', { name: '文本输入区域' }).fill('正文');
      const trigger = page.getByRole('button', { name: `打开${name}` });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name });
      const first = dialog.getByRole('button', { name: '关闭' });
      const last =
        name === '设置'
          ? dialog.getByRole('switch', { name: '底部信息栏' })
          : dialog.getByRole('button', { name: '清空历史' });
      await expect(dialog).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(first).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(last).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(first).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  }

  test('长文本查找预览进入降级状态', async ({ page }) => {
    await openApp(page);

    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await setTextareaValue(textarea, LONG_TEXT + '(注)');
    await expect(page.getByTestId('editor-mirror')).toHaveText(LONG_TEXT + '(注)');
    expect(await page.evaluate(() => CSS.highlights.has('bracket'))).toBe(false);
    await expect
      .poll(async () => textarea.evaluate((element) => (element as HTMLTextAreaElement).value.length))
      .toBeGreaterThan(300000);

    await page.getByRole('button', { name: '查找替换' }).click();
    await page.getByRole('textbox', { name: '查找内容' }).fill('长');

    await expect(page.getByText('文本较大，预览已降级')).toBeVisible();
    await expect(page.getByRole('button', { name: '下一个命中' })).toBeDisabled();
    await expect(page.getByRole('button', { name: '上一个命中' })).toBeDisabled();

    await expect.poll(async () => page.evaluate(() => localStorage.getItem('savedTextStorageMode'))).toBe('indexeddb');
    await page.reload();
    await expect(page.getByRole('textbox', { name: '文本输入区域' })).toHaveValue(LONG_TEXT + '(注)');
  });

  test('生产 Worker 使用字面替换文本', async ({ page }) => {
    await openApp(page);

    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await setTextareaValue(textarea, 'a a');
    await page.getByRole('button', { name: '查找替换' }).click();
    await page.getByRole('textbox', { name: '查找内容' }).fill('a');
    await page.getByRole('textbox', { name: '替换内容' }).fill('$&');
    await expect(page.getByText('1 / 2')).toBeVisible();

    await page.getByRole('button', { name: '替换所有匹配项' }).click();
    await expect(textarea).toHaveValue('$& $&');

    await setTextareaValue(textarea, 'abc-123');
    await page.getByRole('textbox', { name: '查找内容' }).fill('[a-z]+');
    await page.getByRole('textbox', { name: '替换内容' }).fill('word');
    await page.getByRole('button', { name: '正则表达式' }).click();
    await expect(page.getByText('1 / 1')).toBeVisible();

    await page.getByRole('button', { name: '替换所有匹配项' }).click();
    await expect(textarea).toHaveValue('word-123');
  });

  test('关闭页面前保留最后一次输入', async ({ context }) => {
    let page = await context.newPage();
    await openApp(page);
    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await textarea.fill('稳定内容');
    await expect
      .poll(async () => page.evaluate(() => localStorage.getItem('savedTextStorageMode')))
      .toBe('local-cache');

    await textarea.fill('最后一秒内容');
    await page.close();

    page = await context.newPage();
    await openApp(page);
    await expect(page.getByRole('textbox', { name: '文本输入区域' })).toHaveValue('最后一秒内容');
  });

  test('站点存储被禁用时仍可启动', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'indexedDB', { value: undefined });
      Storage.prototype.getItem = function () {
        throw new DOMException('blocked', 'SecurityError');
      };
      Storage.prototype.setItem = function () {
        throw new DOMException('blocked', 'SecurityError');
      };
    });

    await openApp(page);
    await expect(page.getByRole('textbox', { name: '文本输入区域' })).toBeVisible();
  });

  test('移动端设置面板保持在视口内并可滚动', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openApp(page);
    await page.getByRole('button', { name: '打开设置' }).click();

    const dialog = page.getByRole('dialog', { name: '设置' });
    await expect(dialog).toBeInViewport({ ratio: 1 });
    const toggle = dialog.getByRole('switch', { name: '底部信息栏' });
    await toggle.scrollIntoViewIfNeeded();
    await expect(toggle).toBeInViewport({ ratio: 1 });
    await toggle.click();
    await expect(toggle).not.toBeChecked();
  });

  test('移动端三列操作直接可用，查找条按需开关', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openApp(page);
    const editor = page.getByRole('textbox', { name: '文本输入区域' });
    const find = page.getByRole('textbox', { name: '查找内容' });
    const rail = page.getByRole('complementary', { name: '文本操作' });
    await editor.fill('汉语测试文本');
    await expect(page.getByRole('tab')).toHaveCount(0);
    await expect(find).toBeHidden();
    const row = await Promise.all(
      ['转为繁体', '转为简体', '自动换行'].map((name) =>
        rail.getByRole('button', { name }).evaluate((node) => node.getBoundingClientRect().top),
      ),
    );
    expect(new Set(row).size).toBe(1);
    for (const name of ['转为全角', '转为半角', '去除空行', '去除数字前缀', '去除句末符号']) {
      await expect(rail.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
    }
    await expect(rail.getByRole('textbox', { name: '自定义句末符号' })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Control+f');
    await expect(find).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(find).toBeHidden();
    await expect(editor).toBeFocused();
    await rail.getByRole('button', { name: '转为繁体' }).click();
    await expect(editor).toHaveValue('漢語測試文本');
    await expect(page.getByRole('status')).toBeEmpty();
  });

  test('大文本清理和简繁转换使用生产 Worker', async ({ page }) => {
    await openApp(page);
    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    const textWithEmptyLines = `${'alpha\n\n'.repeat(20000)}末尾`;
    await setTextareaValue(textarea, textWithEmptyLines);
    await page.getByRole('button', { name: '去除空行' }).click();
    await expect(textarea).not.toHaveValue(textWithEmptyLines);
    await expect(textarea).toHaveValue(`${'alpha\n'.repeat(20000)}末尾`);

    await setTextareaValue(textarea, '1. Full 3D;\n'.repeat(12000));
    await page.getByRole('button', { name: '去除数字前缀' }).click();
    await expect.poll(async () => (await textarea.inputValue()) === 'Full 3D;\n'.repeat(12000)).toBe(true);

    await setTextareaValue(textarea, '“价格1,234.56？！。”下一句；'.repeat(8000));
    await page.getByRole('button', { name: '自动换行' }).click();
    const wrapped = Array(8000).fill('“价格1,234.56？！。”\n下一句；').join('\n');
    await expect.poll(async () => (await textarea.inputValue()) === wrapped).toBe(true);
    await page.getByRole('textbox', { name: '自定义句末符号' }).fill('、');
    await page.getByRole('button', { name: '添加句末符号', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('内容无变化');
    expect((await textarea.inputValue()) === wrapped).toBe(true);

    await setTextareaValue(textarea, '汉语');
    await page.getByRole('button', { name: '转为繁体' }).click();
    await expect(textarea).toHaveValue('漢語');

    await setTextareaValue(textarea, '为什么這麼做');
    await page.getByRole('button', { name: '转为简体' }).click();
    await expect(textarea).toHaveValue('为什么这么做');
  });
});
