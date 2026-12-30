import React, { useState, useMemo } from 'react';
import { Modal } from './modal';
import { Input } from './input';
import { SearchInput } from './search-input';
import { Button } from './button';
import { Select } from './select';
import { toast } from './toast';
import { Plus, Loader2 } from 'lucide-react';
import { Exercise } from '../../types';
import * as DataService from '../../services/dataService';
import { useGymData } from '../../context/GymContext';
import { MUSCLE_GROUPS, ACCESSORIES } from '../../constants/exercise';

interface ExercisePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (exercise: Exercise) => void;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  isOpen,
  onClose,
  onSelect,
}) => {
  const { exercises, refreshExercises } = useGymData();

  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMuscle, setNewMuscle] = useState('');
  const [newAccessory, setNewAccessory] = useState('');

  const filtered = useMemo(() => {
    if (!searchTerm) return exercises;
    const q = searchTerm.toLowerCase();
    return exercises.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.muscleGroup.toLowerCase().includes(q) ||
        (e.accessory && e.accessory.toLowerCase().includes(q))
    );
  }, [exercises, searchTerm]);

  const handleCreate = async () => {
    if (!newName.trim() || !newMuscle.trim()) {
      toast.error('Nombre y grupo muscular son obligatorios');
      return;
    }
    setIsCreating(true);
    const saved = await DataService.saveExercise({
      name: newName.trim(),
      muscleGroup: newMuscle.trim(),
      accessory: newAccessory.trim() || undefined,
    });
    if (saved) {
      toast.success('Ejercicio creado');
      setNewName('');
      setNewMuscle('');
      setNewAccessory('');
      setSearchTerm('');
      await refreshExercises();
      onSelect(saved);
      onClose();
    } else {
      toast.error('Error al crear ejercicio');
    }
    setIsCreating(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Seleccionar Ejercicio" size="lg">
      <div className="space-y-4">
        <SearchInput
          placeholder="Buscar por nombre, grupo muscular o accesorio..."
          value={searchTerm}
          onValueChange={setSearchTerm}
        />

        <div className="max-h-56 overflow-y-auto divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-[var(--text-secondary)] text-sm">
              No se encontraron ejercicios
            </p>
          ) : (
            filtered.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  onSelect(e);
                  onClose();
                }}
                className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[var(--text-primary)] truncate">
                    {e.name}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {e.muscleGroup}
                    {e.accessory ? ` · ${e.accessory}` : ''}
                  </div>
                </div>
                <Plus size={16} className="text-[var(--text-muted)] shrink-0" />
              </button>
            ))
          )}
        </div>

        <div className="border-t border-[var(--border)] pt-4 space-y-3">
          <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
            Crear nuevo ejercicio
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              placeholder="Nombre"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Select
              value={newMuscle}
              onChange={(e) => setNewMuscle(e.target.value)}
            >
              <option value="">Grupo muscular...</option>
              {MUSCLE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
            <Select
              value={newAccessory}
              onChange={(e) => setNewAccessory(e.target.value)}
            >
              <option value="">Accesorio (opcional)</option>
              {ACCESSORIES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Select>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={handleCreate}
            disabled={isCreating}
          >
            {isCreating ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            Crear y seleccionar
          </Button>
        </div>
      </div>
    </Modal>
  );
};
