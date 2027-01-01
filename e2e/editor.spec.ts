import { expect, test, type Page } from '@playwright/test';

const editor = (page: Page) => page.getByRole('textbox', { name: '文本输入区域' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

for (const [width, height] of [
  [1920, 919],
  [1366, 768],
  [1280, 720],
  [1024, 768],
  [390, 844],
  [375, 667],
]) {
  test(`${width}×${height} 无横向溢出且复制全文完整可见`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(button(page, '复制全文')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const rail = page.getByRole('complementary', { name: '文本操作' });
    expect(await rail.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
    if (width >= 1180) {
      await expect(page.getByRole('complementary', { name: '文本状态与历史' })).toBeVisible();
      expect(await rail.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
    } else {
      await expect(button(page, '打开历史')).toBeInViewport({ ratio: 1 });
    }
  });
}

test('缩放后短文、长文和末尾换行的两层尺寸一致，输入层不滚动', async ({ page }) => {
  await page.goto('/');
  const input = editor(page);
  const long = '简：中文 English 한국어 【高亮内容】 '.repeat(180);
  const multiBlock = `${long}\n\n\t缩进一行\n`.repeat(5);
  for (const width of [1920, 1280, 760, 390]) {
    await page.setViewportSize({ width, height: 919 });
    for (const text of ['简：短文本', long, `${long}\n`, multiBlock, `${multiBlock}\n`]) {
      await input.fill(text);
      await expect.poll(() => page.getByTestId('editor-mirror').textContent()).toBe(text);
      const dimensions = await input.evaluate((node) => {
        const mirror = document.querySelector('[data-testid="editor-mirror"]')!;
        return {
          isSplit: mirror.children.length > 1,
          width: node.clientWidth - mirror.clientWidth,
          height: node.scrollHeight - mirror.scrollHeight,
          overflow: node.scrollHeight - node.clientHeight,
          scrollTop: node.scrollTop,
        };
      });
      expect
        .soft(dimensions, `宽度 ${width}，文本长度 ${text.length}`)
        .toEqual({ isSplit: text.startsWith(multiBlock), width: 0, height: 0, overflow: 0, scrollTop: 0 });
    }
  }
});

function highlights(page: Page, name: string) {
  return page.getByTestId('editor-mirror').evaluate(
    (mirror, name) =>
      Array.from(CSS.highlights.get(name) ?? [], (range) => {
        if (!mirror.contains(range.startContainer) || !mirror.contains(range.endContainer))
          throw new Error('高亮范围未绑定正文');
        const before = document.createRange();
        before.selectNodeContents(mirror);
        before.setEnd(range.startContainer, range.startOffset);
        const start = before.toString().length;
        const text = range.toString();
        return { start, end: start + text.length, text };
      }),
    name,
  );
}

for (const [name, text, removed] of [
  ['去除括号', '甲(注)乙【尾】', ['(注)', '【尾】']],
  ['去除中文行', 'first\n第二行\nlast', ['第二行\n']],
  ['去除空行', '甲\n\n乙', ['\n']],
  ['去除数字前缀', '1. abc\n2. def', ['1. ', '2. ']],
  ['去除句末符号', '甲。\n乙！', ['。', '！']],
] as const) {
  test(`${name}悬停预览与实际删除范围一致`, async ({ page }) => {
    await page.goto('/');
    await editor(page).fill(text);
    const action = button(page, name);
    const mark = page.getByTestId('blank-line-mark');
    await action.hover();
    await expect.poll(async () => (await highlights(page, 'removal')).map((range) => range.text)).toEqual(removed);
    if (name === '去除空行') await expect(mark).toBeInViewport();
    const ranges = await highlights(page, 'removal');
    const output = ranges
      .reverse()
      .reduce<string>((value, { start, end }) => value.slice(0, start) + value.slice(end), text);
    await editor(page).hover();
    await expect.poll(() => highlights(page, 'removal')).toEqual([]);
    await expect(mark).toHaveCount(0);
    await action.hover();
    await action.click();
    await expect(editor(page)).toHaveValue(output);
    await expect.poll(() => highlights(page, 'removal')).toEqual([]);
    await expect(mark).toHaveCount(0);
  });
}

test('停用方括号后高亮只覆盖圆括号', async ({ page }) => {
  await page.goto('/');
  await editor(page).fill('甲[乙](丙)');
  await expect.poll(() => highlights(page, 'bracket')).toHaveLength(2);
  await button(page, '打开设置').click();
  await button(page, '半角方括号').click();
  await expect.poll(() => highlights(page, 'bracket')).toEqual([{ start: 4, end: 7, text: '(丙)' }]);
});

test('括号过多时不常驻标红，命中数仍可用', async ({ page }) => {
  await page.goto('/');
  await editor(page).fill('(注)');
  await expect.poll(() => highlights(page, 'bracket')).toHaveLength(1);
  await editor(page).fill('(注)'.repeat(20_001));
  await expect(button(page, '去除括号')).toContainText('20,001');
  expect(await page.evaluate(() => CSS.highlights.has('bracket'))).toBe(false);
});

test('查找导航到屏幕外的命中时将活动范围滚入编辑器', async ({ page }) => {
  await page.goto('/');
  const text = `目标\n${'正文\n'.repeat(120)}目标`;
  await editor(page).fill(text);
  await button(page, '查找替换').click();
  await page.getByRole('textbox', { name: '查找内容' }).fill('目标');
  const last = { start: text.length - 2, end: text.length, text: '目标' };
  await expect.poll(() => highlights(page, 'find')).toEqual([{ start: 0, end: 2, text: '目标' }, last]);
  const lastVisible = () =>
    page.getByTestId('editor-mirror').evaluate((mirror) => {
      const bounds = mirror.parentElement!.parentElement!.getBoundingClientRect();
      const rect = (Array.from(CSS.highlights.get('find')!)[1] as Range).getBoundingClientRect();
      return rect.top >= bounds.top && rect.bottom <= bounds.bottom;
    });
  await expect.poll(lastVisible).toBe(false);
  await button(page, '下一个命中').click();
  await expect.poll(() => highlights(page, 'find-active')).toEqual([last]);
  await expect.poll(lastVisible).toBe(true);
  expect(await editor(page).evaluate((node: HTMLTextAreaElement) => [node.selectionStart, node.selectionEnd])).toEqual([
    last.start,
    last.end,
  ]);
});
