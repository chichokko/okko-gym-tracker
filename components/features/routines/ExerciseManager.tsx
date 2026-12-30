import React, { useState } from 'react';
import { Exercise } from '../../../types';
import {
  Button, Input, IconButton, Select, PageHeader, EmptyState, LoadingOverlay,
  MobileCardList, PaginationBar, Modal, FloatingActionButton, SearchInput, toast
} from '../../ui';
import { Plus, Edit2, Trash2, Dumbbell, Save, Loader2, Video } from 'lucide-react';
import * as DataService from '../../../services/dataService';
import { useGymData } from '../../../context/GymContext';
import { usePagination } from '../../../hooks/usePagination';
import { MUSCLE_GROUPS, ACCESSORIES } from '../../../constants/exercise';

const PAGE_SIZE = 10;

const ExerciseManager: React.FC = () => {
  const { exercises, isLoading, loadProgress, refreshExercises, refreshRoutines } = useGymData();
  const [searchTerm, setSearchTerm] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [currentExercise, setCurrentExercise] = useState<Partial<Exercise>>({ name: '', muscleGroup: 'Otro' });
  const [isSaving, setIsSaving] = useState(false);

  const filteredExercises = exercises.filter(ex =>
    ex.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.muscleGroup.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const {
    paginatedData: paginatedExercises,
    currentPage,
    totalPages,
    startEntry,
    endEntry,
    setCurrentPage,
    totalEntries
  } = usePagination<Exercise>(filteredExercises, PAGE_SIZE);

  const handleEdit = (ex: Exercise) => {
    setCurrentExercise(ex);
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    toast.promise(
      async () => {
        const success = await DataService.deleteExercise(id);
        if (!success) throw new Error('Error al eliminar');
        await Promise.all([refreshExercises(), refreshRoutines()]);
      },
      {
        loading: 'Eliminando ejercicio...',
        success: 'Ejercicio eliminado',
        error: 'No se pudo eliminar el ejercicio'
      }
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentExercise.name) return;

    setIsSaving(true);
    const saved = await DataService.saveExercise({
      ...currentExercise,
      accessory: currentExercise.accessory || undefined
    });

    if (saved) {
      await refreshExercises();
      toast.success('Ejercicio guardado');
      setIsEditing(false);
      setCurrentExercise({ name: '', muscleGroup: 'Otro' });
    } else {
      toast.error('Error al guardar el ejercicio');
    }
    setIsSaving(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setCurrentExercise({ name: '', muscleGroup: 'Otro' });
  };

  if (isLoading && exercises.length === 0) return <LoadingOverlay message="Cargando ejercicios..." progress={loadProgress} variant="circle" />;

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Ejercicios"
        subtitle={`Biblioteca de movimientos (${exercises.length})`}
        action={
          <Button onClick={() => setIsEditing(true)} className="hidden md:inline-flex">
            <Plus size={18} /> Nuevo ejercicio
          </Button>
        }
      />

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isEditing}
        onClose={handleCancel}
        title={currentExercise.id ? 'Editar ejercicio' : 'Nuevo ejercicio'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Nombre del ejercicio"
            value={currentExercise.name}
            onChange={e => setCurrentExercise({ ...currentExercise, name: e.target.value })}
            placeholder="Ej: Press de banca"
            required
            autoFocus
          />
          <Select
            label="Grupo muscular"
            value={currentExercise.muscleGroup}
            onChange={e => setCurrentExercise({ ...currentExercise, muscleGroup: e.target.value })}
          >
            {MUSCLE_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
          </Select>
          <Select
            label="Accesorio / variante"
            value={currentExercise.accessory || ''}
            onChange={e => setCurrentExercise({ ...currentExercise, accessory: e.target.value })}
          >
            <option value="">Ninguno</option>
            {ACCESSORIES.map(a => <option key={a} value={a}>{a}</option>)}
          </Select>
          <Input
            label="Video URL (YouTube)"
            value={currentExercise.videoUrl || ''}
            onChange={e => setCurrentExercise({ ...currentExercise, videoUrl: e.target.value })}
            placeholder="https://youtube.com/..."
          />
          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="ghost" onClick={handleCancel} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
              Guardar
            </Button>
          </div>
        </form>
      </Modal>

      {/* Search */}
      <div className="max-w-sm">
        <SearchInput
          placeholder="Buscar por nombre o grupo muscular..."
          value={searchTerm}
          onChange={setSearchTerm}
        />
      </div>

      {filteredExercises.length === 0 ? (
        <EmptyState icon={Dumbbell} message="No se encontraron ejercicios." />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-[var(--surface)] rounded-xl border border-[var(--border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[var(--text-muted)] text-[11px] uppercase tracking-[0.07em]">
                    <th className="py-3 px-4 font-semibold">Nombre</th>
                    <th className="py-3 px-4 font-semibold">Grupo muscular</th>
                    <th className="py-3 px-4 font-semibold">Accesorio</th>
                    <th className="py-3 px-4 font-semibold text-center">Video</th>
                    <th className="py-3 px-4 font-semibold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {paginatedExercises.map((ex) => (
                    <tr key={ex.id} className="hover:bg-[var(--surface-subtle)]/60 transition-colors group">
                      <td className="py-3.5 px-4 font-semibold text-sm text-[var(--text-primary)]">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                            <Dumbbell size={15} />
                          </div>
                          <span>{ex.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-[var(--text-secondary)]">
                        {ex.muscleGroup}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-[var(--text-secondary)]">
                        {ex.accessory || <span className="text-[var(--text-muted)]">—</span>}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {ex.videoUrl ? (
                          <a
                            href={ex.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--danger-soft)] text-[var(--danger)] hover:opacity-80 transition-opacity"
                            title="Ver video"
                            aria-label={`Ver video de ${ex.name}`}
                          >
                            <Video size={15} />
                          </a>
                        ) : (
                          <span className="text-[var(--text-muted)] text-xs">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex justify-end gap-1 sm:opacity-70 sm:group-hover:opacity-100 transition-opacity">
                          <IconButton
                            onClick={() => handleEdit(ex)}
                            className="hover:text-[var(--accent)]"
                            aria-label={`Editar ${ex.name}`}
                          >
                            <Edit2 size={16} />
                          </IconButton>
                          <IconButton
                            onClick={() => handleDelete(ex.id)}
                            className="hover:text-[var(--danger)]"
                            aria-label={`Eliminar ${ex.name}`}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              currentPage={currentPage}
              totalPages={totalPages}
              startEntry={startEntry}
              endEntry={endEntry}
              totalEntries={totalEntries}
              onPageChange={setCurrentPage}
            />
          </div>

          {/* Mobile List */}
          <div className="block md:hidden space-y-4">
            <MobileCardList<Exercise>
              data={paginatedExercises}
              keyExtractor={(ex) => ex.id}
              titleField={(ex) => ex.name}
              subtitleField={(ex) => `${ex.muscleGroup}${ex.accessory ? ` · ${ex.accessory}` : ''}`}
              getActions={(ex) => [
                ...(ex.videoUrl ? [{ label: 'Ver video', icon: Video, onClick: () => window.open(ex.videoUrl, '_blank') }] : []),
                { label: 'Editar', icon: Edit2, onClick: () => handleEdit(ex) },
                { label: 'Eliminar', icon: Trash2, onClick: () => handleDelete(ex.id), variant: 'danger' }
              ]}
              getSwipeActions={(ex) => ({
                right: { label: 'Editar', icon: <Edit2 size={16} />, onClick: () => handleEdit(ex), color: '#155EFB' },
                left: { label: 'Eliminar', icon: <Trash2 size={16} />, onClick: () => handleDelete(ex.id), color: '#ef4444' }
              })}
              emptyMessage="No se encontraron ejercicios."
            />
            <PaginationBar
              currentPage={currentPage}
              totalPages={totalPages}
              startEntry={startEntry}
              endEntry={endEntry}
              totalEntries={totalEntries}
              onPageChange={setCurrentPage}
            />
          </div>
        </>
      )}

      <FloatingActionButton
        onClick={() => setIsEditing(true)}
        icon={<Plus size={22} />}
        label="Nuevo ejercicio"
      />
    </div>
  );
};

export default ExerciseManager;