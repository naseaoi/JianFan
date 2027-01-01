import React, { useState } from 'react';
import { ListPlus, Trash2 } from 'lucide-react';
import { TimelineStep } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';
import ConfirmDialog from './ConfirmDialog';
import HistoryList from './HistoryList';

interface DocumentMarginProps {
  characterCount: number;
  lineCount: number;
  steps: TimelineStep[];
  cursor: number;
  onGoTo: (index: number) => void;
  onClearHistory: () => void;
  canSaveRecipe: boolean;
  onSaveRecipe: () => void;
  undoRedo: React.ReactNode;
}

const DocumentMargin: React.FC<DocumentMarginProps> = ({
  characterCount,
  lineCount,
  steps,
  cursor,
  onGoTo,
  onClearHistory,
  canSaveRecipe,
  onSaveRecipe,
  undoRedo,
}) => {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <aside className="mr-9 flex min-h-0 w-44 flex-col justify-self-end pb-6 pt-[54px]" aria-label="文本状态与历史">
      <dl className="text-[30px] font-light leading-tight tabular-nums">
        <div className="flex items-baseline gap-1.5">
          <dd>{characterCount.toLocaleString()}</dd>
          <dt className="text-[13px] font-normal text-dim">字</dt>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dd>{lineCount.toLocaleString()}</dd>
          <dt className="text-[13px] font-normal text-dim">行</dt>
        </div>
      </dl>

      <div className="-ml-2.5 mb-2 mt-5 flex gap-1">
        {undoRedo}
        <button
          type="button"
          className="icon-button ml-auto"
          onClick={onSaveRecipe}
          disabled={!canSaveRecipe}
          {...getButtonLabelProps('存为流程')}
        >
          <ListPlus size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={() => setIsConfirmOpen(true)}
          disabled={steps.length <= 1}
          {...getButtonLabelProps('清空历史')}
        >
          <Trash2 size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>

      <div className="-mx-2 flex min-h-0 flex-1 flex-col">
        <HistoryList steps={steps} cursor={cursor} onGoTo={onGoTo} />
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="清空历史"
        message="只保留当前文本，其余步骤将无法找回。"
        confirmLabel="清空"
        onConfirm={() => {
          setIsConfirmOpen(false);
          onClearHistory();
        }}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </aside>
  );
};

export default DocumentMargin;
