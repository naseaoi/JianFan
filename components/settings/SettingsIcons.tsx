import React from 'react';
import { Minus, Monitor, Moon, Plus, Sun } from 'lucide-react';

export const SunIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <Sun className={className} aria-hidden="true" />
);

export const MoonIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <Moon className={className} aria-hidden="true" />
);

export const SystemIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <Monitor className={className} aria-hidden="true" />
);

export const MinusIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <Minus className={className} aria-hidden="true" />
);

export const PlusIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <Plus className={className} aria-hidden="true" />
);
