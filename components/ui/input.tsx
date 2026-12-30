import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input: React.FC<InputProps> = ({ label, className, ...props }) => {
  const hasPaddingX = /(^|\s)px-/.test(className || '');
  const hasTextSize = /(^|\s)text-(xs|sm|base|lg|xl)/.test(className || '');

  return (
    <div className="flex flex-col gap-1.5 w-full min-w-0">
      {label && (
        <label className="text-xs font-medium text-[var(--text-secondary)] tracking-wide">
          {label}
        </label>
      )}
      <input
        className={`h-11 w-full min-w-0 ${hasPaddingX ? '' : 'px-3 sm:px-3.5 '}${hasTextSize ? '' : 'text-sm '}rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] outline-none transition-all duration-150 ${className || ''}`}
        {...props}
      />
    </div>
  );
};