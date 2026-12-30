import React from 'react';

interface LabelProps {
  children: React.ReactNode;
  className?: string;
}

export const Label: React.FC<LabelProps> = ({ children, className }) => (
  <label className={`text-xs font-medium text-[var(--text-secondary)] tracking-wide ${className || ''}`}>
    {children}
  </label>
);