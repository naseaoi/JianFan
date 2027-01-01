import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Pencil } from 'lucide-react';
import { CLEANUP_ACTIONS, CleanupAction, TEXT_ACTION_LABELS, TextActionId } from '../config/textActions';
import { TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH } from '../config/textTransformConfig';
import type { useTextActions } from '../hooks/useTextActions';
import type { TextAnalysis } from '../hooks/useTextAnalysis';
import { Recipe } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';
import { describeAction } from '../utils/recipes';

interface ActionRailProps {
  actions: ReturnType<typeof useTextActions>;
  isTextEmpty: boolean;
  cleanup: TextAnalysis['cleanup'] | null;
  onPreviewChange: (action: CleanupAction | null) => void;
  punctuation: string;
  onPunctuationChange: (value: string) => void;
  onOpenFind: () => void;
  recipes: Recipe[];
  onEditRecipe: (recipe: Recipe) => void;
}

const COPIED_FEEDBACK_MS = 1400;

const actionClass =
  'flex h-10 w-full items-center justify-between gap-1 whitespace-nowrap rounded-md px-2 text-left text-[14px] text-ink transition-colors enabled:hover:bg-raise disabled:text-dim disabled:opacity-60 md:h-9 md:px-2.5 md:text-[15px]';

const ActionRail: React.FC<ActionRailProps> = ({
  actions,
  isTextEmpty,
  cleanup,
  onPreviewChange,
  punctuation,
  onPunctuationChange,
  onOpenFind,
  recipes,
  onEditRecipe,
}) => {
  const {
    runAction,
    copy,
    clearText,
    preloadConversion,
    convertingAction,
    progressAction,
    runRecipe,
    runningRecipeId,
  } = actions;
  const [isCopied, setIsCopied] = useState(false);
  const copiedTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copiedTimerRef.current), []);

  const handleCopy = async () => {
    if (!(await copy())) {
      return;
    }
    setIsCopied(true);
    window.clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = window.setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS);
  };

  const renderAction = (id: TextActionId) => (
    <button key={id} type="button" className={actionClass} disabled={isTextEmpty} onClick={() => runAction(id)}>
      {TEXT_ACTION_LABELS[id]}
    </button>
  );

  return (
    <aside
      className="scroll-thin grid max-h-[46dvh] grid-cols-3 gap-x-1 overflow-y-auto px-3 pt-2 md:ml-4 md:max-h-none md:flex md:w-[236px] md:flex-col md:gap-5 md:px-1 md:pt-14 min-[1180px]:ml-6"
      aria-label="文本操作"
    >
      {recipes.length > 0 ? (
        <ul className="col-span-3 grid grid-cols-2 gap-x-1 md:block" aria-label="流程">
          {recipes.map((recipe) => (
            <li key={recipe.id} className="flex min-w-0 items-center">
              <button
                type="button"
                className={`${actionClass} min-w-0 flex-1`}
                disabled={isTextEmpty || runningRecipeId !== null}
                onClick={() => runRecipe(recipe)}
                title={recipe.actions.map(describeAction).join('\n')}
              >
                <span className="truncate">{runningRecipeId === recipe.id ? '执行中' : recipe.name}</span>
              </button>
              <button
                type="button"
                className="icon-button text-dim"
                onClick={() => onEditRecipe(recipe)}
                {...getButtonLabelProps(`编辑流程“${recipe.name}”`)}
              >
                <Pencil size={16} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="contents md:block">
        {(['to-traditional', 'to-simplified'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className={actionClass}
            disabled={isTextEmpty || convertingAction !== null}
            onPointerEnter={() => preloadConversion(id)}
            onFocus={() => preloadConversion(id)}
            onClick={() => runAction(id)}
          >
            {progressAction === id ? '转换中' : TEXT_ACTION_LABELS[id]}
          </button>
        ))}
        {renderAction('auto-wrap-lines')}
        {/* 窄屏三列网格中两个按钮共用一格，保持操作区四行排满。 */}
        <div className="flex md:block">
          {(['to-full-width', 'to-half-width'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={actionClass}
              aria-label={TEXT_ACTION_LABELS[id]}
              disabled={isTextEmpty}
              onClick={() => runAction(id)}
            >
              <span className="md:hidden">{id === 'to-full-width' ? '全角' : '半角'}</span>
              <span className="hidden md:inline">{TEXT_ACTION_LABELS[id]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="contents md:block">
        {CLEANUP_ACTIONS.map((id) => {
          const count = cleanup?.[id].count;
          return (
            <button
              key={id}
              type="button"
              className={`group ${actionClass}`}
              aria-label={TEXT_ACTION_LABELS[id]}
              disabled={isTextEmpty || count === 0}
              onPointerEnter={() => onPreviewChange(id)}
              onPointerLeave={() => onPreviewChange(null)}
              onFocus={() => onPreviewChange(id)}
              onBlur={() => onPreviewChange(null)}
              onClick={() => runAction(id)}
            >
              <span>{TEXT_ACTION_LABELS[id]}</span>
              {count ? (
                <span className="text-[13px] tabular-nums text-dim transition-colors group-hover:text-mark group-focus-visible:text-mark">
                  {count.toLocaleString()}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <form
        className="col-span-2 flex items-center gap-1.5 md:pl-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          runAction('apply-custom-punctuation');
        }}
      >
        <input
          type="text"
          value={punctuation}
          onChange={(event) => onPunctuationChange(event.target.value)}
          maxLength={TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH}
          placeholder="句末符号"
          className="field w-0 flex-1 bg-sheet"
          aria-label="自定义句末符号"
        />
        <button
          type="submit"
          className="h-9 rounded-md px-2.5 text-[14px] text-accent transition-colors enabled:hover:bg-raise disabled:opacity-40"
          disabled={isTextEmpty || !punctuation.trim()}
          {...getButtonLabelProps('添加句末符号')}
        >
          添加
        </button>
      </form>

      <button type="button" className={actionClass} aria-label="查找替换" onClick={onOpenFind}>
        <span>查找替换</span>
        <span className="hidden text-[13px] text-dim md:inline">Ctrl F</span>
      </button>

      <div className="sticky bottom-0 col-span-3 flex items-center gap-2 bg-desk pb-3 pt-2 md:-mt-2 md:pb-6 md:pl-2.5">
        <button
          type="button"
          onClick={() => void handleCopy()}
          disabled={isTextEmpty}
          aria-live="polite"
          className="h-[42px] flex-1 rounded-md bg-accent text-[15px] font-medium text-on-accent transition-[filter] enabled:hover:brightness-110 disabled:opacity-40"
        >
          {isCopied ? '已复制' : '复制全文'}
        </button>
        <button
          type="button"
          className="icon-button h-[42px] w-[42px]"
          onClick={clearText}
          disabled={isTextEmpty}
          {...getButtonLabelProps('清空文本')}
        >
          <Eraser size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};

export default ActionRail;
