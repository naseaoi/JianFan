import { useCallback, useEffect, useRef, useState } from 'react';
import { HighlightBracketPair } from '../types';
import { FindReplaceOptions } from '../utils/textTransforms';
import type { TextTransformResult } from '../workers/executeTextTransform';
import { runFindReplaceTask } from '../workers/runFindReplaceTask';
import { runTextTransformTask } from '../workers/runTextTransformTask';
import type { TextTransformAction, TextTransformOptions } from '../workers/textTransformMessages';

interface UseTextActionsParams {
  text: string;
  customPunctuation: string;
  showNotification: (message: string) => void;
  applyTextChange: (newText: string, showNotif?: boolean, notifMessage?: string) => void;
  convert: (from: 'cn' | 'tw', text: string) => Promise<string | null>;
  preload: (from: 'cn' | 'tw') => void;
  highlightBracketPairs: HighlightBracketPair[];
}

export const CONVERSION_PROGRESS_DELAY_MS = 300;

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
  const transformRequestIdRef = useRef(0);
  const conversionProgressTimerRef = useRef<number | null>(null);
  const [convertingFrom, setConvertingFrom] = useState<'cn' | 'tw' | null>(null);
  const [conversionProgressFrom, setConversionProgressFrom] = useState<'cn' | 'tw' | null>(null);
  currentTextRef.current = text;

  const clearConversionProgressTimer = useCallback(() => {
    if (conversionProgressTimerRef.current !== null) {
      window.clearTimeout(conversionProgressTimerRef.current);
      conversionProgressTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearConversionProgressTimer, [clearConversionProgressTimer]);

  const runTransform = useCallback(
    (
      action: TextTransformAction,
      options: TextTransformOptions,
      successMessage: string | ((result: TextTransformResult) => string),
    ) => {
      const sourceText = text;
      const requestId = ++transformRequestIdRef.current;
      const handleResult = (result: TextTransformResult) => {
        if (requestId !== transformRequestIdRef.current || currentTextRef.current !== sourceText) {
          showNotification('文本已变化，本次处理已取消');
          return;
        }
        if (result.error) {
          showNotification(result.error);
          return;
        }

        const message = typeof successMessage === 'function' ? successMessage(result) : successMessage;
        applyTextChange(result.text, true, message);
      };

      const task = runTextTransformTask(action, sourceText, options);
      if (task instanceof Promise) {
        void task.then(handleResult);
        return;
      }
      handleResult(task);
    },
    [applyTextChange, showNotification, text],
  );

  const handleConvert = useCallback(
    (from: 'cn' | 'tw', to: 'cn' | 'tw') => {
      if (!text.trim()) {
        showNotification('请输入文本后再转换');
        return;
      }

      const sourceText = text;
      const requestId = ++conversionRequestIdRef.current;
      clearConversionProgressTimer();
      setConvertingFrom(from);
      setConversionProgressFrom(null);
      conversionProgressTimerRef.current = window.setTimeout(() => {
        conversionProgressTimerRef.current = null;
        if (requestId === conversionRequestIdRef.current) {
          setConversionProgressFrom(from);
        }
      }, CONVERSION_PROGRESS_DELAY_MS);
      const runConversion = async () => {
        try {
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
        } catch {
          if (requestId === conversionRequestIdRef.current) {
            showNotification('转换功能不可用');
          }
        } finally {
          if (requestId === conversionRequestIdRef.current) {
            clearConversionProgressTimer();
            setConvertingFrom(null);
            setConversionProgressFrom(null);
          }
        }
      };

      void runConversion();
    },
    [applyTextChange, clearConversionProgressTimer, convert, showNotification, text],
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

    runTransform('remove-parentheses', { bracketPairs: highlightBracketPairs }, '括号及其内容已去除');
  }, [highlightBracketPairs, runTransform, showNotification, text]);

  const handleRemoveChinese = useCallback(() => {
    runTransform('remove-chinese-lines', {}, '中文行已去除');
  }, [runTransform]);

  const handleRemoveNumberPrefixes = useCallback(() => {
    runTransform('remove-number-prefixes', {}, '数字前缀已去除');
  }, [runTransform]);

  const handleAutoWrapLines = useCallback(() => {
    runTransform('auto-wrap-lines', {}, '已自动换行');
  }, [runTransform]);

  const handleToggleFullWidth = useCallback(() => {
    runTransform('toggle-width', {}, (result) => `已转换为${result.mode === 'full' ? '全角' : '半角'}`);
  }, [runTransform]);

  const handleRemoveEmptyLines = useCallback(() => {
    runTransform('remove-empty-lines', {}, '空行已去除');
  }, [runTransform]);

  const handleApplyCustomPunctuation = useCallback(() => {
    if (!customPunctuation.trim()) {
      showNotification('请输入有效的句末符号');
      return;
    }

    runTransform(
      'apply-custom-punctuation',
      { punctuation: customPunctuation },
      `句末符号 (${customPunctuation}) 已应用`,
    );
  }, [customPunctuation, runTransform, showNotification]);

  const handleRemoveEndOfLinePunctuation = useCallback(() => {
    runTransform('remove-end-punctuation', {}, '句末标点已去除');
  }, [runTransform]);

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
    convertingFrom,
    conversionProgressFrom,
    handleConvert,
    handlePreloadConvert,
    handleCopy,
    handleClear,
    handleRemoveParentheses,
    handleRemoveChinese,
    handleRemoveNumberPrefixes,
    handleAutoWrapLines,
    handleToggleFullWidth,
    handleRemoveEmptyLines,
    handleApplyCustomPunctuation,
    handleRemoveEndOfLinePunctuation,
    handleFindReplace,
  };
}
