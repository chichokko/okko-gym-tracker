import React, { useState, useEffect, useCallback } from 'react';
import { Exercise, SessionExercise, SetLog } from '../../../types';
import { Button, IconButton, ExercisePickerModal, Drawer, Modal, LoadingSpinner } from '../../ui';
import { Plus, ArrowLeft, PauseCircle, PlayCircle, RotateCcw, X, ClipboardClock, GripVertical, ArrowUp, ArrowDown, ChevronRight, CheckCircle2 } from 'lucide-react';
import { ActiveSession, formatTime, generateId } from './types';
import { getLastSessionExerciseLogs, PreviousExerciseLog } from '../../../services/dataService';
import { useConfirm } from '../../../hooks/useConfirm';
import { ConfirmDialog } from '../../ui/animations';
import confetti from 'canvas-confetti';

interface SessionFocusViewProps {
  session: ActiveSession;
  availableExercises: Exercise[];
  isLoading: boolean;
  onBack: () => void;
  onFinishSession: () => void;
  onUpdateSession: (updater: (s: ActiveSession) => ActiveSession) => void;
}

const SessionFocusView: React.FC<SessionFocusViewProps> = ({
  session,
  isLoading,
  onBack,
  onFinishSession,
  onUpdateSession,
}) => {
  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [previaOpen, setPreviaOpen] = useState(false);
  const [previaLoading, setPreviaLoading] = useState(false);
  const [previaData, setPreviaData] = useState<PreviousExerciseLog | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const finishConfirm = useConfirm();

  const handleFinishClick = useCallback(async () => {
    const ok = await finishConfirm.confirm({
      message: `¿Finalizar entrenamiento de ${session.student.name}?`,
      confirmLabel: 'Finalizar',
      variant: 'default'
    });
    if (!ok) return;
    confetti({
      particleCount: 55,
      spread: 65,
      origin: { y: 0.6 },
      disableForReducedMotion: true,
    });
    setTimeout(() => onFinishSession(), 350);
  }, [session.student.name, onFinishSession]);

  // Timer state
  const [globalTimer, setGlobalTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isTimerRunning) {
      interval = setInterval(() => setGlobalTimer(prev => prev + 1), 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning]);

  const toggleTimer = () => setIsTimerRunning(!isTimerRunning);
  const resetTimer = () => {
    setIsTimerRunning(false);
    setGlobalTimer(0);
  };

  const activeExercise = session.exercises.find(e => e.id === session.activeExerciseId);

  const openPrevia = useCallback(async () => {
    if (!activeExercise) return;
    setPreviaOpen(true);
    setPreviaLoading(true);
    setPreviaData(null);
    const data = await getLastSessionExerciseLogs(session.student.id, activeExercise.exercise.id);
    setPreviaData(data);
    setPreviaLoading(false);
  }, [activeExercise, session.student.id]);

  const handleDeleteExercise = (exId: string) => {
    onUpdateSession(s => ({
      ...s,
      exercises: s.exercises.filter(ex => ex.id !== exId),
      activeExerciseId:
        s.activeExerciseId === exId
          ? s.exercises.find(ex => ex.id !== exId)?.id || null
          : s.activeExerciseId
    }));
  };

  const handleMoveExercise = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0) return;

    onUpdateSession(s => {
      if (fromIdx >= s.exercises.length || toIdx >= s.exercises.length) return s;

      const exercises = [...s.exercises];
      const [moved] = exercises.splice(fromIdx, 1);
      exercises.splice(toIdx, 0, moved);
      return { ...s, exercises };
    });
  };

  const handleAddExercise = (exBase: Exercise) => {
    const newEx: SessionExercise = {
      id: generateId(),
      exercise: exBase,
      sets: []
    };
    onUpdateSession(s => ({
      ...s,
      exercises: [...s.exercises, newEx],
      activeExerciseId: newEx.id
    }));
    setDrawerOpen(true);
  };

  const handleAddSet = (weight = 0, reps = 0, rpe = 0) => {
    if (!activeExercise) return;
    const newSet: SetLog = {
      id: generateId(),
      weight,
      reps,
      rpe,
      completedAt: new Date()
    };
    onUpdateSession(s => ({
      ...s,
      exercises: s.exercises.map(ex =>
        ex.id === activeExercise.id ? { ...ex, sets: [...ex.sets, newSet] } : ex
      )
    }));
  };

  const handleUpdateSet = (setId: string, field: keyof SetLog, val: number) => {
    onUpdateSession(s => ({
      ...s,
      exercises: s.exercises.map(ex => ({
        ...ex,
        sets: ex.sets.map(set => (set.id === setId ? { ...set, [field]: val } : set))
      }))
    }));
  };

  const handleDeleteSet = (setId: string) => {
    if (!activeExercise) return;
    onUpdateSession(s => ({
      ...s,
      exercises: s.exercises.map(ex =>
        ex.id === activeExercise.id
          ? { ...ex, sets: ex.sets.filter(set => set.id !== setId) }
          : ex
      )
    }));
  };

  const setActiveExercise = (exId: string) => {
    onUpdateSession(s => ({ ...s, activeExerciseId: exId }));
  };

  const totalSets = session.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const completedSets = session.exercises
    .flatMap(ex => ex.sets)
    .filter(s => s.weight > 0 || s.reps > 0).length;

  return (
    <div className="h-full flex flex-col pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <IconButton onClick={onBack} aria-label="Volver a la sala">
            <ArrowLeft size={20} />
          </IconButton>
          <div className="min-w-0">
            <h1 className="font-display font-bold text-lg sm:text-xl text-[var(--text-primary)] leading-tight truncate">
              {session.student.name}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
              {session.routineName}
              {' · '}
              <span className="font-mono tabular-nums">
                {completedSets}/{totalSets}
              </span>{' '}
              series
              {isLoading && <span className="text-[var(--accent)]"> · Guardando</span>}
            </p>
          </div>
        </div>

        <Button variant="success" size="sm" onClick={handleFinishClick} disabled={isLoading}>
          <CheckCircle2 size={15} strokeWidth={2.2} />
          Finalizar
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col lg:flex-row gap-6">
        {/* Exercise List */}
        <div className="lg:w-[420px] shrink-0 space-y-2">
          {session.exercises.length > 1 && (
            <div className="flex items-center gap-1.5 px-1 pb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
              <GripVertical size={12} /> Arrastra o usa flechas para reordenar
            </div>
          )}

          {session.exercises.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--text-secondary)]">
              Agrega el primer ejercicio para empezar a registrar series.
            </div>
          ) : (
            session.exercises.map((ex, idx) => {
              const isSelected = session.activeExerciseId === ex.id;
              const done = ex.sets.filter(s => s.weight > 0 || s.reps > 0).length;
              return (
                <div
                  key={ex.id}
                  draggable
                  onDragStart={(event) => {
                    setDragIdx(idx);
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', ex.id);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (dragIdx !== null) handleMoveExercise(dragIdx, idx);
                    setDragIdx(null);
                  }}
                  onDragEnd={() => setDragIdx(null)}
                  onClick={() => {
                    setActiveExercise(ex.id);
                    setDrawerOpen(true);
                  }}
                  className={`min-h-[56px] px-3 py-2.5 rounded-xl cursor-pointer border flex items-center gap-2 group transition-colors ${
                    dragIdx === idx
                      ? 'opacity-50 border-dashed border-[var(--accent)] bg-[var(--surface)]'
                      : isSelected
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                        : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <GripVertical
                    size={16}
                    className="text-[var(--text-muted)] cursor-grab shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-[var(--text-primary)] truncate">
                      {ex.exercise.name}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] font-mono tabular-nums mt-0.5">
                      {done}/{ex.sets.length} series
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleMoveExercise(idx, idx - 1);
                      }}
                      disabled={idx === 0}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-subtle)] disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                      title="Subir ejercicio"
                      aria-label={`Subir ${ex.exercise.name}`}
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleMoveExercise(idx, idx + 1);
                      }}
                      disabled={idx === session.exercises.length - 1}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-subtle)] disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                      title="Bajar ejercicio"
                      aria-label={`Bajar ${ex.exercise.name}`}
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteExercise(ex.id);
                      }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      title="Eliminar ejercicio"
                      aria-label={`Eliminar ${ex.exercise.name}`}
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
              );
            })
          )}

          <div className="pt-3">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setExercisePickerOpen(true)}
            >
              <Plus size={17} /> Agregar ejercicio
            </Button>
          </div>
        </div>

        {/* Desktop summary / quick open panel */}
        <div className="hidden lg:flex flex-1 flex-col items-center justify-center p-10 text-center rounded-xl bg-[var(--surface)] border border-[var(--border)] min-h-[260px]">
          {activeExercise ? (
            <div className="space-y-4 max-w-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Ejercicio activo
              </div>
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {activeExercise.exercise.name}
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                  {activeExercise.sets.length}
                </span>{' '}
                {activeExercise.sets.length === 1 ? 'serie registrada' : 'series registradas'}.
              </p>
              <Button onClick={() => setDrawerOpen(true)}>
                Abrir registro de series <ChevronRight size={16} />
              </Button>
            </div>
          ) : (
            <p className="text-sm text-[var(--text-secondary)] max-w-xs">
              Selecciona un ejercicio de la lista o agrega uno nuevo para registrar sus series.
            </p>
          )}
        </div>
      </div>

      {/* Set Logger Drawer */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={activeExercise?.exercise.name || 'Ejercicio'}
      >
        {activeExercise && (
          <div className="space-y-5">
            {/* Stopwatch & Previa bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={openPrevia}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  <ClipboardClock size={15} />
                  Previa
                </button>
                {activeExercise.notes && (
                  <span className="text-xs text-[var(--text-secondary)] truncate max-w-[160px]">
                    {activeExercise.notes}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 bg-[var(--surface-subtle)] px-2.5 py-1 rounded-xl border border-[var(--border)]">
                <span
                  className={`font-mono tabular-nums font-bold text-lg w-16 text-center ${
                    isTimerRunning ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {formatTime(globalTimer)}
                </span>
                <button
                  type="button"
                  onClick={toggleTimer}
                  aria-label={isTimerRunning ? 'Pausar cronómetro' : 'Iniciar cronómetro'}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    isTimerRunning
                      ? 'text-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isTimerRunning ? <PauseCircle size={20} /> : <PlayCircle size={20} />}
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label="Reiniciar cronómetro"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors cursor-pointer"
                >
                  <RotateCcw size={17} />
                </button>
              </div>
            </div>

            {/* Sets Grid */}
            <div className="space-y-2">
              <div className="grid grid-cols-11 gap-2 px-1 text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.06em]">
                <div className="col-span-1 text-center">#</div>
                <div className="col-span-4 text-center">KG</div>
                <div className="col-span-3 text-center">Reps</div>
                <div className="col-span-2 text-center">RPE</div>
                <div className="col-span-1" />
              </div>

              {activeExercise.sets.length === 0 ? (
                <div className="py-6 text-center text-sm text-[var(--text-muted)] border border-dashed border-[var(--border)] rounded-xl">
                  Sin series todavía. Añade la primera abajo.
                </div>
              ) : (
                activeExercise.sets.map((set, idx) => (
                  <div key={set.id} className="grid grid-cols-11 gap-2 items-center">
                    <div className="col-span-1 text-center font-mono tabular-nums text-sm font-semibold text-[var(--text-muted)]">
                      {idx + 1}
                    </div>
                    <div className="col-span-4">
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`Peso serie ${idx + 1}`}
                        className="w-full h-11 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-lg text-center font-mono tabular-nums font-bold text-base text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
                        value={set.weight || ''}
                        onChange={e => handleUpdateSet(set.id, 'weight', Number(e.target.value))}
                        placeholder="—"
                      />
                    </div>
                    <div className="col-span-3">
                      <input
                        type="number"
                        inputMode="numeric"
                        aria-label={`Repeticiones serie ${idx + 1}`}
                        className="w-full h-11 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-lg text-center font-mono tabular-nums font-bold text-base text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
                        value={set.reps || ''}
                        onChange={e => handleUpdateSet(set.id, 'reps', Number(e.target.value))}
                        placeholder="—"
                      />
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={10}
                        step={1}
                        aria-label={`RPE serie ${idx + 1}`}
                        className="w-full h-11 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-lg text-center font-mono tabular-nums font-semibold text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
                        value={set.rpe || ''}
                        onChange={e => {
                          const val = Number(e.target.value);
                          if (val >= 0 && val <= 10) handleUpdateSet(set.id, 'rpe', val);
                        }}
                        placeholder="—"
                      />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button
                        type="button"
                        aria-label={`Eliminar serie ${idx + 1}`}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                        onClick={() => handleDeleteSet(set.id)}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Sticky Add Set CTA */}
            <div className="sticky bottom-0 bg-[var(--surface)] pt-3 pb-1 border-t border-[var(--border)]">
              <Button
                fullWidth
                onClick={() => {
                  const lastSet = activeExercise.sets[activeExercise.sets.length - 1];
                  handleAddSet(lastSet?.weight, lastSet?.reps, 8);
                }}
              >
                <Plus size={18} /> Añadir serie
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      <ExercisePickerModal
        isOpen={exercisePickerOpen}
        onClose={() => setExercisePickerOpen(false)}
        onSelect={(exercise) => {
          handleAddExercise(exercise);
          setExercisePickerOpen(false);
        }}
      />

      {/* Previa Modal */}
      <Modal
        isOpen={previaOpen}
        onClose={() => setPreviaOpen(false)}
        title={activeExercise?.exercise.name || 'Previa'}
      >
        {previaLoading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : !previaData || previaData.sets.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] text-center py-8">
            Sin registros previos de este ejercicio.
          </p>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)]">
              Última sesión:{' '}
              <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                {previaData.date.toLocaleDateString('es-ES', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric'
                })}
              </strong>
            </p>
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl overflow-hidden">
              {previaData.sets.map(set => (
                <div
                  key={set.nroSerie}
                  className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--surface)] font-mono tabular-nums"
                >
                  <span className="text-sm font-semibold text-[var(--text-muted)] w-6">
                    {set.nroSerie}
                  </span>
                  <span className="text-sm font-bold text-[var(--text-primary)] flex-1">
                    {set.weight} kg × {set.reps}
                  </span>
                  <span className="text-xs font-medium text-[var(--accent)]">
                    {set.rpe > 0 ? `@${set.rpe} RPE` : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog {...finishConfirm.getDialogProps()} />
    </div>
  );
};

export default SessionFocusView;
