import React from 'react';

interface PanelSectionHeaderProps {
  title: string;
}

const PanelSectionHeader: React.FC<PanelSectionHeaderProps> = ({ title }) => (
  <div className="flex items-center mb-2">
    <div className="w-1 h-3 bg-sky-500 rounded-full mr-2"></div>
    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">{title}</h3>
  </div>
);

export default PanelSectionHeader;
