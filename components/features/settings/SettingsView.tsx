import React, { useState } from 'react';
import { User, UserRole } from '../../../types';
import { PageHeader } from '../../ui';
import ProfileSettings from './ProfileSettings';
import AppConfiguration from './AppConfiguration';

interface SettingsViewProps {
  user: User;
}

const SettingsView: React.FC<SettingsViewProps> = ({ user }) => {
  const isStudent = user.role === UserRole.STUDENT;
  const [activeTab, setActiveTab] = useState<'profile' | 'config'>('profile');

  const handleUpdate = () => {
    window.location.reload();
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Configuración"
        subtitle={isStudent ? 'Gestiona tu perfil y acceso' : 'Gestiona tu perfil, paleta y preferencias'}
      />

      {!isStudent && (
        <div className="grid grid-cols-2 sm:inline-flex p-1 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-2 px-5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            Perfil
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            className={`py-2 px-5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'config'
                ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            Preferencias
          </button>
        </div>
      )}

      <div>
        {isStudent || activeTab === 'profile' ? (
          <ProfileSettings user={user} onProfileUpdate={handleUpdate} />
        ) : (
          <AppConfiguration user={user} onConfigUpdate={handleUpdate} />
        )}
      </div>
    </div>
  );
};

export default SettingsView;
