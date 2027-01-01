import React, { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CleanupAction } from '../../config/textActions';
import { BRACKET_HIGHLIGHT_MAX_COUNT } from '../../config/textAnalysisConfig';
import { TextAnalysis } from '../../hooks/useTextAnalysis';
import { EditSource, FindHighlightState } from '../../types';
import { findBlankLineStarts, MirrorText, paintHighlight } from './mirrorText';

export interface EditorHandle {
  getSelectedText: () => string;
  focus: () => void;
}

interface EditorProps {
  ref?: React.Ref<EditorHandle>;
  value: string;
  onEdit: (text: string, source: EditSource) => void;
  onUndo: () => void;
  onRedo: () => void;
  analysis: TextAnalysis | null;
  previewAction: CleanupAction | null;
  findHighlight: FindHighlightState;
}

const REVEAL_MARGIN = 72;
const PASTE_INPUT_TYPES = new Set(['insertFromPaste', 'insertFromDrop']);

const Editor: React.FC<EditorProps> = ({
  ref,
  value,
  onEdit,
  onUndo,
  onRedo,
  analysis,
  previewAction,
  findHighlight,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mirror] = useState(() => new MirrorText());
  const ownEditRef = useRef<{ text: string; revealCaret: boolean } | null>(null);
  const isComposingRef = useRef(false);
  // 输入法组词期间的内容只留在编辑器内，上屏后才进入时间线。
  const [compositionDraft, setCompositionDraft] = useState<string | null>(null);
  const [blankLineMarks, setBlankLineMarks] = useState<Array<{ left: number; top: number }>>([]);
  const displayedText = compositionDraft ?? value;

  useImperativeHandle(
    ref,
    () => ({
      getSelectedText: () => {
        const textarea = textareaRef.current;
        if (!textarea || document.activeElement !== textarea) {
          return '';
        }
        return textarea.value.slice(textarea.selectionStart, textarea.selectionEnd);
      },
      focus: () => textareaRef.current?.focus({ preventScroll: true }),
    }),
    [],
  );

  const revealOffset = (offset: number) => {
    const scroller = scrollerRef.current;
    const rect = mirror.getCharacterRect(offset);
    if (!scroller || !rect) {
      return;
    }
    const bounds = scroller.getBoundingClientRect();
    if (rect.top < bounds.top + REVEAL_MARGIN || rect.bottom > bounds.bottom - REVEAL_MARGIN) {
      scroller.scrollTop += rect.top - bounds.top - bounds.height / 3;
    }
  };

  useLayoutEffect(() => {
    if (mirrorRef.current) {
      mirror.attach(mirrorRef.current);
    }
  }, [mirror]);

  useLayoutEffect(() => {
    const span = mirror.sync(displayedText);
    const textarea = textareaRef.current;
    if (!span || !textarea) {
      return;
    }

    const ownEdit = ownEditRef.current;
    ownEditRef.current = null;
    if (ownEdit?.text === displayedText) {
      if (ownEdit.revealCaret) {
        revealOffset(textarea.selectionEnd);
      }
      return;
    }

    // 外部改动（撤销、清理等）会让浏览器把光标丢到文末，这里放回改动处。
    if (document.activeElement === textarea) {
      textarea.setSelectionRange(span.nextEnd, span.nextEnd);
      revealOffset(span.nextEnd);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- revealOffset 只读 ref
  }, [displayedText, mirror]);

  const currentAnalysis = analysis?.text === displayedText ? analysis : null;

  useLayoutEffect(() => {
    if (!analysis) {
      paintHighlight(mirror, 'bracket', []);
    } else if (currentAnalysis) {
      const { ranges } = currentAnalysis.cleanup['remove-parentheses'];
      paintHighlight(mirror, 'bracket', ranges.length <= BRACKET_HIGHLIGHT_MAX_COUNT ? ranges : []);
    }
  }, [analysis, currentAnalysis, mirror]);

  const removalRanges = useMemo(
    () => (previewAction && currentAnalysis ? currentAnalysis.cleanup[previewAction].ranges : []),
    [currentAnalysis, previewAction],
  );

  useLayoutEffect(() => {
    paintHighlight(mirror, 'removal', removalRanges);

    const scroller = scrollerRef.current;
    const page = pageRef.current;
    if (previewAction !== 'remove-empty-lines' || removalRanges.length === 0 || !scroller || !page) {
      setBlankLineMarks((marks) => (marks.length === 0 ? marks : []));
      return;
    }

    // 空行没有字符可供高亮，只为可视区内的空行单独画线。
    const starts = findBlankLineStarts(mirror.text, removalRanges);
    const view = scroller.getBoundingClientRect();
    const origin = page.getBoundingClientRect();
    let low = 0;
    let high = starts.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((mirror.getCharacterRect(starts[middle])?.bottom ?? 0) < view.top) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    const marks: Array<{ left: number; top: number }> = [];
    for (let index = low; index < starts.length; index += 1) {
      const rect = mirror.getCharacterRect(starts[index]);
      if (!rect || rect.top > view.bottom) {
        break;
      }
      marks.push({ left: rect.left - origin.left, top: rect.top + rect.height / 2 - origin.top });
    }
    setBlankLineMarks(marks);
  }, [mirror, previewAction, removalRanges]);

  const { matches, activeMatchIndex, navigationVersion } = findHighlight;

  useLayoutEffect(() => {
    const activeMatch = matches[activeMatchIndex];
    paintHighlight(mirror, 'find', matches);
    paintHighlight(mirror, 'find-active', activeMatch ? [activeMatch] : []);

    const textarea = textareaRef.current;
    if (!activeMatch || !textarea || document.activeElement === textarea) {
      return;
    }
    textarea.setSelectionRange(activeMatch.start, activeMatch.end);
    revealOffset(activeMatch.start);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- revealOffset 只读 ref
  }, [activeMatchIndex, matches, mirror, navigationVersion]);

  useEffect(
    () => () => {
      for (const name of ['bracket', 'removal', 'find', 'find-active'] as const) {
        paintHighlight(mirror, name, []);
      }
    },
    [mirror],
  );

  // 右键菜单里的撤销 / 重做不触发快捷键，需要在 beforeinput 里转交给时间线。
  useEffect(() => {
    const textarea = textareaRef.current;
    const handleBeforeInput = (event: InputEvent) => {
      if (event.inputType === 'historyUndo') {
        event.preventDefault();
        onUndo();
      } else if (event.inputType === 'historyRedo') {
        event.preventDefault();
        onRedo();
      }
    };
    textarea?.addEventListener('beforeinput', handleBeforeInput);
    return () => textarea?.removeEventListener('beforeinput', handleBeforeInput);
  }, [onRedo, onUndo]);

  const submitEdit = (text: string, source: EditSource) => {
    ownEditRef.current = { text, revealCaret: source === 'paste' && value !== '' };
    onEdit(text, source);
  };

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { value: nextText } = event.target;
    if (isComposingRef.current) {
      ownEditRef.current = { text: nextText, revealCaret: false };
      setCompositionDraft(nextText);
      return;
    }
    const { inputType } = event.nativeEvent as InputEvent;
    submitEdit(nextText, PASTE_INPUT_TYPES.has(inputType) ? 'paste' : 'type');
  };

  return (
    <div ref={scrollerRef} className="scroll-thin min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
      <div ref={pageRef} className="relative flex min-h-full flex-col">
        <div ref={mirrorRef} className="editor-text editor-mirror" aria-hidden="true" data-testid="editor-mirror" />
        {blankLineMarks.map(({ left, top }) => (
          <span
            key={top}
            className="pointer-events-none absolute w-24 border-t-2 border-mark"
            style={{ left, top }}
            data-testid="blank-line-mark"
          />
        ))}
        <textarea
          ref={textareaRef}
          value={displayedText}
          onChange={handleChange}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={(event) => {
            isComposingRef.current = false;
            setCompositionDraft(null);
            submitEdit(event.currentTarget.value, 'type');
          }}
          placeholder="粘贴或输入文本"
          className="editor-text editor-input"
          spellCheck={false}
          aria-label="文本输入区域"
        />
      </div>
    </div>
  );
};

export default Editor;
