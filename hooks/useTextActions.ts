import { useCallback, useRef } from 'react';
import { HighlightBracketPair } from '../types';
import {
  FindReplaceOptions,
  applyCustomPunctuationToLines,
  autoWrapLines,
  removeChineseLines,
  removeEmptyLines,
  removeEndOfLinePunctuation,
  removeParenthesesContent,
  toggleFullHalfWidth,
} from '../utils/textTransforms';
import { runFindReplaceTask } from '../workers/runFindReplaceTask';

interface UseTextActionsParams {
  text: string;
  customPunctuation: string;
  showNotification: (message: string) => void;
  applyTextChange: (newText: string, showNotif?: boolean, notifMessage?: string) => void;
  convert: (from: 'cn' | 'tw', text: string) => Promise<string | null>;
  preload: (from: 'cn' | 'tw') => void;
  highlightBracketPairs: HighlightBracketPair[];
}

export function useTextActions({
  text,
  customPunctuation,
  showNotification,
  applyTextChange,
  convert,
  preload,
  highlightBracketPairs,
}: UseTextActionsParams) {
  const currentTextRef = useRef(text);
  const conversionRequestIdRef = useRef(0);
  const replaceRequestIdRef = useRef(0);
  currentTextRef.current = text;

  const handleConvert = useCallback(
    (from: 'cn' | 'tw', to: 'cn' | 'tw') => {
      if (!text.trim()) {
        showNotification('请输入文本后再转换');
        return;
      }

      const sourceText = text;
      const requestId = ++conversionRequestIdRef.current;
      const runConversion = async () => {
        const convertedText = await convert(from, sourceText);
        if (requestId !== conversionRequestIdRef.current || currentTextRef.current !== sourceText) {
          showNotification('文本已变化，本次转换已取消');
          return;
        }
        if (convertedText === null) {
          showNotification('转换功能不可用');
          return;
        }
        applyTextChange(convertedText, true, `已转为${to === 'tw' ? '繁体' : '简体'}`);
      };

      void runConversion();
    },
    [applyTextChange, convert, showNotification, text],
  );

  const handlePreloadConvert = useCallback(
    (from: 'cn' | 'tw') => {
      preload(from);
    },
    [preload],
  );

  const handleCopy = useCallback(() => {
    if (!text) {
      showNotification('内容为空');
      return;
    }

    navigator.clipboard
      .writeText(text)
      .then(() => showNotification('已复制到剪贴板'))
      .catch((error) => {
        console.error('Failed to copy: ', error);
        showNotification('复制失败');
      });
  }, [showNotification, text]);

  const handleClear = useCallback(() => {
    if (!text) {
      showNotification('内容已为空');
      return;
    }
    applyTextChange('', true, '已清空');
  }, [applyTextChange, showNotification, text]);

  const handleRemoveParentheses = useCallback(() => {
    if (!text.trim()) {
      showNotification('内容为空');
      return;
    }

    const newText = removeParenthesesContent(text, highlightBracketPairs);
    applyTextChange(newText, true, '括号及其内容已去除');
  }, [applyTextChange, highlightBracketPairs, showNotification, text]);

  const handleRemoveChinese = useCallback(() => {
    const newText = removeChineseLines(text);
    applyTextChange(newText, true, '中文行已去除');
  }, [applyTextChange, text]);

  const handleAutoWrapLines = useCallback(() => {
    const newText = autoWrapLines(text);
    applyTextChange(newText, true, '已自动换行');
  }, [applyTextChange, text]);

  const handleToggleFullWidth = useCallback(() => {
    const result = toggleFullHalfWidth(text);
    applyTextChange(result.text, true, `已转换为${result.mode === 'full' ? '全角' : '半角'}`);
  }, [applyTextChange, text]);

  const handleRemoveEmptyLines = useCallback(() => {
    const newText = removeEmptyLines(text);
    applyTextChange(newText, true, '空行已去除');
  }, [applyTextChange, text]);

  const handleApplyCustomPunctuation = useCallback(() => {
    if (!customPunctuation.trim()) {
      showNotification('请输入有效的句末符号');
      return;
    }

    const newText = applyCustomPunctuationToLines(text, customPunctuation);
    applyTextChange(newText, true, `句末符号 (${customPunctuation}) 已应用`);
  }, [applyTextChange, customPunctuation, showNotification, text]);

  const handleRemoveEndOfLinePunctuation = useCallback(() => {
    const newText = removeEndOfLinePunctuation(text);
    applyTextChange(newText, true, '句末标点已去除');
  }, [applyTextChange, text]);

  const handleFindReplace = useCallback(
    (findText: string, replaceText: string, options: FindReplaceOptions) => {
      if (!findText) {
        showNotification('请输入查找内容');
        return;
      }
      if (!text) {
        showNotification('文本内容为空');
        return;
      }

      const sourceText = text;
      const requestId = ++replaceRequestIdRef.current;
      const runReplacement = async () => {
        const {
          text: replacedText,
          matchCount,
          error,
        } = await runFindReplaceTask(sourceText, findText, replaceText, options);

        if (requestId !== replaceRequestIdRef.current || currentTextRef.current !== sourceText) {
          showNotification('文本已变化，本次替换已取消');
          return;
        }
        if (error) {
          showNotification(error);
          return;
        }
        if (matchCount === 0) {
          showNotification('未找到匹配内容');
          return;
        }
        applyTextChange(replacedText, true, `已替换 ${matchCount} 处内容`);
      };

      void runReplacement();
    },
    [applyTextChange, showNotification, text],
  );

  return {
    handleConvert,
    handlePreloadConvert,
    handleCopy,
    handleClear,
    handleRemoveParentheses,
    handleRemoveChinese,
    handleAutoWrapLines,
    handleToggleFullWidth,
    handleRemoveEmptyLines,
    handleApplyCustomPunctuation,
    handleRemoveEndOfLinePunctuation,
    handleFindReplace,
  };
}
