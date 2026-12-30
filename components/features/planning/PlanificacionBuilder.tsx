import React, { useState, useEffect, useMemo } from 'react';
import { Planificacion, Routine, RoutineExercise } from '../../../types';
import { Card, Button, Input, IconButton, Select, PageHeader, toast, Modal, ExercisePickerModal } from '../../ui';
import { Save, Plus, Trash2, ArrowLeft, Loader2, Download, Edit2, Search, GripVertical, ArrowUp, ArrowDown, ListOrdered, AlertTriangle, Copy, FileText } from 'lucide-react';
import * as DataService from '../../../services/dataService';
import { useGymData } from '../../../context/GymContext';
import generatePDF from './PlanificacionPDF';
import { useConfirm } from '../../../hooks/useConfirm';
import { ConfirmDialog } from '../../ui/animations';
import { PersonPicker, PersonPickerOption } from '../students/PersonPicker';

interface PlanificacionBuilderProps {
  initialPlan: Planificacion;
  onClose: (needsRefresh: boolean) => void;
  readOnly?: boolean;
}

const PlanificacionBuilder: React.FC<PlanificacionBuilderProps> = ({ initialPlan, onClose, readOnly = false }) => {
  const { exercises, students } = useGymData();
  const [plan, setPlan] = useState<Planificacion>(initialPlan);
  const [isSavingHeader, setIsSavingHeader] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);

  const [editingDay, setEditingDay] = useState<Routine | null>(null);
  const [isSavingDay, setIsSavingDay] = useState(false);

  const [existingActivePlan, setExistingActivePlan] = useState<{ id: string; name: string } | null>(null);
  const [duplicatingDayId, setDuplicatingDayId] = useState<string | null>(null);

  const studentPickerOptions: PersonPickerOption[] = useMemo(() => {
    const seen = new Set<string>();
    const items: PersonPickerOption[] = [
      {
        id: '',
        label: 'Ninguno (plantilla)',
        subtitle: 'Plan reutilizable sin alumno fijo',
        icon: <FileText size={15} />,
        isHighlighted: true,
        searchText: 'ninguno plantilla'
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
    if (!plan.studentId || plan.activo) {
      setExistingActivePlan(null);
      return;
    }
    DataService.getStudentActivePlan(plan.studentId).then(setExistingActivePlan);
  }, [plan.studentId, plan.activo]);

  const [reorderOpen, setReorderOpen] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const deleteConfirm = useConfirm();

  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const [pickerTargetIdx, setPickerTargetIdx] = useState<number | null>(null);

  const refetchPlan = async () => {
    if (!plan.id) return;
    const allPlans = await DataService.getPlanificaciones();
    const updated = allPlans.find((p: any) => p.id === plan.id);
    if (updated) {
      setPlan(updated);
    }
  };

  const handleSaveHeader = async () => {
    if (!plan.name.trim()) {
      toast.error('La planificación debe tener un nombre');
      return;
    }
    setIsSavingHeader(true);
    const savedPlan = await DataService.savePlanificacion(plan);
    if (savedPlan) {
      setPlan(savedPlan);
      setNeedsRefresh(true);
      toast.success('Cabecera de planificación guardada');
    } else {
      toast.error('Error al guardar planificación');
    }
    setIsSavingHeader(false);
  };

  const handleAddNewDay = () => {
    if (!plan.id) {
      toast.error('Primero debes guardar la cabecera de la planificación');
      return;
    }
    setEditingDay({
      id: '',
      name: '',
      description: '',
      exercises: []
    });
  };

  const handleEditDay = (dayLine: any) => {
    if (dayLine.routine) {
      setEditingDay({
        id: dayLine.routine.id,
        name: dayLine.routine.name,
        description: dayLine.routine.description,
        exercises: dayLine.routine.exercises || []
      });
    }
  };

  const handleDeleteDay = async (dayLine: any) => {
    const ok = await deleteConfirm.confirm({
      message: '¿Estás seguro de eliminar este día de la planificación?',
      confirmLabel: 'Eliminar',
      variant: 'danger'
    });
    if (!ok) return;
    const success = await DataService.removeRoutineFromPlan(dayLine.id);
    if (success) {
      toast.success('Día eliminado');
      await refetchPlan();
      setNeedsRefresh(true);
    } else {
      toast.error('Error al eliminar el día');
    }
  };

  const handleDuplicateDay = async (dayLine: any) => {
    if (!plan.id || !dayLine.routine) return;
    setDuplicatingDayId(dayLine.id);
    try {
      const clonedRoutine: Routine = {
        id: '',
        name: `${dayLine.routine.name || 'Día'} (copia)`,
        description: dayLine.routine.description || '',
        exercises: (dayLine.routine.exercises || []).map((ex: RoutineExercise) => ({ ...ex })),
      };
      const savedRoutine = await DataService.saveRoutine(clonedRoutine);
      if (!savedRoutine?.id) {
        toast.error('No se pudo duplicar el día');
        return;
      }
      const linked = await DataService.addRoutineToPlan(plan.id, savedRoutine.id);
      if (!linked) {
        toast.error('Se creó la copia, pero no se pudo vincular al plan');
        return;
      }
      await refetchPlan();
      setNeedsRefresh(true);
      toast.success('Día duplicado correctamente');
    } catch (error) {
      console.error('Error duplicating day:', error);
      toast.error('Error al duplicar el día');
    } finally {
      setDuplicatingDayId(null);
    }
  };

  const addExerciseToDay = () => {
    if (!editingDay) return;
    const defaultExId = exercises.length > 0 ? exercises[0].id : '';
    if (!defaultExId) {
      toast.warning('No hay ejercicios disponibles');
      return;
    }
    setEditingDay({
      ...editingDay,
      exercises: [
        ...editingDay.exercises,
        {
          exerciseId: defaultExId,
          sets: 3,
          reps: '10',
          restSeconds: 120,
          rest: '90s',
          cadence: '2-0-1-0',
          observation: ''
        }
      ]
    });
  };

  const updateExerciseLine = (index: number, field: keyof RoutineExercise, value: any) => {
    if (!editingDay) return;
    const newExercises = [...editingDay.exercises];
    newExercises[index] = { ...newExercises[index], [field]: value };
    setEditingDay({ ...editingDay, exercises: newExercises });
  };

  const removeExerciseLine = (index: number) => {
    if (!editingDay) return;
    const newExercises = editingDay.exercises.filter((_, i) => i !== index);
    setEditingDay({ ...editingDay, exercises: newExercises });
  };

  const handleSaveDay = async () => {
    if (!editingDay || !plan.id) return;
    if (!editingDay.name.trim()) {
      toast.error('El día debe tener un nombre');
      return;
    }

    setIsSavingDay(true);

    const isNew = !editingDay.id;
    const savedRoutine = await DataService.saveRoutine(editingDay);

    if (savedRoutine && savedRoutine.id) {
      if (isNew) {
        const linked = await DataService.addRoutineToPlan(plan.id, savedRoutine.id);
        if (!linked) {
          toast.error('Error al vincular el día a la planificación');
          setIsSavingDay(false);
          return;
        }
      }

      await refetchPlan();
      setEditingDay(null);
      setNeedsRefresh(true);
      toast.success(isNew ? 'Día creado y vinculado exitosamente' : 'Día actualizado exitosamente');
    } else {
      toast.error('Error al guardar el día');
    }

    setIsSavingDay(false);
  };

  const handleExportPDF = async () => {
    generatePDF(plan, exercises, students);
  };

  const handleMoveDay = async (idx: number, direction: -1 | 1) => {
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= plan.days.length) return;

    const days = [...plan.days];
    const [moved] = days.splice(idx, 1);
    days.splice(newIdx, 0, moved);

    const updatedDays = days.map((d, i) => ({ ...d, orden: i + 1 }));
    setPlan({ ...plan, days: updatedDays });

    for (const d of updatedDays) {
      await DataService.updateRoutineOrden(d.id, d.orden!);
    }
    setNeedsRefresh(true);
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title={readOnly ? plan.name || 'Planificación' : plan.id ? 'Editar planificación' : 'Nueva planificación'}
        action={
          <div className="flex flex-wrap gap-2">
            {plan.id && (
              <Button variant="secondary" size="sm" onClick={handleExportPDF}>
                <Download size={16} /> Exportar PDF
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => onClose(needsRefresh)}>
              <ArrowLeft size={16} /> Volver
            </Button>
          </div>
        }
      />

      {/* HEADER BUILDER */}
      <Card className="p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)] tracking-tight mb-4">
          Detalles generales
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Nombre del plan (Ej: Mesociclo 1 - Hipertrofia)"
            value={plan.name}
            onChange={e => setPlan({ ...plan, name: e.target.value })}
            required
            disabled={readOnly}
          />
          <Select
            label="Tipo"
            value={plan.type}
            onChange={e => setPlan({ ...plan, type: e.target.value })}
            disabled={readOnly}
          >
            <option value="Microciclo">Microciclo</option>
            <option value="Mesociclo">Mesociclo</option>
            <option value="Macrociclo">Macrociclo</option>
          </Select>
          <Input
            label="Duración (Ej: 4 semanas)"
            value={plan.duration || ''}
            onChange={e => setPlan({ ...plan, duration: e.target.value })}
            disabled={readOnly}
          />
          <PersonPicker
            label="Alumno asignado (opcional)"
            options={studentPickerOptions}
            value={plan.studentId || ''}
            onChange={(val) => setPlan({ ...plan, studentId: val })}
            title="Asignar alumno"
            ariaLabel="Seleccionar alumno asignado"
            disabled={readOnly}
          />

          {existingActivePlan && (
            <div className="md:col-span-2 p-3.5 bg-[var(--warning-soft)] border border-[var(--warning)]/30 rounded-xl text-sm flex items-start gap-2.5 text-[var(--warning)]">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Este alumno ya tiene una planificación activa: {existingActivePlan.name}
                </p>
                <p className="text-xs opacity-90 mt-0.5">
                  Al activar esta planificación, la anterior se desactivará automáticamente.
                </p>
              </div>
            </div>
          )}

          <div className="md:col-span-2">
            <Input
              label="Descripción / objetivos"
              value={plan.description || ''}
              onChange={e => setPlan({ ...plan, description: e.target.value })}
              disabled={readOnly}
            />
          </div>

          {!readOnly && plan.studentId && (
            <label className="md:col-span-2 flex items-center justify-between gap-4 p-3.5 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border)] cursor-pointer">
              <div>
                <span className="text-sm font-semibold text-[var(--text-primary)] block">
                  Planificación activa
                </span>
                <p className="text-xs text-[var(--text-secondary)]">
                  Sus rutinas aparecerán al iniciar una nueva sesión con este alumno
                </p>
              </div>
              <input
                type="checkbox"
                checked={plan.activo || false}
                className="w-5 h-5 accent-[var(--accent)] rounded cursor-pointer shrink-0"
                onChange={async (e) => {
                  const checked = e.target.checked;
                  if (checked) {
                    const ok = await DataService.setActivePlanificacion(plan.id, plan.studentId!);
                    if (ok) {
                      setPlan({ ...plan, activo: true });
                      setNeedsRefresh(true);
                      toast.success('Planificación activada');
                    } else {
                      toast.error('Error al activar planificación');
                    }
                  } else {
                    const updated = await DataService.savePlanificacion({ ...plan, activo: false });
                    if (updated) {
                      setPlan({ ...plan, activo: false });
                      setNeedsRefresh(true);
                      toast.success('Planificación desactivada');
                    } else {
                      toast.error('Error al desactivar planificación');
                    }
                  }
                }}
              />
            </label>
          )}
        </div>

        {!readOnly && (
          <div className="mt-5 flex justify-end">
            <Button onClick={handleSaveHeader} disabled={isSavingHeader}>
              {isSavingHeader ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
              {plan.id ? 'Actualizar cabecera' : 'Guardar y continuar'}
            </Button>
          </div>
        )}
      </Card>

      {/* DAYS / ROUTINES MANAGER */}
      {plan.id && !editingDay && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] tracking-tight">
              Días de entrenamiento
            </h2>
            {!readOnly && plan.days.length > 0 && (
              <Button variant="secondary" size="sm" onClick={() => setReorderOpen(true)}>
                <ListOrdered size={15} /> Modificar orden
              </Button>
            )}
          </div>

          {plan.days.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)] bg-[var(--surface)] rounded-xl border border-dashed border-[var(--border-strong)]">
              Aún no hay días configurados en esta planificación.
            </div>
          ) : (
            <div className="space-y-2.5">
              {plan.days.map((dayLine, i) => (
                <Card key={dayLine.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                      D{dayLine.orden || i + 1}
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-sm text-[var(--text-primary)] truncate">
                        {dayLine.routine?.name || 'Sin nombre'}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                        {dayLine.routine?.exercises?.length || 0} ejercicios
                      </p>
                    </div>
                  </div>
                  {!readOnly && (
                    <div className="flex items-center gap-1 shrink-0">
                      <IconButton
                        onClick={() => handleDuplicateDay(dayLine)}
                        disabled={duplicatingDayId === dayLine.id}
                        className="hover:text-[var(--accent)]"
                        aria-label="Duplicar día"
                        title="Duplicar día"
                      >
                        {duplicatingDayId === dayLine.id ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Copy size={15} />
                        )}
                      </IconButton>
                      <Button variant="ghost" size="sm" onClick={() => handleEditDay(dayLine)}>
                        <Edit2 size={14} /> Editar
                      </Button>
                      <IconButton
                        onClick={() => handleDeleteDay(dayLine)}
                        className="hover:text-[var(--danger)]"
                        aria-label="Eliminar día"
                      >
                        <Trash2 size={16} />
                      </IconButton>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {!readOnly && (
            <Button variant="secondary" fullWidth className="border-dashed" onClick={handleAddNewDay}>
              <Plus size={16} /> Añadir día
            </Button>
          )}
        </div>
      )}

      {/* DAY / ROUTINE EDITOR */}
      {!readOnly && editingDay && (
        <Card className="p-0 overflow-hidden border-[var(--accent-border)]">
          <div className="bg-[var(--surface-subtle)] px-5 py-3.5 border-b border-[var(--border)] flex justify-between items-center gap-3">
            <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
              Configurar {editingDay.name || 'día'}
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setEditingDay(null)}>
              Cancelar
            </Button>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nombre del día"
                value={editingDay.name}
                onChange={e => setEditingDay({ ...editingDay, name: e.target.value })}
                placeholder="Ej: Pierna pesado"
              />
              <Input
                label="Descripción (opcional)"
                value={editingDay.description || ''}
                onChange={e => setEditingDay({ ...editingDay, description: e.target.value })}
                placeholder="Enfoque del día, notas generales..."
              />
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-[0.07em] text-[var(--text-muted)]">
                Ejercicios
              </h4>
              {editingDay.exercises.map((ex, idx) => (
                <div
                  key={idx}
                  draggable
                  onDragStart={(e) => { setDragIdx(idx); e.dataTransfer.effectAllowed = 'move'; }}
                  onDragOver={(e) => {
                    if (dragIdx !== null && dragIdx !== idx) {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragIdx === null || dragIdx === idx) { setDragIdx(null); return; }
                    const newExercises = [...editingDay.exercises];
                    const [removed] = newExercises.splice(dragIdx, 1);
                    newExercises.splice(idx, 0, removed);
                    setEditingDay({ ...editingDay, exercises: newExercises });
                    setDragIdx(null);
                  }}
                  onDragEnd={() => setDragIdx(null)}
                  className={`p-4 rounded-xl border grid gap-3.5 grid-cols-2 md:grid-cols-12 transition-opacity bg-[var(--surface-subtle)] border-[var(--border)] ${
                    dragIdx === idx ? 'opacity-50' : ''
                  }`}
                >
                  <div className="col-span-2 md:col-span-12 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <GripVertical size={15} className="text-[var(--text-muted)] cursor-grab" />
                      <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                        #{idx + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeExerciseLine(idx)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                      aria-label={`Eliminar ejercicio ${idx + 1}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div className="col-span-2 md:col-span-12">
                    <div className="flex flex-col gap-1.5 w-full">
                      <label className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-[0.06em]">
                        Ejercicio
                      </label>
                      <button
                        type="button"
                        onClick={() => { setPickerTargetIdx(idx); setExercisePickerOpen(true); }}
                        className="h-11 px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-left text-sm text-[var(--text-primary)] hover:border-[var(--accent)] focus:outline-none focus:border-[var(--accent)] transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Search size={15} className="text-[var(--text-muted)] shrink-0" />
                        <span className={ex.exerciseId ? 'truncate' : 'text-[var(--text-muted)]'}>
                          {exercises.find(e => e.id === ex.exerciseId)?.name || 'Seleccionar ejercicio...'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="col-span-1 md:col-span-3">
                    <Input label="Series" type="number" value={ex.sets} onChange={e => updateExerciseLine(idx, 'sets', parseInt(e.target.value))} />
                  </div>
                  <div className="col-span-1 md:col-span-3">
                    <Input label="Reps" value={ex.reps} onChange={e => updateExerciseLine(idx, 'reps', e.target.value)} placeholder="8-12" />
                  </div>
                  <div className="col-span-1 md:col-span-3">
                    <Input label="Descanso" value={ex.rest || ''} onChange={e => updateExerciseLine(idx, 'rest', e.target.value)} placeholder="90s" />
                  </div>
                  <div className="col-span-1 md:col-span-3">
                    <Input label="Cadencia" value={ex.cadence || ''} onChange={e => updateExerciseLine(idx, 'cadence', e.target.value)} placeholder="2-0-1-0" />
                  </div>
                  <div className="col-span-2 md:col-span-12">
                    <Input label="Observaciones (opcional)" value={ex.observation || ''} onChange={e => updateExerciseLine(idx, 'observation', e.target.value)} />
                  </div>
                </div>
              ))}

              <Button variant="secondary" onClick={addExerciseToDay} fullWidth className="border-dashed">
                <Plus size={16} /> Añadir ejercicio
              </Button>
            </div>

            <div className="flex justify-end pt-3 border-t border-[var(--border)]">
              <Button onClick={handleSaveDay} disabled={isSavingDay}>
                {isSavingDay ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Guardar día en plan
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* REORDER MODAL */}
      <Modal
        isOpen={reorderOpen}
        onClose={() => setReorderOpen(false)}
        title="Modificar orden de días"
        size="md"
      >
        <div className="space-y-2">
          {[...plan.days].sort((a, b) => (a.orden || 0) - (b.orden || 0)).map((dayLine, idx) => (
            <div
              key={dayLine.id}
              className="flex items-center justify-between p-3 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] font-mono flex items-center justify-center text-xs font-bold shrink-0">
                  {dayLine.orden || idx + 1}
                </span>
                <span className="font-semibold text-sm text-[var(--text-primary)] truncate">
                  {dayLine.routine?.name || 'Sin nombre'}
                </span>
              </div>
              <div className="flex gap-1 shrink-0">
                <IconButton
                  disabled={idx === 0}
                  onClick={() => handleMoveDay(idx, -1)}
                  className="disabled:opacity-30"
                  aria-label="Subir día"
                >
                  <ArrowUp size={16} />
                </IconButton>
                <IconButton
                  disabled={idx === plan.days.length - 1}
                  onClick={() => handleMoveDay(idx, 1)}
                  className="disabled:opacity-30"
                  aria-label="Bajar día"
                >
                  <ArrowDown size={16} />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      <ExercisePickerModal
        isOpen={exercisePickerOpen}
        onClose={() => { setExercisePickerOpen(false); setPickerTargetIdx(null); }}
        onSelect={(exercise) => {
          if (pickerTargetIdx !== null) {
            updateExerciseLine(pickerTargetIdx, 'exerciseId', exercise.id);
          }
          setExercisePickerOpen(false);
          setPickerTargetIdx(null);
        }}
      />

      <ConfirmDialog {...deleteConfirm.getDialogProps()} />
    </div>
  );
};

export default PlanificacionBuilder;
