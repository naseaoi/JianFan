import React from 'react';
import { Measure, TextSize } from '../hooks/useReadingPreferences';
import type { FooterInfoContent } from '../types';
import { getButtonLabelProps } from '../utils/buttonA11y';
import { HIGHLIGHT_BRACKET_OPTIONS, HighlightBracketId } from '../utils/highlightBracketSettings';
import Dialog from './Dialog';
import FooterInfoDialog from './FooterInfoDialog';

export interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  measure: Measure;
  onMeasureChange: (measure: Measure) => void;
  textSize: TextSize;
  onTextSizeChange: (textSize: TextSize) => void;
  bracketIds: HighlightBracketId[];
  onBracketIdsChange: (ids: HighlightBracketId[]) => void;
  isFooterInfoVisible: boolean;
  onFooterInfoVisibleChange: (visible: boolean) => void;
  footerInfo: FooterInfoContent;
  /** 返回是否保存成功。 */
  onFooterInfoSave: (info: FooterInfoContent) => boolean;
}

interface RadioOption<T extends string> {
  value: T;
  label: string;
}

const MEASURE_OPTIONS: ReadonlyArray<RadioOption<Measure>> = [
  { value: 'narrow', label: '窄' },
  { value: 'medium', label: '中' },
  { value: 'wide', label: '宽' },
];

const TEXT_SIZE_OPTIONS: ReadonlyArray<RadioOption<TextSize>> = [
  { value: 'small', label: '小' },
  { value: 'medium', label: '中' },
  { value: 'large', label: '大' },
];

const BRACKET_ROWS = [
  { label: '半角', options: HIGHLIGHT_BRACKET_OPTIONS.filter((option) => option.id.endsWith('-half')) },
  { label: '全角', options: HIGHLIGHT_BRACKET_OPTIONS.filter((option) => option.id.endsWith('-full')) },
];

interface SegmentedRadioGroupProps<T extends string> {
  labelId: string;
  options: ReadonlyArray<RadioOption<T>>;
  value: T;
  onChange: (value: T) => void;
}

function SegmentedRadioGroup<T extends string>({ labelId, options, value, onChange }: SegmentedRadioGroupProps<T>) {
  const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % options.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + options.length) % options.length;
    }

    if (nextIndex === null) {
      return;
    }

    event.preventDefault();
    onChange(options[nextIndex].value);
    buttonRefs.current[nextIndex]?.focus();
  };

  return (
    <div role="radiogroup" aria-labelledby={labelId} className="flex gap-1 rounded-md bg-desk p-1">
      {options.map((option, index) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              buttonRefs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`h-8 flex-1 rounded-md text-sm transition-colors ${
              isSelected ? 'bg-raise text-ink' : 'text-dim hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const SettingsDialog: React.FC<SettingsDialogProps> = ({
  isOpen,
  onClose,
  measure,
  onMeasureChange,
  textSize,
  onTextSizeChange,
  bracketIds,
  onBracketIdsChange,
  isFooterInfoVisible,
  onFooterInfoVisibleChange,
  footerInfo,
  onFooterInfoSave,
}) => {
  const [isFooterInfoEditing, setIsFooterInfoEditing] = React.useState(false);
  const measureLabelId = React.useId();
  const textSizeLabelId = React.useId();
  const footerLabelId = React.useId();
  const selectedBracketIdSet = React.useMemo(() => new Set(bracketIds), [bracketIds]);

  const toggleBracket = (bracketId: HighlightBracketId) => {
    const nextSelected = new Set(bracketIds);
    if (nextSelected.has(bracketId)) {
      nextSelected.delete(bracketId);
    } else {
      nextSelected.add(bracketId);
    }

    onBracketIdsChange(HIGHLIGHT_BRACKET_OPTIONS.map((option) => option.id).filter((id) => nextSelected.has(id)));
  };

  return (
    <>
      <Dialog isOpen={isOpen} onClose={onClose} title="设置" isKeyboardHandlingEnabled={!isFooterInfoEditing}>
        <div className="space-y-6">
          <div className="space-y-2">
            <div id={measureLabelId} className="text-[13px] text-soft">
              版心宽度
            </div>
            <SegmentedRadioGroup
              labelId={measureLabelId}
              options={MEASURE_OPTIONS}
              value={measure}
              onChange={onMeasureChange}
            />
          </div>

          <div className="space-y-2">
            <div id={textSizeLabelId} className="text-[13px] text-soft">
              字号
            </div>
            <SegmentedRadioGroup
              labelId={textSizeLabelId}
              options={TEXT_SIZE_OPTIONS}
              value={textSize}
              onChange={onTextSizeChange}
            />
          </div>

          <div className="space-y-2">
            <div className="text-[13px] text-soft">识别的括号</div>
            {BRACKET_ROWS.map(({ label, options }) => (
              <div key={label} className="flex items-center gap-2">
                <span className="w-9 flex-shrink-0 text-[13px] text-dim">{label}</span>
                {options.map((option) => {
                  const isActive = selectedBracketIdSet.has(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => toggleBracket(option.id)}
                      aria-pressed={isActive}
                      className={`h-9 flex-1 rounded-md text-base transition-colors ${
                        isActive ? 'bg-raise text-mark' : 'bg-desk text-dim hover:text-ink'
                      }`}
                      {...getButtonLabelProps(option.label)}
                    >
                      {option.open}
                      {option.close}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex h-9 items-center gap-3">
            <span id={footerLabelId} className="mr-auto text-sm text-ink">
              底部信息栏
            </span>
            {isFooterInfoVisible ? (
              <button
                type="button"
                onClick={() => setIsFooterInfoEditing(true)}
                className="text-button"
                {...getButtonLabelProps('编辑底部信息栏')}
              >
                编辑
              </button>
            ) : null}
            <button
              type="button"
              role="switch"
              aria-checked={isFooterInfoVisible}
              aria-labelledby={footerLabelId}
              onClick={() => onFooterInfoVisibleChange(!isFooterInfoVisible)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                isFooterInfoVisible ? 'bg-accent' : 'bg-raise'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-4 w-4 rounded-full transition-transform ${
                  isFooterInfoVisible ? 'translate-x-6 bg-on-accent' : 'translate-x-1 bg-sheet'
                }`}
              />
            </button>
          </div>
        </div>
      </Dialog>

      {isFooterInfoEditing ? (
        <FooterInfoDialog
          info={footerInfo}
          onClose={() => setIsFooterInfoEditing(false)}
          onSave={(info) => {
            if (onFooterInfoSave(info)) setIsFooterInfoEditing(false);
          }}
        />
      ) : null}
    </>
  );
};

export default SettingsDialog;
