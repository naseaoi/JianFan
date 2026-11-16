import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { HIGHLIGHT_DEGRADE_TEXT_LENGTH } from './hooks/useHighlightPreview';

function getEditorPreview(textarea: HTMLTextAreaElement): HTMLDivElement {
  const preview = textarea.previousElementSibling;
  if (!(preview instanceof HTMLDivElement)) {
    throw new Error('未找到编辑器预览层');
  }
  return preview;
}

describe('App Component', () => {
  it('disables text actions until usable input is available', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: '转为繁体' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '去除空行' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '去除数字前缀' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '为每行末尾添加指定标点 (若无)' })).toBeDisabled();

    const textarea = screen.getByPlaceholderText('在此处输入文本...');
    fireEvent.change(textarea, { target: { value: '可处理文本' } });

    expect(screen.getByRole('button', { name: '转为繁体' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '去除空行' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '去除数字前缀' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '为每行末尾添加指定标点 (若无)' })).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/自定义句末符号输入框/), { target: { value: '。' } });
    expect(screen.getByRole('button', { name: '为每行末尾添加指定标点 (若无)' })).toBeEnabled();
  });

  it('renders title and accepts text input', () => {
    render(<App />);
    expect(screen.getByText('文本编辑工具')).toBeInTheDocument();

    const textarea = screen.getByPlaceholderText('在此处输入文本...') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Hello World' } });
    expect(textarea.value).toBe('Hello World');
  });

  it('removes parentheses by action button', () => {
    render(<App />);
    const textarea = screen.getByPlaceholderText('在此处输入文本...') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Text (with parentheses) and [brackets]' } });

    fireEvent.click(screen.getByRole('button', { name: '去除括号' }));

    expect(textarea.value).toBe('Text  and ');
  });

  it('cleans numbered English lines and supports undo and redo', () => {
    render(<App />);
    const textarea = screen.getByPlaceholderText('在此处输入文本...') as HTMLTextAreaElement;
    const input = ' 1. Keep the Digital World alive.\n 2. Every battle detail; full 3D!';
    const expected = 'Keep the Digital World alive.\nEvery battle detail; full 3D!';
    fireEvent.change(textarea, { target: { value: input } });

    fireEvent.click(screen.getByRole('button', { name: '去除数字前缀' }));
    expect(textarea.value).toBe(expected);
    expect(screen.getByRole('status')).toHaveTextContent('数字前缀已去除');

    fireEvent.click(screen.getByRole('button', { name: '撤销编辑' }));
    expect(textarea.value).toBe(input);
    fireEvent.click(screen.getByRole('button', { name: '重做编辑' }));
    expect(textarea.value).toBe(expected);
  });

  it('supports customizing highlighted bracket types in settings', () => {
    const { container } = render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '打开设置' }));
    fireEvent.click(screen.getByRole('button', { name: '切换半角方括号高亮' }));

    const textarea = screen.getByPlaceholderText('在此处输入文本...') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Alpha [beta] (gamma)' } });

    const highlightedTexts = Array.from(container.querySelectorAll('span.text-rose-500')).map(
      (node) => node.textContent,
    );
    expect(highlightedTexts).toEqual(['(gamma)']);
  });

  it('keeps disabled bracket types when removing parentheses', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '打开设置' }));
    fireEvent.click(screen.getByRole('button', { name: '切换全角方括号高亮' }));

    const textarea = screen.getByPlaceholderText('在此处输入文本...') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Text (with parentheses) and 【brackets】' } });

    fireEvent.click(screen.getByRole('button', { name: '去除括号' }));

    expect(textarea.value).toBe('Text  and 【brackets】');
  });

  it('copies selected editor text into the find input on Ctrl+F', () => {
    const { container } = render(<App />);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;

    fireEvent.change(textarea, { target: { value: 'alpha beta gamma' } });
    fireEvent.focus(textarea);
    textarea.setSelectionRange(6, 10);
    fireEvent.keyDown(window, { key: 'f', ctrlKey: true });

    const inputs = container.querySelectorAll('input[type="text"]');
    expect(inputs[1]).toHaveValue('beta');
    expect(inputs[1]).toHaveFocus();
  });

  it('copies selected editor text into the find input on Ctrl+H', () => {
    const { container } = render(<App />);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;

    fireEvent.change(textarea, { target: { value: 'alpha beta gamma' } });
    fireEvent.focus(textarea);
    textarea.setSelectionRange(6, 10);
    fireEvent.keyDown(window, { key: 'h', ctrlKey: true });

    const inputs = container.querySelectorAll('input[type="text"]');
    expect(inputs[1]).toHaveValue('beta');
    expect(inputs[2]).toHaveFocus();
  });

  it('replaces a selected quotation mark without crashing', async () => {
    vi.useFakeTimers();

    try {
      const { container } = render(<App />);
      const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
      fireEvent.change(textarea, { target: { value: 'before "quoted" after' } });
      fireEvent.focus(textarea);
      textarea.setSelectionRange(7, 8);
      fireEvent.keyDown(window, { key: 'h', ctrlKey: true });

      const inputs = container.querySelectorAll('input[type="text"]');
      fireEvent.change(inputs[2], { target: { value: 'x' } });
      act(() => {
        vi.advanceTimersByTime(150);
      });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: '替换所有匹配项' }));
        await Promise.resolve();
      });

      expect(textarea.value).toBe('before xquotedx after');
    } finally {
      vi.useRealTimers();
    }
  });

  it('navigates find matches and highlights the current match', () => {
    vi.useFakeTimers();

    try {
      const { container } = render(<App />);
      const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
      const findInput = screen.getByLabelText('查找内容') as HTMLInputElement;

      fireEvent.change(textarea, { target: { value: 'alpha beta alpha' } });
      fireEvent.change(findInput, { target: { value: 'alpha' } });

      act(() => {
        vi.advanceTimersByTime(150);
      });

      expect(screen.getByText('第 1 / 2 处')).toBeInTheDocument();

      const activeHighlights = Array.from(container.querySelectorAll('span')).filter(
        (node) => node instanceof HTMLElement && node.className.includes('bg-amber-300'),
      );
      expect(activeHighlights.map((node) => node.textContent)).toEqual(['alpha']);

      fireEvent.click(screen.getByRole('button', { name: '下一个命中' }));

      expect(screen.getByText('第 2 / 2 处')).toBeInTheDocument();
      expect(textarea.selectionStart).toBe(11);
      expect(textarea.selectionEnd).toBe(16);
    } finally {
      vi.useRealTimers();
    }
  });

  it('syncs preview scroll after text changes without a scroll event', () => {
    const originalRequestAnimationFrame = window.requestAnimationFrame;
    const frameCallbacks: Array<(time: number) => void> = [];
    window.requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
      frameCallbacks.push(callback);
      return frameCallbacks.length;
    });

    try {
      const { container } = render(<App />);
      const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
      const preview = getEditorPreview(textarea);
      const longText = Array.from({ length: 120 }, (_, index) => `line ${index + 1}`).join('\n');

      textarea.scrollTop = 240;
      textarea.scrollLeft = 18;
      fireEvent.change(textarea, { target: { value: longText } });
      frameCallbacks.forEach((callback) => callback(0));

      expect(preview.scrollTop).toBe(240);
      expect(preview.scrollLeft).toBe(18);
      expect(preview.className).toContain('overflow-hidden');
      expect(textarea.className).toContain('overflow-y-auto');
    } finally {
      window.requestAnimationFrame = originalRequestAnimationFrame;
    }
  });

  it('degrades bracket highlighting for long text preview', () => {
    const { container } = render(<App />);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    const preview = getEditorPreview(textarea);
    const longText = `${'a'.repeat(HIGHLIGHT_DEGRADE_TEXT_LENGTH + 1)} (plain)`;

    fireEvent.change(textarea, { target: { value: longText } });

    expect(preview.textContent).toBe(longText);
    expect(preview.querySelectorAll('span.text-rose-500')).toHaveLength(0);
  });

  it('keeps native undo available inside editable fields', () => {
    const { container } = render(<App />);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;

    fireEvent.focus(textarea);
    const event = new KeyboardEvent('keydown', {
      key: 'z',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });

    const defaultAllowed = textarea.dispatchEvent(event);

    expect(defaultAllowed).toBe(true);
  });

  it('uses app undo shortcut outside editable fields when history exists', () => {
    const { container } = render(<App />);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;

    fireEvent.change(textarea, { target: { value: 'Text (with parentheses)' } });
    fireEvent.click(screen.getByRole('button', { name: '去除括号' }));
    expect(textarea.value).toBe('Text ');

    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });

    expect(textarea.value).toBe('Text (with parentheses)');
  });

  it('announces notifications through a single status region', () => {
    const { container } = render(<App />);
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;

    fireEvent.change(textarea, { target: { value: 'Text (with parentheses)' } });
    fireEvent.click(screen.getByRole('button', { name: '去除括号' }));

    expect(screen.getByRole('status')).toHaveTextContent('括号及其内容已去除');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '关闭通知' })).toHaveAttribute('title', '关闭通知');
    expect(screen.getByRole('button', { name: '打开设置' })).toHaveAttribute('title', '打开设置');
  });

  it('clears history through the in-app confirmation dialog', () => {
    const originalConfirm = window.confirm;
    window.confirm = vi.fn();

    try {
      const { container } = render(<App />);
      const textarea = container.querySelector('textarea') as HTMLTextAreaElement;

      fireEvent.change(textarea, { target: { value: 'Text (with parentheses)' } });
      fireEvent.click(screen.getByRole('button', { name: '去除括号' }));
      fireEvent.click(screen.getByRole('button', { name: '打开历史记录' }));

      expect(screen.getByText('#1')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '清空历史记录' }));

      const confirmDialog = screen.getByRole('dialog', { name: '清空历史记录' });
      expect(within(confirmDialog).getByText('将清空所有历史记录，此操作不可撤销。')).toBeInTheDocument();
      expect(window.confirm).not.toHaveBeenCalled();

      fireEvent.click(within(confirmDialog).getByRole('button', { name: '取消' }));

      expect(screen.queryByRole('dialog', { name: '清空历史记录' })).not.toBeInTheDocument();
      expect(screen.getByText('#1')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '清空历史记录' }));
      fireEvent.click(
        within(screen.getByRole('dialog', { name: '清空历史记录' })).getByRole('button', { name: '清空' }),
      );

      expect(screen.getByText('暂无历史记录')).toBeInTheDocument();
    } finally {
      window.confirm = originalConfirm;
    }
  });

  it('clears preview immediately and ignores stale worker highlight output', () => {
    vi.useFakeTimers();

    const originalWorker = window.Worker;
    const workerMessages: Array<{ requestId: number; text: string }> = [];
    const workers: Array<{
      onmessage: ((event: MessageEvent<{ requestId: number; lines: unknown }>) => void) | null;
      postMessage: (message: { requestId: number; text: string }) => void;
      terminate: () => void;
    }> = [];

    class FakeWorker {
      onmessage: ((event: MessageEvent<{ requestId: number; lines: unknown }>) => void) | null = null;
      postMessage = vi.fn((message: { requestId: number; text: string }) => {
        workerMessages.push(message);
      });
      terminate = vi.fn();

      constructor() {
        workers.push(this);
      }
    }

    Object.defineProperty(window, 'Worker', {
      configurable: true,
      writable: true,
      value: FakeWorker,
    });

    try {
      const { container } = render(<App />);
      const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
      const preview = getEditorPreview(textarea);

      fireEvent.change(textarea, { target: { value: 'old (content)' } });
      expect(preview.textContent).toContain('old');

      act(() => {
        vi.advanceTimersByTime(90);
      });

      act(() => {
        workers[0].onmessage?.({
          data: {
            requestId: workerMessages[0].requestId,
            lines: [[{ text: 'old (content)', highlighted: false }]],
          },
        } as MessageEvent<{ requestId: number; lines: unknown }>);
      });
      expect(preview.textContent).toContain('old');

      expect(screen.getByRole('button', { name: '复制文本' })).toBeEnabled();
      expect(document.getElementById('text-stats')).toHaveTextContent('字数 13 · 行数 1');
      fireEvent.click(screen.getByRole('button', { name: '清空文本' }));

      expect(textarea.value).toBe('');
      expect(preview.textContent).toBe('');
      expect(screen.getByRole('button', { name: '复制文本' })).toBeDisabled();
      expect(screen.getByRole('button', { name: '清空文本' })).toBeDisabled();
      expect(document.getElementById('text-stats')).toHaveTextContent('字数 0 · 行数 1');

      act(() => {
        workers[0].onmessage?.({
          data: {
            requestId: workerMessages[0].requestId,
            lines: [[{ text: 'stale text', highlighted: false }]],
          },
        } as MessageEvent<{ requestId: number; lines: unknown }>);
      });
      expect(preview.textContent).toBe('');
    } finally {
      vi.useRealTimers();
      if (originalWorker === undefined) {
        Reflect.deleteProperty(window, 'Worker');
      } else {
        Object.defineProperty(window, 'Worker', {
          configurable: true,
          writable: true,
          value: originalWorker,
        });
      }
    }
  });
});
