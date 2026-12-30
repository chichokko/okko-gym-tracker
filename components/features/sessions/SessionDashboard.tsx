import React from 'react';
import { motion } from 'motion/react';
import { Card, Button, PageHeader, EmptyState, LoadingOverlay, PaginationBar, FloatingActionButton } from '../../ui';
import { Plus, Users, ArrowUpRight, Trash2 } from 'lucide-react';
import { ActiveSession } from './types';
import { usePagination } from '../../../hooks/usePagination';

const PAGE_SIZE = 6;

interface SessionDashboardProps {
  activeSessions: ActiveSession[];
  isLoading: boolean;
  loadProgress?: number;
  highlightedSessionId?: string | null;
  onStartNew: () => void;
  onSelectSession: (sessionId: string) => void;
  onDiscardSession: (sessionId: string) => void;
}

const SessionDashboard: React.FC<SessionDashboardProps> = ({
  activeSessions,
  isLoading,
  loadProgress,
  highlightedSessionId,
  onStartNew,
  onSelectSession,
  onDiscardSession,
}) => {
  const {
    paginatedData: paginatedSessions,
    currentPage,
    totalPages,
    startEntry,
    endEntry,
    setCurrentPage,
    totalEntries
  } = usePagination<ActiveSession>(activeSessions, PAGE_SIZE);

  if (isLoading) {
    return <LoadingOverlay message="Cargando sesiones..." progress={loadProgress} variant="circle" />;
  }

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Sala de Musculación"
        subtitle={`${activeSessions.length} ${activeSessions.length === 1 ? 'alumno entrenando ahora' : 'alumnos entrenando ahora'}`}
        action={
          <Button onClick={onStartNew} className="hidden md:inline-flex">
            <Plus size={18} /> Iniciar sesión
          </Button>
        }
      />

      {activeSessions.length === 0 ? (
        <EmptyState
          icon={Users}
          message="No hay alumnos entrenando en este momento."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {paginatedSessions.map(session => {
            const totalSets = session.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
            const setsStarted = session.exercises
              .flatMap(e => e.sets)
              .filter(s => s.weight > 0 || s.reps > 0).length;
            const progressPct = totalSets > 0 ? Math.round((setsStarted / totalSets) * 100) : 0;
            const isHighlighted = highlightedSessionId === session.internalId;

            const initials = (session.student.name || 'A')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map(p => p[0]?.toUpperCase())
              .join('');

            return (
              <motion.div
                key={session.internalId}
                layout="position"
                initial={isHighlighted ? { opacity: 0, y: 12, scale: 0.97 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={
                  isHighlighted
                    ? { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }
                    : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
                }
              >
                <Card
                  className={`p-5 flex flex-col justify-between h-full transition-colors cursor-pointer hover:border-[var(--border-strong)] ${
                    isHighlighted ? 'ring-2 ring-[var(--accent)] border-[var(--accent)]' : ''
                  }`}
                  onClick={() => onSelectSession(session.internalId)}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center font-bold text-xs shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-base text-[var(--text-primary)] leading-tight truncate">
                            {session.student.name}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                            {session.routineName}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight size={17} className="text-[var(--text-muted)] shrink-0 mt-0.5" />
                    </div>

                    {/* Progress bar + unboxed metadata */}
                    <div className="mt-5 space-y-2">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-[var(--text-secondary)]">
                          <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                            {session.exercises.length}
                          </span>{' '}
                          {session.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
                          {' · '}
                          <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                            {setsStarted}/{totalSets}
                          </span>{' '}
                          series
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-[var(--accent)]">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--success)]">
                      En curso
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDiscardSession(session.internalId);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                      Cancelar
                    </button>
                  </div>
                </Card>
              </motion.div>
            );
          })}

          <div className="md:col-span-2 xl:col-span-3">
            <PaginationBar
              currentPage={currentPage}
              totalPages={totalPages}
              startEntry={startEntry}
              endEntry={endEntry}
              totalEntries={totalEntries}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      )}

      <FloatingActionButton
        onClick={onStartNew}
        icon={<Plus size={22} />}
        label="Iniciar sesión"
      />
    </div>
  );
};

export default SessionDashboard;
