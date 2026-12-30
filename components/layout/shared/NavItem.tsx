import React from 'react';
import { LucideIcon } from 'lucide-react';

interface NavItemProps {
  label: string;
  icon: LucideIcon;
  isActive: boolean;
  onClick: () => void;
  variant?: 'sidebar' | 'bottom';
}

export const NavItem: React.FC<NavItemProps> = ({
  label,
  icon: Icon,
  isActive,
  onClick,
  variant = 'sidebar'
}) => {
  if (variant === 'bottom') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] w-full transition-colors active:scale-95 ${
          isActive
            ? 'text-[var(--accent)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        {isActive && (
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[var(--accent)]" />
        )}
        <Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} />
        <span className="text-[10px] sm:text-[11px] leading-none font-medium tracking-tight whitespace-nowrap shrink-0 px-0.5">
          {label}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={`group flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg transition-colors w-full text-sm whitespace-nowrap shrink-0 cursor-pointer ${
        isActive
          ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] font-medium'
      }`}
    >
      <Icon
        size={18}
        strokeWidth={isActive ? 2.1 : 1.75}
        className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'}
      />
      <span className="truncate">{label}</span>
    </button>
  );
};
