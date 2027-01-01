import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const button = (name: string) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByRole('textbox', { name });
const change = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });

async function openEditor(text = '') {
  await act(async () => {
    render(<App />);
  });
  const editor = field('文本输入区域') as HTMLTextAreaElement;
  if (text) change(editor, text);
  return editor;
}

describe('文本编辑工具', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('空文本禁用操作，添加句末符号还需填写符号', async () => {
    const editor = await openEditor();
    for (const name of ['转为繁体', '去除空行', '去除数字前缀', '添加句末符号', '复制全文', '清空文本']) {
      expect(button(name)).toBeDisabled();
    }
    change(editor, '正文');
    expect(button('转为繁体')).toBeEnabled();
    expect(button('添加句末符号')).toBeDisabled();
    change(field('自定义句末符号'), '。');
    expect(button('添加句末符号')).toBeEnabled();
  });

  it.each([
    ['去除括号', '甲(注)【乙】', '甲'],
    ['去除中文行', '中文\nEnglish', 'English'],
    ['去除空行', '甲\n\n乙', '甲\n乙'],
    ['去除数字前缀', ' 1. Full 3D!', 'Full 3D!'],
    ['去除句末符号', '甲。\n乙！', '甲\n乙'],
  ])('%s 后可撤销和重做，成功时静默', async (name, input, output) => {
    const editor = await openEditor(input);
    fireEvent.click(button(name));
    await waitFor(() => expect(editor).toHaveValue(output));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    fireEvent.click(button('撤销'));
    expect(editor).toHaveValue(input);
    fireEvent.click(button('重做'));
    expect(editor).toHaveValue(output);
  });

  it('命中数随正文变化，零命中时禁用', async () => {
    const editor = await openEditor('甲(乙)【丙】');
    const remove = button('去除括号');
    expect(within(remove).getByText('2')).toBeVisible();
    change(editor, '甲(乙)');
    expect(within(remove).getByText('1')).toBeVisible();
    change(editor, '甲');
    expect(remove).toBeDisabled();
    expect(remove).toHaveTextContent(/^去除括号$/);
  });

  it('停用全角方括号后保留对应内容', async () => {
    const editor = await openEditor('甲(注)【乙】');
    fireEvent.click(button('打开设置'));
    fireEvent.click(button('全角方括号'));
    fireEvent.click(button('关闭'));
    fireEvent.click(button('去除括号'));
    await waitFor(() => expect(editor).toHaveValue('甲【乙】'));
  });

  it.each([
    ['f', '查找内容'],
    ['h', '替换内容'],
  ])('Ctrl+%s 带入选区并聚焦%s', async (key, target) => {
    const editor = await openEditor('alpha beta gamma');
    editor.focus();
    editor.setSelectionRange(6, 10);
    fireEvent.keyDown(editor, { key, ctrlKey: true });
    expect(field('查找内容')).toHaveValue('beta');
    await waitFor(() => expect(field(target)).toHaveFocus());
    fireEvent.keyDown(field(target), { key: 'Escape' });
    expect(screen.queryByRole('textbox', { name: '查找内容' })).not.toBeInTheDocument();
    expect(editor).toHaveFocus();
  });

  it('从操作栏打开查找条并替换引号', async () => {
    const editor = await openEditor('before "quoted" after');
    fireEvent.click(button('查找替换'));
    change(field('查找内容'), '"');
    change(field('替换内容'), 'x');
    await screen.findByText('1 / 2');
    fireEvent.click(button('替换所有匹配项'));
    await waitFor(() => expect(editor).toHaveValue('before xquotedx after'));
  });

  it('正文键入后 Ctrl+Z 撤回', async () => {
    const editor = await openEditor();
    editor.focus();
    change(editor, '正文');
    fireEvent.keyDown(editor, { key: 'z', ctrlKey: true });
    expect(editor).toHaveValue('');
  });

  it('宽屏页边点选历史步骤可前后跳转', async () => {
    const matchMedia = window.matchMedia;
    vi.stubGlobal('matchMedia', (query: string) => ({
      ...matchMedia(query),
      matches: query === '(min-width: 1180px)',
    }));
    const editor = await openEditor('甲(注)');
    fireEvent.click(button('去除括号'));
    await waitFor(() => expect(editor).toHaveValue('甲'));
    const history = within(screen.getByRole('complementary', { name: '文本状态与历史' }));
    fireEvent.click(history.getByRole('button', { name: /^编辑/ }));
    expect(editor).toHaveValue('甲(注)');
    fireEvent.click(history.getByRole('button', { name: /^去除括号/ }));
    expect(editor).toHaveValue('甲');
  });

  it('窄屏清空历史需确认，取消保留步骤，确认保留正文', async () => {
    const editor = await openEditor('正文');
    fireEvent.click(button('打开历史'));
    const history = within(screen.getByRole('dialog', { name: '历史' }));
    const clear = history.getByRole('button', { name: '清空历史' });
    const confirm = () => within(screen.getByRole('dialog', { name: '清空历史' }));
    fireEvent.click(clear);
    fireEvent.click(confirm().getByRole('button', { name: '取消' }));
    expect(history.getAllByRole('listitem')).toHaveLength(2);
    fireEvent.click(clear);
    fireEvent.click(confirm().getByRole('button', { name: '清空' }));
    expect(history.getAllByRole('listitem')).toHaveLength(1);
    expect(clear).toBeDisabled();
    expect(editor).toHaveValue('正文');
    expect(button('撤销')).toBeDisabled();
    expect(button('重做')).toBeDisabled();
  });
});
