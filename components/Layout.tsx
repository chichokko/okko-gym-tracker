import React, { useState } from 'react';
import { UserRole, User } from '../types';
import {
  Home,
  PlayCircle,
  Users,
  Dumbbell,
  ClipboardList,
  Activity,
  History,
  Settings
} from 'lucide-react';
import { Sidebar, MobileHeader, MobileMenu, BottomNav } from './layout/index';
import { OfflineIndicator } from './ui/OfflineIndicator';

interface LayoutProps {
  children: React.ReactNode;
  user: User;
  onLogout: () => void;
  isDarkMode: boolean;
  toggleTheme: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout, isDarkMode, toggleTheme }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isCoach = user.role === UserRole.COACH;

  const allNavItems = isCoach
    ? [
        { label: 'Inicio', icon: Home, path: '/' },
        { label: 'Sesión Actual', icon: PlayCircle, path: '/logger' },
        { label: 'Alumnos', icon: Users, path: '/alumnos' },
        { label: 'Planificación', icon: ClipboardList, path: '/planificacion' },
        { label: 'Ejercicios', icon: Dumbbell, path: '/ejercicios' },
        { label: 'Progresos', icon: Activity, path: '/progresos' },
        { label: 'Configuración', icon: Settings, path: '/configuracion' },
      ]
    : [
        { label: 'Inicio', icon: Home, path: '/' },
        { label: 'Mi Progreso', icon: Activity, path: '/progreso' },
        { label: 'Historial', icon: History, path: '/historial' },
        { label: 'Planificación', icon: ClipboardList, path: '/planificacion' },
        { label: 'Configuración', icon: Settings, path: '/configuracion' },
      ];

  const bottomNavItems = isCoach
    ? [
        { label: 'Inicio', icon: Home, path: '/' },
        { label: 'Sesión', icon: PlayCircle, path: '/logger' },
        { label: 'Progresos', icon: Activity, path: '/progresos' },
      ]
    : [
        { label: 'Inicio', icon: Home, path: '/' },
        { label: 'Progreso', icon: Activity, path: '/progreso' },
        { label: 'Planificación', icon: ClipboardList, path: '/planificacion' },
      ];

  return (
    <div className="min-h-screen bg-[var(--canvas)] flex flex-col lg:flex-row font-sans text-[var(--text-primary)] transition-colors duration-200">
      <Sidebar
        user={user}
        navItems={allNavItems}
        onLogout={onLogout}
        isDarkMode={isDarkMode}
        toggleTheme={toggleTheme}
      />

      <MobileHeader
        isDarkMode={isDarkMode}
        toggleTheme={toggleTheme}
        onMenuOpen={() => setIsMobileMenuOpen(true)}
      />

      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        navItems={allNavItems}
        user={user}
        onLogout={onLogout}
      />

      <main className="flex-1 px-4 py-5 sm:px-6 lg:px-10 lg:py-8 overflow-y-auto min-h-[calc(100vh-52px)] lg:min-h-screen pb-28 lg:pb-10">
        <div className="max-w-7xl mx-auto w-full">
          <OfflineIndicator />
          {children}
        </div>
      </main>

      <BottomNav
        items={bottomNavItems}
        onMoreClick={() => setIsMobileMenuOpen(true)}
        isMoreOpen={isMobileMenuOpen}
      />
    </div>
  );
};

export default Layout;