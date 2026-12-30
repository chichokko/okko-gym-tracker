import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { X, LogOut } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { User, UserRole } from '../../../types';
import { NavItem } from '../shared/NavItem';
import { PWAInstallButton } from '../../ui/PWAInstallButton';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: Array<{ label: string; icon: any; path: string }>;
  user?: User;
  onLogout: () => void;
}

export const MobileMenu: React.FC<MobileMenuProps> = ({
  isOpen,
  onClose,
  navItems,
  user,
  onLogout
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase())
    .join('');

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute inset-0 bg-[#0B1220]/55"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-0 h-full w-[min(300px,84vw)] bg-[var(--surface)] border-l border-[var(--border)] flex flex-col will-change-transform pb-safe"
            onClick={e => e.stopPropagation()}
            aria-label="Menú móvil"
          >
            <div className="h-[52px] px-4 flex items-center justify-between border-b border-[var(--border)] shrink-0">
              <span className="font-display text-base font-bold text-[var(--text-primary)] tracking-tight">
                Menú
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar menú"
                className="w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <X size={20} strokeWidth={2} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              <div className="px-3 pb-2 font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Navegación
              </div>
              {navItems.map((item) => (
                <NavItem
                  key={item.path}
                  label={item.label}
                  icon={item.icon}
                  isActive={location.pathname === item.path}
                  onClick={() => {
                    navigate(item.path);
                    onClose();
                  }}
                />
              ))}
            </nav>

            <div className="p-3 border-t border-[var(--border)] space-y-2 shrink-0">
              <PWAInstallButton onAction={onClose} />
              {user && (
                <div className="flex items-center gap-3 px-2.5 py-2">
                  <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center overflow-hidden shrink-0">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs font-bold">{initials}</span>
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
              )}
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-2.5 px-3 py-3 text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] rounded-lg w-full transition-colors min-h-[44px]"
              >
                <LogOut size={18} strokeWidth={1.75} />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
