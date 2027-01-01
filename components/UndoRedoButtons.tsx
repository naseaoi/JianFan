import React from 'react';
import { Redo2, Undo2 } from 'lucide-react';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface UndoRedoButtonsProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

const UndoRedoButtons: React.FC<UndoRedoButtonsProps> = ({ canUndo, canRedo, onUndo, onRedo }) => (
  <>
    <button type="button" className="icon-button" onClick={onUndo} disabled={!canUndo} {...getButtonLabelProps('撤销')}>
      <Undo2 size={18} strokeWidth={1.6} aria-hidden="true" />
    </button>
    <button type="button" className="icon-button" onClick={onRedo} disabled={!canRedo} {...getButtonLabelProps('重做')}>
      <Redo2 size={18} strokeWidth={1.6} aria-hidden="true" />
    </button>
  </>
);

export default UndoRedoButtons;
