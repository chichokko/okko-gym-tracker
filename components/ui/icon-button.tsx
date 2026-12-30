import React from 'react';

export const IconButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  children,
  className,
  ...props
}) => (
  <button
    className={`min-w-[40px] min-h-[40px] p-2 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${className || ''}`}
    {...props}
  >
    {children}
  </button>
);