import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  message: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, message, action }) => (
  <div className="py-12 px-6 flex flex-col items-center justify-center text-center bg-[var(--surface)] border border-dashed border-[var(--border-strong)] rounded-xl">
    {Icon && (
      <div className="w-11 h-11 rounded-lg bg-[var(--surface-subtle)] text-[var(--text-muted)] flex items-center justify-center mb-3">
        <Icon size={22} strokeWidth={1.75} />
      </div>
    )}
    <p className="text-sm text-[var(--text-secondary)] max-w-sm">{message}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
