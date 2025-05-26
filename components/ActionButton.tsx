
import React from 'react';

interface ActionButtonProps {
  onClick: () => void;
  label: string;
  colorScheme?: 'blue' | 'red' | 'green' | 'gray' | 'theme';
  fullWidth?: boolean;
  className?: string;
  disabled?: boolean;
}

const ActionButton: React.FC<ActionButtonProps> = ({ onClick, label, colorScheme = 'gray', fullWidth = false, className = '', disabled = false }) => {
  const baseStyle = `
    px-5 py-2.5 rounded-md font-semibold text-sm shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-slate-900
    transition-opacity transition-transform transition-shadow duration-150 ease-in-out 
    transition-colors duration-300 ease-in-out
    active:transform active:translate-y-px active:shadow-sm disabled:opacity-60 disabled:cursor-not-allowed
  `;

  let colorClasses = '';
  switch (colorScheme) {
    case 'blue': // Sky
      colorClasses = 'bg-sky-300 hover:bg-sky-400 dark:bg-sky-800 dark:hover:bg-sky-700 text-sky-900 dark:text-sky-200 focus:ring-sky-400 dark:focus:ring-sky-600';
      break;
    case 'red': // Rose
      colorClasses = 'bg-rose-300 hover:bg-rose-400 dark:bg-rose-800 dark:hover:bg-rose-700 text-rose-900 dark:text-rose-200 focus:ring-rose-400 dark:focus:ring-rose-600';
      break;
    case 'green': // Emerald
      colorClasses = 'bg-emerald-300 hover:bg-emerald-400 dark:bg-emerald-800 dark:hover:bg-emerald-700 text-emerald-900 dark:text-emerald-200 focus:ring-emerald-400 dark:focus:ring-emerald-600';
      break;
    case 'theme': // Indigo - This scheme might be deprecated if button is removed
      colorClasses = 'bg-indigo-300 hover:bg-indigo-400 dark:bg-indigo-800 dark:hover:bg-indigo-700 text-indigo-900 dark:text-indigo-200 focus:ring-indigo-400 dark:focus:ring-indigo-600';
      break;
    case 'gray': // Slate
    default:
      colorClasses = 'bg-slate-300 hover:bg-slate-400 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-200 focus:ring-slate-400 dark:focus:ring-slate-600';
      break;
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyle} ${colorClasses} ${fullWidth ? 'w-full' : 'min-w-[120px]'} ${className}`}
      aria-label={label}
    >
      {label}
    </button>
  );
};

export default ActionButton;
