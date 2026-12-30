import React from 'react';
import { createPortal } from 'react-dom';

interface FloatingActionButtonProps {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  className?: string;
  hideOnDesktop?: boolean;
  variant?: 'primary' | 'subtle';
}

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  onClick,
  icon,
  label,
  className = '',
  hideOnDesktop = true,
  variant = 'primary',
}) => {
  const variants = {
    primary:
      'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] border border-transparent shadow-md shadow-black/15',
    subtle:
      'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] shadow-sm',
  };

  const button = (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom)+1rem)] right-5 lg:bottom-8 lg:right-8 z-40 h-13 w-13 rounded-xl flex items-center justify-center transition-[background-color,border-color,transform] duration-150 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)] cursor-pointer ${variants[variant]} ${hideOnDesktop ? 'md:hidden' : ''} ${className}`}
    >
      {icon}
    </button>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(button, document.body);
};
