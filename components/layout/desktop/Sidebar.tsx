import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sun, Moon, LogOut } from 'lucide-react';
import { User, UserRole } from '../../../types';
import { NavItem } from '../shared/NavItem';
import { Logo } from '../shared/Logo';
import { PWAInstallButton } from '../../ui/PWAInstallButton';

interface SidebarProps {
  user: User;
  navItems: Array<{ label: string; icon: any; path: string }>;
  onLogout: () => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  user,
  navItems,
  onLogout,
  isDarkMode,
  toggleTheme
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  const initials = (user.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase())
    .join('');

  return (
    <aside className="hidden lg:flex flex-col w-[248px] shrink-0 bg-[var(--surface)] border-r border-[var(--border)] h-screen sticky top-0 z-20 transition-colors duration-200">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border)] shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md"
          aria-label="Ir al inicio"
        >
          <Logo variant="horizontal" className="w-28" />
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          title={isDarkMode ? 'Modo claro' : 'Modo oscuro'}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] border border-transparent hover:border-[var(--border)] transition-colors cursor-pointer"
        >
          {isDarkMode ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navegación principal">
        <div className="px-3 pb-2 font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
          Navegación
        </div>
        {navItems.map((item) => (
          <NavItem
            key={item.path}
            label={item.label}
            icon={item.icon}
            isActive={location.pathname === item.path}
            onClick={() => navigate(item.path)}
          />
        ))}
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-[var(--border)] space-y-2 shrink-0">
        <PWAInstallButton />
        <div className="flex items-center gap-3 px-2.5 py-2 rounded-lg">
          <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center overflow-hidden shrink-0">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-bold tracking-tight">{initials}</span>
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {user.name}
            </span>
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              {user.role === UserRole.COACH ? 'Entrenador' : 'Alumno'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] rounded-lg w-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut size={16} strokeWidth={1.75} />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
};
