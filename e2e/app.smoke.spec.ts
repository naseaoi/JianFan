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

async function getEditorPreviewText(textarea: Locator) {
  return textarea.evaluate((element) => element.previousElementSibling?.textContent ?? '');
}

test.describe('应用冒烟', () => {
  test('输入层与高亮层在滚动条出现和窗口缩放后保持对齐', async ({ page }) => {
    await openApp(page);
    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    for (const width of [1920, 1280, 760]) {
      await page.setViewportSize({ width, height: 919 });
      for (const text of ['简：短文本', `${'简：中文 English 한국어 【高亮内容】 '.repeat(180)}\n`]) {
        await textarea.fill(text);
        await expect
          .poll(() =>
            textarea.evaluate((element) => {
              const preview = element.previousElementSibling as HTMLElement;
              return {
                widthDifference: element.clientWidth - preview.clientWidth,
                heightDifference: element.scrollHeight - preview.scrollHeight,
              };
            }),
          )
          .toEqual({ widthDifference: 0, heightDifference: 0 });
        await textarea.evaluate((element) => {
          element.scrollTop = element.scrollHeight;
        });
        await expect
          .poll(() =>
            textarea.evaluate(
              (element) => element.scrollTop - (element.previousElementSibling as HTMLElement).scrollTop,
            ),
          )
          .toBe(0);
      }
    }
  });

  test('首次选中简：按 Ctrl+H 时允许查找和替换 Worker 冷启动', async ({ page }) => {
    await page.route('**/workers/textSearchWorker.ts*', async (route) => {
      const response = await route.fetch();
      await new Promise((resolve) => setTimeout(resolve, 2800));
      await route.fulfill({ response });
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
    await expect(page.getByText('第 1 / 2 处', { exact: true })).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: '替换所有匹配项' }).click();
    await expect(textarea).toHaveValue('第一段\n第二段', { timeout: 10000 });
  });

  test('桌面操作区完整展示且句末符号操作同行', async ({ page }) => {
    await openApp(page);
    for (const [width, height] of [
      [1920, 919],
      [1366, 768],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width, height });
      await expect
        .poll(async () =>
          page.locator('#action-panel-convert').evaluate((element) => {
            const panel = element.parentElement!.parentElement!.parentElement!;
            const bounds = panel.getBoundingClientRect();
            const controls = Array.from(panel.querySelectorAll('button, input')).filter(
              (control) => control.getClientRects().length,
            );
            return (
              panel.scrollHeight <= panel.clientHeight + 1 &&
              panel.scrollWidth <= panel.clientWidth + 1 &&
              controls.every((control) => {
                const rect = control.getBoundingClientRect();
                return (
                  rect.top >= bounds.top &&
                  rect.bottom <= bounds.bottom &&
                  rect.left >= bounds.left &&
                  rect.right <= bounds.right
                );
              })
            );
          }),
        )
        .toBe(true);
    }
    const add = await page.getByRole('button', { name: '为每行末尾添加指定标点 (若无)' }).boundingBox();
    const remove = await page.getByRole('button', { name: '去除句末符号' }).boundingBox();
    expect(add?.y).toBe(remove?.y);
  });

  test('提取英文后批量清理编号并正确处理分号和顿号', async ({ page }) => {
    await openApp(page);
    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await textarea.fill(
      '【1】\n简体：1. 数码世界\n繁體：1. 數碼世界\nEnglish: 1. Keep the Digital World alive.\n\n【2】\n简体：2. 完整建模\nEnglish: 2. Every detail; full 3D!',
    );
    await page.getByRole('button', { name: '去除括号' }).click();
    await page.getByRole('button', { name: '去除中文行' }).click();
    await page.getByRole('textbox', { name: '查找内容' }).fill('English:');
    await page.getByRole('button', { name: '替换所有匹配项' }).click();
    await expect(textarea).toHaveValue('\n 1. Keep the Digital World alive.\n\n\n 2. Every detail; full 3D!');
    await page.getByRole('button', { name: '去除数字前缀' }).click();
    await page.getByRole('button', { name: '去除空行' }).click();
    await expect(textarea).toHaveValue('Keep the Digital World alive.\nEvery detail; full 3D!');
    await page.getByRole('button', { name: '自动换行' }).click();
    await expect(textarea).toHaveValue('Keep the Digital World alive.\nEvery detail;\nfull 3D!');

    await textarea.fill('First、\nSecond');
    await page.getByRole('textbox', { name: /自定义句末符号输入框/ }).fill('、');
    await page.getByRole('button', { name: '为每行末尾添加指定标点 (若无)' }).click();
    await page.getByRole('button', { name: '为每行末尾添加指定标点 (若无)' }).click();
    await expect(textarea).toHaveValue('First、\nSecond、');
  });

  test('深色主题在首帧前恢复', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('theme', 'dark');
      window.requestAnimationFrame(() => {
        (window as Window & { themeWasDarkAtFirstFrame?: boolean }).themeWasDarkAtFirstFrame =
          document.documentElement.classList.contains('dark');
      });
    });

    await openApp(page);

    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark'))).toBe(true);
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as Window & { themeWasDarkAtFirstFrame?: boolean }).themeWasDarkAtFirstFrame ?? false,
        ),
      )
      .toBe(true);
  });

  test('支持真实粘贴、滚动和快捷键查找替换', async ({ context, page }) => {
    await openApp(page);

    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    const text = Array.from({ length: 80 }, (_, index) => `第 ${index + 1} 行 alpha beta`).join('\n');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.evaluate(async (clipboardText) => navigator.clipboard.writeText(clipboardText), text);
    await textarea.click();
    await page.keyboard.press('ControlOrMeta+V');

    await expect(textarea).toHaveValue(text);
    await expect.poll(async () => getEditorPreviewText(textarea)).toContain('第 1 行 alpha beta');

    const isScrollable = await textarea.evaluate((element) => element.scrollHeight > element.clientHeight);
    expect(isScrollable).toBe(true);

    const scrollOwnerState = await textarea.evaluate((element) => {
      const highlightLayer = element.previousElementSibling as HTMLElement | null;
      const editorFrame = element.parentElement;
      return {
        textareaOverflowY: getComputedStyle(element).overflowY,
        highlightOverflowY: highlightLayer ? getComputedStyle(highlightLayer).overflowY : '',
        editorFrameOverflow: editorFrame ? getComputedStyle(editorFrame).overflow : '',
      };
    });
    expect(scrollOwnerState.textareaOverflowY).toBe('auto');
    expect(scrollOwnerState.highlightOverflowY).toBe('hidden');
    expect(scrollOwnerState.editorFrameOverflow).toBe('hidden');

    const box = await textarea.boundingBox();
    expect(box).not.toBeNull();
    if (!box) {
      throw new Error('文本输入区域未渲染');
    }

    await textarea.click();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 1200);

    await expect.poll(async () => textarea.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

    const scrollState = await textarea.evaluate((element) => {
      const highlightLayer = element.previousElementSibling as HTMLElement | null;
      return {
        textareaScrollTop: element.scrollTop,
        highlightScrollTop: highlightLayer?.scrollTop ?? -1,
      };
    });
    expect(scrollState.highlightScrollTop).toBe(scrollState.textareaScrollTop);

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
  });

  test('保持弹窗焦点和焦点循环', async ({ page }) => {
    await openApp(page);

    const settingsButton = page.getByRole('button', { name: '打开设置' });
    await settingsButton.click();
    const settingsDialog = page.getByRole('dialog', { name: '设置' });
    await expect(settingsDialog).toBeVisible();
    await expect(settingsDialog).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '关闭设置' })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: '增加字符预算' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(settingsDialog).toBeHidden();
    await expect(settingsButton).toBeFocused();

    const historyButton = page.getByRole('button', { name: '打开历史记录' });
    await historyButton.click();
    const historyDialog = page.getByRole('dialog', { name: '历史记录' });
    await expect(historyDialog).toBeVisible();

    const closeHistoryButton = page.getByRole('button', { name: '关闭历史记录' });
    await expect(closeHistoryButton).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '清空历史记录' })).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    await expect(closeHistoryButton).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(historyDialog).toBeHidden();
    await expect(historyButton).toBeFocused();
  });

  test('长文本查找预览进入降级状态', async ({ page }) => {
    await openApp(page);

    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await setTextareaValue(textarea, LONG_TEXT);
    await expect
      .poll(async () => textarea.evaluate((element) => (element as HTMLTextAreaElement).value.length))
      .toBeGreaterThan(300000);

    await page.getByRole('textbox', { name: '查找内容' }).fill('长');

    await expect(page.getByText('文本较大，预览已降级')).toBeVisible();
    await expect(page.getByRole('button', { name: '下一个命中' })).toBeDisabled();
    await expect(page.getByRole('button', { name: '上一个命中' })).toBeDisabled();

    await expect.poll(async () => page.evaluate(() => localStorage.getItem('savedTextStorageMode'))).toBe('indexeddb');
    await page.reload();
    await expect(page.getByRole('textbox', { name: '文本输入区域' })).toHaveValue(LONG_TEXT);
  });

  test('生产 Worker 使用字面替换文本', async ({ page }) => {
    await openApp(page);

    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await setTextareaValue(textarea, 'a a');
    await page.getByRole('textbox', { name: '查找内容' }).fill('a');
    await page.getByRole('textbox', { name: '替换内容' }).fill('$&');
    await expect(page.getByText('第 1 / 2 处')).toBeVisible();

    await page.getByRole('button', { name: '替换所有匹配项' }).click();
    await expect(textarea).toHaveValue('$& $&');

    await setTextareaValue(textarea, 'abc-123');
    await page.getByRole('textbox', { name: '查找内容' }).fill('[a-z]+');
    await page.getByRole('textbox', { name: '替换内容' }).fill('word');
    await page.getByRole('button', { name: '正则表达式' }).click();
    await expect(page.getByText('第 1 / 1 处')).toBeVisible();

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
    const bounds = await dialog.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds?.y ?? -1).toBeGreaterThanOrEqual(0);
    expect((bounds?.y ?? 0) + (bounds?.height ?? 0)).toBeLessThanOrEqual(667);
    await page.getByRole('button', { name: '增加字符预算' }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('button', { name: '增加字符预算' })).toBeVisible();
  });

  test('移动端操作标签可直接切换且底部浮层不遮挡', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openApp(page);

    const textarea = page.getByRole('textbox', { name: '文本输入区域' });
    await textarea.fill('汉语测试文本');

    await expect(page.getByRole('heading', { name: '简繁' })).toBeVisible();
    await expect(page.getByRole('tab', { name: '转换' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: '清理' }).click();
    await expect(page.getByRole('button', { name: '去除空行' })).toBeVisible();
    await expect(page.getByRole('button', { name: '去除数字前缀' })).toBeVisible();
    await expect(page.getByRole('button', { name: '去除句末符号' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: /自定义句末符号输入框/ })).toBeVisible();

    await textarea.focus();
    await page.keyboard.press('ControlOrMeta+F');
    await expect(page.getByRole('tab', { name: '查找' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('textbox', { name: '查找内容' })).toBeFocused();

    await page.getByRole('tab', { name: '转换' }).click();
    await page.getByRole('button', { name: '转为繁体' }).click();
    await expect(textarea).toHaveValue('漢語測試文本');
    await expect(page.locator('#juan-message')).toHaveCSS('pointer-events', 'none');

    const toast = page.locator('[aria-live="off"]').getByText('已转为繁体');
    await expect(toast).toBeVisible();
    await expect
      .poll(async () => {
        const toastBounds = await toast.boundingBox();
        if (!toastBounds) {
          return false;
        }
        return toastBounds.x >= 0 && toastBounds.x + toastBounds.width <= 375;
      })
      .toBe(true);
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
    await page.getByRole('textbox', { name: /自定义句末符号输入框/ }).fill('、');
    await page.getByRole('button', { name: '为每行末尾添加指定标点 (若无)' }).click();
    await expect(page.getByRole('status')).toHaveText('内容无变化');
    expect((await textarea.inputValue()) === wrapped).toBe(true);

    await setTextareaValue(textarea, '汉语');
    await page.getByRole('button', { name: '转为繁体' }).click();
    await expect(textarea).toHaveValue('漢語');
  });
});
