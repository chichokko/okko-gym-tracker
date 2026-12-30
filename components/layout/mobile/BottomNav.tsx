import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';
import { NavItem } from '../shared/NavItem';

interface BottomNavItem {
  label: string;
  icon: any;
  path: string;
}

interface BottomNavProps {
  items: BottomNavItem[];
  onMoreClick: () => void;
  isMoreOpen?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({ items, onMoreClick, isMoreOpen = false }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const visibleItems = items.slice(0, 3);

  return (
    <nav
      aria-label="Navegación rápida"
      className="lg:hidden fixed bottom-0 left-0 right-0 bg-[var(--surface)] border-t border-[var(--border)] pb-safe z-40 transition-colors duration-200"
    >
      <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
        {visibleItems.map((item) => (
          <NavItem
            key={item.path}
            label={item.label}
            icon={item.icon}
            isActive={!isMoreOpen && location.pathname === item.path}
            onClick={() => navigate(item.path)}
            variant="bottom"
          />
        ))}
        <button
          type="button"
          onClick={onMoreClick}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] w-full transition-colors active:scale-95 ${
            isMoreOpen
              ? 'text-[var(--accent)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
          aria-label="Más opciones"
        >
          {isMoreOpen && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[var(--accent)]" />
          )}
          <MoreHorizontal size={20} strokeWidth={isMoreOpen ? 2.25 : 1.75} />
          <span className="text-[10px] sm:text-[11px] leading-none font-medium tracking-tight whitespace-nowrap">
            Más
          </span>
        </button>
      </div>
    </nav>
  );
};
