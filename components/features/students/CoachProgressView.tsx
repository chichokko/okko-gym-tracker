import React, { useState, useMemo } from 'react';
import { User } from '../../../types';
import { EmptyState, Card } from '../../ui';
import { Users, LayoutDashboard, History } from 'lucide-react';
import { useGymData } from '../../../context/GymContext';
import StudentDashboard from './StudentDashboard';
import SessionHistory from '../sessions/SessionHistory';
import { PersonPicker, PersonPickerOption } from './PersonPicker';

interface CoachProgressViewProps {
  user: User;
}

const CoachProgressView: React.FC<CoachProgressViewProps> = ({ user }) => {
  const { students, isLoading } = useGymData();
  const [selected, setSelected] = useState<User>(user);
  const [viewMode, setViewMode] = useState<'dashboard' | 'historial'>('dashboard');

  const options = useMemo(() => {
    const seenIds = new Set<string>([user.id]);
    return [
      user,
      ...students.filter(s => {
        if (seenIds.has(s.id)) return false;
        seenIds.add(s.id);
        return true;
      })
    ];
  }, [user, students]);

  const pickerOptions: PersonPickerOption[] = useMemo(
    () =>
      options.map(option => {
        const isSelf = option.id === user.id;
        return {
          id: option.id,
          label: isSelf ? 'Yo' : (`${option.firstName || ''} ${option.lastName || ''}`.trim() || option.name),
          subtitle: isSelf ? 'Tu propio progreso' : option.email,
          badge: isSelf ? 'Yo' : (option.firstName?.[0] || option.name?.[0] || 'A').toUpperCase(),
          isHighlighted: isSelf,
          searchText: isSelf ? `yo ${option.name}` : `${option.firstName || ''} ${option.lastName || ''} ${option.name}`
        };
      }),
    [options, user]
  );

  const handleSelectPerson = (id: string) => {
    const found = options.find(opt => opt.id === id);
    if (found) setSelected(found);
  };

  if (!isLoading && students.length === 0) {
    return (
      <div className="space-y-6">
        <EmptyState
          icon={Users}
          message="Aún no tienes alumnos vinculados. Vincula alumnos desde la pestaña Alumnos para ver su progreso."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Selector & View Switcher */}
      <Card className="p-3.5 sm:p-4 sticky top-0 z-20 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <PersonPicker
          options={pickerOptions}
          value={selected.id}
          onChange={handleSelectPerson}
          title="Seleccionar persona"
          ariaLabel="Seleccionar persona"
          className="w-full sm:max-w-xs"
        />

        <div className="grid grid-cols-2 sm:inline-flex bg-[var(--surface-subtle)] border border-[var(--border)] p-1 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('dashboard')}
            className={`flex items-center justify-center gap-2 px-4 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'dashboard'
                ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            <LayoutDashboard size={14} /> Dashboard
          </button>
          <button
            type="button"
            onClick={() => setViewMode('historial')}
            className={`flex items-center justify-center gap-2 px-4 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'historial'
                ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            <History size={14} /> Historial
          </button>
        </div>
      </Card>

      {viewMode === 'dashboard' ? (
        <StudentDashboard user={selected} key={selected.id} />
      ) : (
        <SessionHistory studentId={selected.id} key={selected.id} />
      )}
    </div>
  );
};

export default CoachProgressView;
