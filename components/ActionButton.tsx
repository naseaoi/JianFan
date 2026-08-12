import React from 'react';
import { LoaderCircle } from 'lucide-react';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface ActionButtonProps {
  onClick: () => void;
  onMouseEnter?: () => void;
  onFocus?: () => void;
  label: string;
  colorScheme?: 'blue' | 'red' | 'green' | 'gray' | 'theme';
  fullWidth?: boolean;
  className?: string;
  disabled?: boolean;
  isBusy?: boolean;
  title?: string;
}

const ActionButton: React.FC<ActionButtonProps> = ({
  onClick,
  onMouseEnter,
  onFocus,
  label,
  colorScheme = 'gray',
  fullWidth = false,
  className = '',
  disabled = false,
  isBusy = false,
  title,
}) => {
  const buttonLabel = title || label;
  const baseStyle = `
    px-4 h-[42px] flex items-center justify-center rounded-xl font-medium text-sm
    border border-transparent
    focus:outline-none focus:ring-2 focus:ring-offset-1 dark:focus:ring-offset-neutral-900
    transition-all duration-200 ease-out
    hover:-translate-y-0.5 active:translate-y-0 active:scale-95
    disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:transform-none
    shadow-sm hover:shadow-md
  `;

  let colorClasses = '';
  switch (colorScheme) {
    case 'blue':
      colorClasses = `
        bg-sky-50 dark:bg-sky-900/30 
        text-sky-700 dark:text-sky-200 
        border-sky-100 dark:border-sky-800/50
        hover:bg-sky-100 dark:hover:bg-sky-900/50
        hover:border-sky-200 dark:hover:border-sky-700
        focus:ring-sky-400
      `;
      break;
    case 'red':
      colorClasses = `
        bg-rose-50 dark:bg-rose-900/30 
        text-rose-700 dark:text-rose-200 
        border-rose-100 dark:border-rose-800/50
        hover:bg-rose-100 dark:hover:bg-rose-900/50
        hover:border-rose-200 dark:hover:border-rose-700
        focus:ring-rose-400
      `;
      break;
    case 'green':
      colorClasses = `
        bg-emerald-50 dark:bg-emerald-900/30 
        text-emerald-700 dark:text-emerald-200 
        border-emerald-100 dark:border-emerald-800/50
        hover:bg-emerald-100 dark:hover:bg-emerald-900/50
        hover:border-emerald-200 dark:hover:border-emerald-700
        focus:ring-emerald-400
      `;
      break;
    case 'theme':
      colorClasses = `
        bg-indigo-50 dark:bg-indigo-900/30 
        text-indigo-700 dark:text-indigo-200 
        border-indigo-100 dark:border-indigo-800/50
        hover:bg-indigo-100 dark:hover:bg-indigo-900/50
        hover:border-indigo-200 dark:hover:border-indigo-700
        focus:ring-indigo-400
      `;
      break;
    case 'gray':
    default:
      colorClasses = `
        bg-white dark:bg-white/5
        text-gray-700 dark:text-gray-200
        border-gray-200 dark:border-white/10
        hover:bg-gray-50 dark:hover:bg-white/10
        hover:border-gray-300 dark:hover:border-white/20
        focus:ring-gray-400
      `;
      break;
  }

  return (
    <button
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onFocus={onFocus}
      disabled={disabled}
      aria-busy={isBusy || undefined}
      className={`${baseStyle} ${colorClasses} ${fullWidth ? 'w-full' : 'min-w-[100px]'} ${className}`}
      {...getButtonLabelProps(buttonLabel)}
    >
      {isBusy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {label}
    </button>
  );
};

export default ActionButton;
