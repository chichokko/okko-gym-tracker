import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  color?: string;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
  className?: string;
}

const TONE_MAP = {
  neutral: 'text-[var(--text-secondary)] bg-[var(--surface-subtle)] border-[var(--border)]',
  accent: 'text-[var(--accent)] bg-[var(--accent-soft)] border-[var(--accent-border)]',
  success: 'text-[var(--success)] bg-[var(--success-soft)] border-[var(--success)]/25',
  warning: 'text-[var(--warning)] bg-[var(--warning-soft)] border-[var(--warning)]/25',
  danger: 'text-[var(--danger)] bg-[var(--danger-soft)] border-[var(--danger)]/25',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  color,
  tone = 'neutral',
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-tight whitespace-nowrap ${
      color || TONE_MAP[tone]
    } ${className}`}
  >
    {children}
  </span>
);