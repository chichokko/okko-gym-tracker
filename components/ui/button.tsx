import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  className,
  fullWidth = false,
  ...props
}) => {
  const sizes = {
    sm: 'h-9 px-3.5 text-xs rounded-lg',
    md: 'h-11 px-5 text-sm rounded-lg',
    lg: 'h-12 px-6 text-base rounded-lg',
  };

  const hasHidden = /(^|\s)hidden(\s|$)/.test(className || '');
  const baseStyles = `${
    hasHidden ? '' : 'inline-flex '
  }font-semibold whitespace-nowrap shrink-0 items-center justify-center gap-2 transition-all duration-150 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)] cursor-pointer`;

  const variants = {
    primary:
      'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] border border-transparent',
    secondary:
      'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]',
    danger:
      'bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/25 hover:bg-[var(--danger)] hover:text-white',
    success:
      'bg-[var(--success)] text-white border border-transparent hover:brightness-95',
    ghost:
      'bg-transparent text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]',
  };

  return (
    <button
      className={`${baseStyles} ${sizes[size]} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className || ''}`}
      {...props}
    >
      {children}
    </button>
  );
};