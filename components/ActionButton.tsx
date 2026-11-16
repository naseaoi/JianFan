import React from 'react';
import { motion } from 'framer-motion';
import { LoaderCircle, type LucideIcon } from 'lucide-react';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface ActionButtonProps {
  onClick: () => void;
  onMouseEnter?: () => void;
  onFocus?: () => void;
  label: string;
  icon?: LucideIcon;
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
  icon: Icon,
  colorScheme = 'gray',
  fullWidth = false,
  className = '',
  disabled = false,
  isBusy = false,
  title,
}) => {
  const buttonLabel = title || label;
  const baseStyle = `
    group relative px-3 h-9 inline-flex items-center justify-center gap-1.5 rounded-lg font-medium text-xs tracking-tight whitespace-nowrap
    border workbench-btn-sheen select-none
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-[#0D0F16]
    transition-colors duration-150
    disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none
  `;

  let colorClasses = '';
  let iconColorClasses = '';

  switch (colorScheme) {
    case 'blue':
      colorClasses = `
        bg-white dark:bg-[#151926]
        text-slate-800 dark:text-zinc-100
        border-slate-200/90 dark:border-indigo-400/20
        hover:bg-indigo-50/70 dark:hover:bg-indigo-500/[0.16]
        hover:border-indigo-300 dark:hover:border-indigo-400/45
        hover:text-indigo-700 dark:hover:text-indigo-200
        focus-visible:ring-indigo-400
      `;
      iconColorClasses =
        'text-indigo-500 dark:text-indigo-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300';
      break;
    case 'red':
      colorClasses = `
        bg-white dark:bg-[#151822]
        text-slate-700 dark:text-zinc-200
        border-slate-200/90 dark:border-white/[0.08]
        hover:bg-rose-50/80 dark:hover:bg-rose-500/[0.15]
        hover:border-rose-300/90 dark:hover:border-rose-400/40
        hover:text-rose-700 dark:hover:text-rose-200
        focus-visible:ring-rose-400
      `;
      iconColorClasses =
        'text-rose-500/80 dark:text-rose-400/80 group-hover:text-rose-600 dark:group-hover:text-rose-300';
      break;
    case 'green':
      colorClasses = `
        bg-white dark:bg-[#141A22]
        text-slate-800 dark:text-zinc-100
        border-slate-200/90 dark:border-emerald-400/20
        hover:bg-emerald-50/75 dark:hover:bg-emerald-500/[0.15]
        hover:border-emerald-300 dark:hover:border-emerald-400/40
        hover:text-emerald-700 dark:hover:text-emerald-200
        focus-visible:ring-emerald-400
      `;
      iconColorClasses =
        'text-emerald-600 dark:text-emerald-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-300';
      break;
    case 'theme':
      colorClasses = `
        bg-indigo-600 dark:bg-indigo-500
        text-white dark:text-white
        border-indigo-600 dark:border-indigo-400/60
        hover:bg-indigo-500 dark:hover:bg-indigo-400
        hover:border-indigo-500 dark:hover:border-indigo-300
        disabled:bg-slate-200/80 dark:disabled:bg-white/[0.07]
        disabled:text-slate-500 dark:disabled:text-zinc-400
        disabled:border-slate-200/80 dark:disabled:border-white/[0.07]
        focus-visible:ring-indigo-400
      `;
      iconColorClasses = 'text-white/90 group-disabled:text-slate-400 dark:group-disabled:text-zinc-500';
      break;
    case 'gray':
    default:
      colorClasses = `
        bg-white dark:bg-white/[0.05]
        text-slate-700 dark:text-zinc-200
        border-slate-200/85 dark:border-white/10
        hover:bg-slate-50 dark:hover:bg-white/[0.09]
        hover:border-slate-300 dark:hover:border-white/20
        focus-visible:ring-slate-400
      `;
      iconColorClasses = 'text-slate-400 dark:text-zinc-400';
      break;
  }

  return (
    <motion.button
      type="button"
      whileTap={!disabled ? { scale: 0.96 } : undefined}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onFocus={onFocus}
      disabled={disabled}
      aria-busy={isBusy || undefined}
      className={`${baseStyle} ${colorClasses} ${fullWidth ? 'w-full' : 'min-w-[72px]'} ${className}`}
      {...getButtonLabelProps(buttonLabel)}
    >
      {isBusy ? (
        <LoaderCircle className="h-3.5 w-3.5 flex-shrink-0 animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon className={`h-3.5 w-3.5 flex-shrink-0 transition-colors ${iconColorClasses}`} aria-hidden="true" />
      ) : null}
      <span>{label}</span>
    </motion.button>
  );
};

export default ActionButton;
