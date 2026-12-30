import React, { useState, useEffect, useMemo } from 'react';
import { Card, Button, IconButton, EmptyState, LoadingSpinner, Modal } from '../../ui';
import { Plus, Check, ArrowLeft, Users, History, Dumbbell, Eye, Calendar } from 'lucide-react';
import { useGymData } from '../../../context/GymContext';
import * as DataService from '../../../services/dataService';
import type { RecentSession } from '../../../services/dataService';
import { Routine } from '../../../types';
import { PersonPicker, PersonPickerOption } from '../students/PersonPicker';

interface SessionSetupWizardProps {
  isLoading: boolean;
  onBack: () => void;
  onStart: (studentId: string, routineId: string, previousSession?: RecentSession) => void;
}

const formatSessionDate = (date: Date) =>
  new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(date));

const SessionSetupWizard: React.FC<SessionSetupWizardProps> = ({
  isLoading,
  onBack,
  onStart,
}) => {
  const { students } = useGymData();
  const [studentId, setStudentId] = useState('');
  const [routineId, setRoutineId] = useState('');
  const [sourceTab, setSourceTab] = useState<'PLAN' | 'HISTORY'>('PLAN');
  const [planRoutines, setPlanRoutines] = useState<Routine[]>([]);
  const [recentSessions, setRecentSessions] = useState<RecentSession[]>([]);
  const [loadingRoutines, setLoadingRoutines] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [selectedSession, setSelectedSession] = useState<RecentSession | null>(null);
  const [previewSession, setPreviewSession] = useState<RecentSession | null>(null);

  const studentPickerOptions: PersonPickerOption[] = useMemo(() => {
    const seen = new Set<string>();
    const items: PersonPickerOption[] = [
      {
        id: '',
        label: 'Seleccionar alumno...',
        subtitle: 'Elige con quién vas a entrenar',
        icon: <Users size={15} />,
        searchText: ''
      }
    ];
    for (const s of students) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      const fullName = `${s.firstName || ''} ${s.lastName || ''}`.trim() || s.name;
      items.push({
        id: s.id,
        label: fullName,
        subtitle: s.email,
        badge: (s.firstName?.[0] || s.name?.[0] || 'A').toUpperCase(),
        searchText: `${s.firstName || ''} ${s.lastName || ''} ${s.name}`
      });
    }
    return items;
  }, [students]);

  useEffect(() => {
    setRoutineId('');
    setSelectedSession(null);
    setPreviewSession(null);
    setSourceTab('PLAN');

    if (!studentId) {
      setPlanRoutines([]);
      setRecentSessions([]);
      return;
    }

    let cancelled = false;
    setLoadingRoutines(true);
    setLoadingSessions(true);

    DataService.getActivePlanificacionRoutines(studentId)
      .then(routines => {
        if (!cancelled) setPlanRoutines(routines);
      })
      .catch(() => {
        if (!cancelled) setPlanRoutines([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingRoutines(false);
      });

    DataService.getRecentCompletedSessions(studentId)
      .then(sessions => {
        if (!cancelled) setRecentSessions(sessions);
      })
      .catch(() => {
        if (!cancelled) setRecentSessions([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSessions(false);
      });

    return () => {
      cancelled = true;
    };
  }, [studentId]);

  const handleStart = () => {
    if (!studentId) return;

    if (sourceTab === 'HISTORY') {
      if (selectedSession) {
        onStart(studentId, '', selectedSession);
      }
      return;
    }

    onStart(studentId, routineId);
  };

  const canStart = !!studentId && (sourceTab === 'PLAN' || !!selectedSession);

  const selectRecentSession = (session: RecentSession) => {
    setSelectedSession(session);
    setRoutineId('');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      <div className="flex items-center gap-3">
        <IconButton onClick={onBack} aria-label="Volver">
          <ArrowLeft size={20} />
        </IconButton>
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight leading-tight">
            Nuevo entrenamiento
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Elige al alumno y la base de la sesión.
          </p>
        </div>
      </div>

      <Card className="p-5 sm:p-6 space-y-6">
        {/* Step 1: Select Student */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              1. Alumno
            </label>
            {students.length > 0 && (
              <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                {students.length} disponibles
              </span>
            )}
          </div>
          {students.length === 0 ? (
            <EmptyState icon={Users} message="No hay alumnos registrados." />
          ) : (
            <PersonPicker
              options={studentPickerOptions}
              value={studentId}
              onChange={setStudentId}
              title="Seleccionar alumno"
              ariaLabel="Seleccionar alumno"
            />
          )}
        </section>

        {/* Step 2: Select session source */}
        {studentId && (
          <section className="space-y-3 pt-4 border-t border-[var(--border)]">
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] block">
              2. Base del entrenamiento
            </label>

            <div className="grid grid-cols-2 gap-1 bg-[var(--surface-subtle)] border border-[var(--border)] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setSourceTab('PLAN')}
                className={`flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  sourceTab === 'PLAN'
                    ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <Dumbbell size={14} /> Planificación activa
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('HISTORY')}
                className={`flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  sourceTab === 'HISTORY'
                    ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <History size={14} /> Últimas sesiones
              </button>
            </div>

            {sourceTab === 'PLAN' ? (
              loadingRoutines ? (
                <div className="flex justify-center py-6"><LoadingSpinner size="sm" /></div>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRoutineId('');
                      setSelectedSession(null);
                    }}
                    className={`w-full p-3.5 min-h-[48px] rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      routineId === ''
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <Plus size={18} className={routineId === '' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'} />
                    <div>
                      <div className="font-semibold text-sm text-[var(--text-primary)]">Rutina libre</div>
                      <div className="text-xs text-[var(--text-secondary)]">Añade ejercicios sobre la marcha</div>
                    </div>
                    {routineId === '' && <Check size={16} className="ml-auto text-[var(--accent)] shrink-0" />}
                  </button>

                  {planRoutines.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] text-center py-3">
                      No hay planificación activa con rutinas para este alumno.
                    </p>
                  ) : (
                    planRoutines.map(r => {
                      const selected = routineId === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setRoutineId(r.id);
                            setSelectedSession(null);
                          }}
                          className={`w-full p-3.5 min-h-[48px] rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            selected
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[var(--text-primary)] truncate">{r.name}</div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              <span className="font-mono tabular-nums">{r.exercises.length}</span> ejercicios
                            </div>
                          </div>
                          {selected && <Check size={16} className="text-[var(--accent)] shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )
            ) : loadingSessions ? (
              <div className="flex justify-center py-6"><LoadingSpinner size="sm" /></div>
            ) : recentSessions.length === 0 ? (
              <EmptyState
                icon={History}
                message="No hay sesiones finalizadas para este alumno."
              />
            ) : (
              <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto pr-0.5">
                {recentSessions.map(session => {
                  const selected = selectedSession?.id === session.id;
                  return (
                    <div
                      key={session.id}
                      onClick={() => selectRecentSession(session)}
                      className={`p-3.5 rounded-xl border cursor-pointer flex items-center gap-3 transition-colors ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                        <Calendar size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm text-[var(--text-primary)]">
                          {formatSessionDate(session.date)}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] font-mono tabular-nums mt-0.5">
                          {session.exerciseCount} ej. · {session.totalSets} ser. · {session.totalVolume.toLocaleString('es-CL')} kg
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                          {session.exercises.map(ex => ex.exercise.name).join(' · ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        title="Vista previa"
                        aria-label="Vista previa de la sesión"
                        onClick={(event) => {
                          event.stopPropagation();
                          setPreviewSession(session);
                        }}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface)] transition-colors shrink-0 cursor-pointer"
                      >
                        <Eye size={16} />
                      </button>
                      {selected && <Check size={16} className="text-[var(--accent)] shrink-0" />}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {sourceTab === 'HISTORY' && selectedSession && (
          <p className="text-xs text-[var(--text-secondary)] text-center pt-1">
            Se precargarán <span className="font-mono tabular-nums font-semibold">{selectedSession.exerciseCount}</span> ejercicios en el mismo orden, con{' '}
            <span className="font-mono tabular-nums font-semibold">{selectedSession.totalSets}</span> series vacías.
          </p>
        )}

        <Button fullWidth disabled={!canStart || isLoading} onClick={handleStart}>
          {isLoading ? (
            <>
              <LoadingSpinner size="sm" /> Creando...
            </>
          ) : sourceTab === 'HISTORY' ? (
            'Comenzar desde esta sesión'
          ) : (
            'Comenzar sesión'
          )}
        </Button>
      </Card>

      <Modal
        isOpen={!!previewSession}
        onClose={() => setPreviewSession(null)}
        title={previewSession ? `Sesión del ${formatSessionDate(previewSession.date)}` : 'Vista previa'}
        size="lg"
      >
        {previewSession && (
          <div className="space-y-5">
            {/* Unboxed summary row (single elevation) */}
            <div className="grid grid-cols-3 divide-x divide-[var(--border)] bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl py-3.5">
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                  {previewSession.exerciseCount}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">Ejercicios</div>
              </div>
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                  {previewSession.totalSets}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">Series</div>
              </div>
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--accent)]">
                  {previewSession.totalVolume.toLocaleString('es-CL')}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">Kg totales</div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-xs text-[var(--text-muted)] uppercase tracking-[0.08em]">
                Detalle por ejercicio
              </h4>
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl overflow-hidden">
                {previewSession.exercises.map((exercise, idx) => (
                  <div key={`${exercise.id}-${idx}`} className="p-3.5 bg-[var(--surface)]">
                    <div className="flex items-baseline justify-between mb-2 gap-3">
                      <span className="font-semibold text-sm text-[var(--text-primary)]">
                        {exercise.exercise.name}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums shrink-0">
                        {exercise.sets.length} series
                      </span>
                    </div>
                    {exercise.sets.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">Sin series registradas.</p>
                    ) : (
                      <div className="space-y-1">
                        <div className="grid grid-cols-3 gap-2 text-[11px] text-[var(--text-muted)] uppercase tracking-wider">
                          <span>Serie</span>
                          <span>Peso × Reps</span>
                          <span className="text-right">RPE</span>
                        </div>
                        {exercise.sets.map((set, setIdx) => (
                          <div
                            key={set.id}
                            className="grid grid-cols-3 gap-2 text-sm py-1 border-t border-[var(--border)]/60 font-mono tabular-nums"
                          >
                            <span className="text-[var(--text-muted)]">{setIdx + 1}</span>
                            <span className="font-medium text-[var(--text-primary)]">
                              {set.weight} kg × {set.reps}
                            </span>
                            <span className="text-right text-[var(--text-secondary)]">
                              {set.rpe > 0 ? `@${set.rpe}` : '—'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <Button
              fullWidth
              onClick={() => {
                selectRecentSession(previewSession);
                setSourceTab('HISTORY');
                setPreviewSession(null);
              }}
            >
              <Check size={17} /> Usar esta sesión
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SessionSetupWizard;
