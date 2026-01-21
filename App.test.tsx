
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';
import { describe, it, expect, vi } from 'vitest';

describe('App Component', () => {
  it('renders the title', () => {
    render(<App />);
    expect(screen.getByText('文本编辑工具')).toBeInTheDocument();
  });

  it('updates text in textarea', () => {
    render(<App />);
    const textarea = screen.getByPlaceholderText('输入文本...') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Hello World' } });
    expect(textarea.value).toBe('Hello World');
  });

  it('clears text when clear button is clicked', () => {
    render(<App />);
    const textarea = screen.getByPlaceholderText('输入文本...') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Some text' } });
    
    // The clear button is likely inside ActionButtonsPanel or MainTextArea
    // Based on App.tsx, MainTextArea receives onClear
    const clearButton = screen.getByTitle('清空内容');
    fireEvent.click(clearButton);
    
    expect(textarea.value).toBe('');
  });

  it('removes parentheses and their content', () => {
    render(<App />);
    const textarea = screen.getByPlaceholderText('输入文本...') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Text (with parentheses) and [brackets]' } });
    
    const removeParenButton = screen.getByText('去除括号内容');
    fireEvent.click(removeParenButton);
    
    expect(textarea.value).toBe('Text  and ');
  });
});
