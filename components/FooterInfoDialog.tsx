import React, { useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { FooterInfoContent } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';
import { FOOTER_INFO_TOKENS, formatFooterInfo, hasTimeToken } from '../utils/footerInfo';
import Dialog from './Dialog';

interface FooterInfoDialogProps {
  info: FooterInfoContent;
  onClose: () => void;
  onSave: (info: FooterInfoContent) => void;
}

interface TemplateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hasTokens: boolean;
}

const FORM_ID = 'footer-info-form';

const TemplateField: React.FC<TemplateFieldProps> = ({ label, value, onChange, hasTokens }) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const insertToken = (token: string) => {
    const input = inputRef.current;
    if (!input) return;
    input.setRangeText(token, input.selectionStart ?? value.length, input.selectionEnd ?? value.length, 'end');
    input.focus();
    onChange(input.value);
  };

  return (
    <div className="space-y-2">
      <div className="flex h-7 items-center gap-1">
        <label htmlFor={inputId} className="mr-auto text-[13px] text-soft">
          {label}
        </label>
        {hasTokens
          ? FOOTER_INFO_TOKENS.map((token) => (
              <button
                key={token}
                type="button"
                onClick={() => insertToken(token)}
                className="h-7 rounded-md px-2 text-[13px] text-dim transition-colors hover:bg-raise hover:text-ink"
                {...getButtonLabelProps(`在“${label}”中插入${token.slice(1, -1)}`)}
              >
                {token}
              </button>
            ))
          : null}
      </div>
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={100}
        placeholder="留空则不显示"
        className="field w-full"
      />
    </div>
  );
};

const FooterInfoDialog: React.FC<FooterInfoDialogProps> = ({ info, onClose, onSave }) => {
  const [draft, setDraft] = useState(info);
  const timeId = useId();
  const emojiId = useId();
  const timeInputRef = useRef<HTMLInputElement>(null);
  const hasTime = draft.targetTime !== '';
  const isTimeMissing = !hasTime && hasTimeToken(draft.after);
  const previewText = formatFooterInfo(draft, Date.now());

  const update = (patch: Partial<FooterInfoContent>) => setDraft((current) => ({ ...current, ...patch }));

  return (
    <Dialog
      isOpen
      onClose={onClose}
      title="编辑底部信息栏"
      footer={
        <div className="flex justify-end">
          <button
            type="submit"
            form={FORM_ID}
            disabled={isTimeMissing}
            className="h-9 rounded-md bg-accent px-5 font-medium text-on-accent transition-[filter] enabled:hover:brightness-110 disabled:opacity-40"
          >
            保存
          </button>
        </div>
      }
    >
      <form
        id={FORM_ID}
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({ ...draft, clickEmoji: draft.clickEmoji.trim() });
        }}
      >
        <div className="space-y-2">
          <label htmlFor={timeId} className="block text-[13px] text-soft">
            目标时间（可选）
          </label>
          <div className="flex items-center gap-1">
            <input
              ref={timeInputRef}
              id={timeId}
              type="datetime-local"
              max="9999-12-31T23:59"
              value={draft.targetTime}
              onChange={(event) => update({ targetTime: event.target.value })}
              className="field flex-1"
            />
            <button
              type="button"
              className="icon-button"
              onClick={() => {
                // 只填了一半的时间不会进入状态，需要直接清空输入框。
                if (timeInputRef.current) timeInputRef.current.value = '';
                update({ targetTime: '' });
              }}
              {...getButtonLabelProps('清除目标时间')}
            >
              <X size={18} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
          {isTimeMissing ? (
            <p role="alert" className="text-[13px] text-mark">
              显示内容中用到了天数、小时或分钟，需填写完整的目标时间
            </p>
          ) : null}
        </div>

        {hasTime ? (
          <TemplateField label="到达前显示" value={draft.before} onChange={(before) => update({ before })} hasTokens />
        ) : null}
        <TemplateField
          label={hasTime ? '到达后显示' : '显示内容'}
          value={draft.after}
          onChange={(after) => update({ after })}
          hasTokens={hasTime}
        />

        <div className="flex items-center justify-between gap-4">
          <label htmlFor={emojiId} className="text-[13px] text-soft">
            点击时飘出
          </label>
          <input
            id={emojiId}
            type="text"
            value={draft.clickEmoji}
            onChange={(event) => update({ clickEmoji: event.target.value })}
            maxLength={16}
            placeholder="无"
            className="field w-24 text-center"
          />
        </div>
      </form>

      <div className="mt-5 space-y-2">
        <div className="text-[13px] text-soft">预览</div>
        <output
          aria-label="预览"
          className="block min-h-10 break-words rounded-md border border-line px-5 py-2.5 text-center text-sm tabular-nums"
        >
          {previewText.trim() ? previewText : <span className="text-dim">不显示</span>}
        </output>
      </div>
    </Dialog>
  );
};

export default FooterInfoDialog;
