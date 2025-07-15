import React from 'react';

interface ActionButtonProps {
  onClick: () => void;
  label: string;
  colorScheme?: 'blue' | 'red' | 'green' | 'gray' | 'theme';
  fullWidth?: boolean;
  className?: string;
  disabled?: boolean;
  title?: string; 
}

const ActionButton: React.FC<ActionButtonProps> = ({ onClick, label, colorScheme = 'gray', fullWidth = false, className = '', disabled = false, title }) => {
  const baseStyle = `
    px-5 h-[42px] flex items-center justify-center rounded-md font-semibold text-sm shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-neutral-900
    transition-opacity transition-transform transition-shadow duration-150 ease-in-out 
    transition-colors duration-300 ease-in-out
    hover:scale-[1.05]
    active:transform active:translate-y-px active:shadow-sm disabled:opacity-60 disabled:cursor-not-allowed
  `;

  let colorClasses = '';
  switch (colorScheme) {
    case 'blue': // Sky
      colorClasses = 'bg-sky-300 hover:bg-sky-400 dark:bg-sky-400 dark:hover:bg-sky-300 text-sky-900 dark:text-sky-900 focus:ring-sky-400 dark:focus:ring-sky-500';
      break;
    case 'red': // Rose
      colorClasses = 'bg-rose-300 hover:bg-rose-400 dark:bg-rose-400 dark:hover:bg-rose-300 text-rose-900 dark:text-rose-900 focus:ring-rose-400 dark:focus:ring-rose-500';
      break;
    case 'green': // Emerald
      colorClasses = 'bg-emerald-300 hover:bg-emerald-400 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-emerald-900 dark:text-emerald-900 focus:ring-emerald-400 dark:focus:ring-emerald-500';
      break;
    case 'theme': // Indigo
      colorClasses = 'bg-indigo-300 hover:bg-indigo-400 dark:bg-indigo-400 dark:hover:bg-indigo-300 text-indigo-900 dark:text-indigo-900 focus:ring-indigo-400 dark:focus:ring-indigo-500';
      break;
    case 'gray': // Neutral
    default:
      colorClasses = 'bg-gray-300 hover:bg-gray-400 dark:bg-neutral-500 dark:hover:bg-neutral-400 text-gray-900 dark:text-neutral-100 focus:ring-gray-400 dark:focus:ring-neutral-400';
      break;
  }

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyle} ${colorClasses} ${fullWidth ? 'w-full' : 'min-w-[120px]'} ${className}`}
      aria-label={label}
      title={title || label}
    >
      {label}
    </button>
  );
};

export default ActionButton;