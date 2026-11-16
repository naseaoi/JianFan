import React from 'react';

interface PanelSectionHeaderProps {
  title: string;
  step?: string;
}

const PanelSectionHeader: React.FC<PanelSectionHeaderProps> = ({ title, step }) => (
  <div className="mb-2 flex items-center justify-between">
    <div className="flex items-center gap-1.5">
      {step ? (
        <span className="font-mono text-[10px] font-semibold tabular-nums text-indigo-500/80 dark:text-indigo-400/80">
          {step}
        </span>
      ) : (
        <span className="h-2 w-0.5 rounded-full bg-indigo-500 dark:bg-indigo-400" aria-hidden="true" />
      )}
      <h3 className="text-[11px] font-semibold tracking-tight text-slate-600 dark:text-zinc-300">{title}</h3>
    </div>
  </div>
);

export default PanelSectionHeader;
