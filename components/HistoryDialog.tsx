import React, { useEffect, useState } from 'react';
import { TimelineStep } from '../types';
import ConfirmDialog from './ConfirmDialog';
import Dialog from './Dialog';
import HistoryList from './HistoryList';

export interface HistoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  steps: TimelineStep[];
  cursor: number;
  onGoTo: (index: number) => void;
  onClear: () => void;
  canSaveRecipe: boolean;
  onSaveRecipe: () => void;
}

const HistoryDialog: React.FC<HistoryDialogProps> = ({
  isOpen,
  onClose,
  steps,
  cursor,
  onGoTo,
  onClear,
  canSaveRecipe,
  onSaveRecipe,
}) => {
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsClearConfirmOpen(false);
    }
  }, [isOpen]);

  const handleGoTo = (index: number) => {
    onGoTo(index);
    onClose();
  };

  const handleConfirmClear = () => {
    setIsClearConfirmOpen(false);
    onClear();
  };

  return (
    <>
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        title="历史"
        isKeyboardHandlingEnabled={!isClearConfirmOpen}
        footer={
          <div className="flex items-center justify-between">
            <button type="button" onClick={onSaveRecipe} disabled={!canSaveRecipe} className="text-button">
              存为流程
            </button>
            <button
              type="button"
              onClick={() => setIsClearConfirmOpen(true)}
              disabled={steps.length <= 1}
              className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md bg-mark-wash px-3 text-sm text-mark transition-[filter] enabled:hover:brightness-110 disabled:opacity-40"
            >
              清空历史
            </button>
          </div>
        }
      >
        <HistoryList steps={steps} cursor={cursor} onGoTo={handleGoTo} />
      </Dialog>

      <ConfirmDialog
        isOpen={isOpen && isClearConfirmOpen}
        title="清空历史"
        message="只保留当前文本，其余步骤将无法找回。"
        confirmLabel="清空"
        onConfirm={handleConfirmClear}
        onCancel={() => setIsClearConfirmOpen(false)}
      />
    </>
  );
};

export default HistoryDialog;
