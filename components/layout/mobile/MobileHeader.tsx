import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Sun, Moon } from 'lucide-react';
import { Logo } from '../shared/Logo';

interface MobileHeaderProps {
  isDarkMode: boolean;
  toggleTheme: () => void;
  onMenuOpen: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  isDarkMode,
  toggleTheme,
  onMenuOpen
}) => {
  const navigate = useNavigate();

  return (
  <header className="lg:hidden h-[52px] bg-[var(--surface)] border-b border-[var(--border)] px-3 sticky top-0 z-40 flex items-center justify-between transition-colors duration-200">
    <button
      type="button"
      onClick={() => navigate('/')}
      aria-label="Ir al inicio"
      className="flex items-center min-h-[44px] px-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] active:scale-[0.98] transition-transform cursor-pointer"
    >
      <Logo variant="horizontal" className="w-24" />
    </button>
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        className="w-11 h-11 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors active:scale-95"
      >
        {isDarkMode ? <Sun size={19} strokeWidth={1.75} /> : <Moon size={19} strokeWidth={1.75} />}
      </button>
      <button
        type="button"
        onClick={onMenuOpen}
        aria-label="Abrir menú"
        className="w-11 h-11 rounded-lg flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors active:scale-95"
      >
        <Menu size={21} strokeWidth={1.9} />
      </button>
    </div>
  </header>
  );
};
