import React, { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { RECIPE_MAX_ACTIONS, RECIPE_MAX_NAME_LENGTH } from '../config/recipeConfig';
import { RecordedAction } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';
import { describeAction } from '../utils/recipes';
import ConfirmDialog from './ConfirmDialog';
import Dialog from './Dialog';

export interface RecipeDraft {
  id?: string;
  name: string;
  actions: RecordedAction[];
}

interface RecipeDialogProps {
  /** 打开期间保持不变；切换草稿时由调用方更换 key 重置内部状态。 */
  draft: RecipeDraft;
  onClose: () => void;
  onSave: (draft: RecipeDraft) => void;
  onDelete: (id: string) => void;
}

const FORM_ID = 'recipe-form';

const RecipeDialog: React.FC<RecipeDialogProps> = ({ draft, onClose, onSave, onDelete }) => {
  const [name, setName] = useState(draft.name);
  const [steps, setSteps] = useState(() => draft.actions.map((action, key) => ({ key, action })));
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const { id } = draft;
  const isTooLong = steps.length > RECIPE_MAX_ACTIONS;

  return (
    <>
      <Dialog
        isOpen
        onClose={onClose}
        title={id ? '编辑流程' : '存为流程'}
        initialFocusRef={nameInputRef}
        isKeyboardHandlingEnabled={!isDeleteConfirmOpen}
        footer={
          <div className="flex items-center gap-2">
            {id ? (
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(true)}
                className="h-9 rounded-md px-3 text-mark transition-colors hover:bg-mark-wash"
              >
                删除流程
              </button>
            ) : null}
            <button
              type="submit"
              form={FORM_ID}
              disabled={!name.trim() || steps.length === 0 || isTooLong}
              className="ml-auto h-9 rounded-md bg-accent px-5 font-medium text-on-accent transition-[filter] enabled:hover:brightness-110 disabled:opacity-40"
            >
              保存
            </button>
          </div>
        }
      >
        <form
          id={FORM_ID}
          onSubmit={(event) => {
            event.preventDefault();
            onSave({ id, name, actions: steps.map((step) => step.action) });
          }}
        >
          <input
            ref={nameInputRef}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={RECIPE_MAX_NAME_LENGTH}
            placeholder="流程名称"
            className="field w-full"
            aria-label="流程名称"
          />
        </form>

        {isTooLong ? (
          <p role="alert" className="mt-3 text-mark">
            最多 {RECIPE_MAX_ACTIONS} 步，还需移除 {steps.length - RECIPE_MAX_ACTIONS} 步
          </p>
        ) : null}

        <ol className="mt-4" aria-label="流程步骤">
          {steps.map(({ key, action }, index) => (
            <li key={key} className="flex items-center gap-3">
              <span className="w-5 flex-shrink-0 text-right text-[13px] tabular-nums text-dim">{index + 1}</span>
              <span className="min-w-0 flex-1 break-words py-1.5">{describeAction(action)}</span>
              <button
                type="button"
                className="icon-button"
                onClick={() => setSteps((current) => current.filter((step) => step.key !== key))}
                {...getButtonLabelProps(`移除第 ${index + 1} 步`)}
              >
                <X size={18} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </Dialog>

      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title="删除流程"
        message={`“${draft.name}”删除后无法找回。`}
        confirmLabel="删除"
        onConfirm={() => id && onDelete(id)}
        onCancel={() => setIsDeleteConfirmOpen(false)}
      />
    </>
  );
};

export default RecipeDialog;
