
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App Component', () => {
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

  it('supports customizing highlighted bracket types in settings', () => {
    const { container } = render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '打开设置' }));
    fireEvent.click(screen.getByRole('button', { name: '切换半角方括号高亮' }));

    const textarea = screen.getByPlaceholderText('在此处输入文本...') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Alpha [beta] (gamma)' } });

    const highlightedTexts = Array.from(container.querySelectorAll('span.text-rose-500')).map(node => node.textContent);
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
});
