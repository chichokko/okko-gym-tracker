import React, { useState, useEffect } from 'react';
import { User } from '../../../types';
import { Button, Input, PageHeader, DataTable, Column, Modal, LoadingOverlay, MobileCardList, PaginationBar, SearchInput, toast } from '../../ui';
import { Plus } from 'lucide-react';
import * as DataService from '../../../services/dataService';
import { useGymData } from '../../../context/GymContext';
import { usePagination } from '../../../hooks/usePagination';

const PAGE_SIZE = 10;

const StudentManager: React.FC = () => {
  const { students, refreshStudents, isLoading, loadProgress } = useGymData();
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newUser, setNewUser] = useState({ firstName: '', lastName: '', email: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const {
    paginatedData: paginatedStudents,
    currentPage,
    totalPages,
    startEntry,
    endEntry,
    setCurrentPage,
    totalEntries
  } = usePagination<User>(filteredStudents, PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, setCurrentPage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const created = await DataService.createStudent(newUser);
    if (created) {
      toast.success('Alumno creado correctamente');
      await refreshStudents();
      setShowForm(false);
      setNewUser({ firstName: '', lastName: '', email: '' });
    } else {
      toast.error('Error al crear alumno');
    }
    setIsSubmitting(false);
  };

  const columns: Column<User>[] = [
    {
      header: 'Nombre',
      key: 'name',
      render: (user) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center text-xs font-bold">
            {user.name[0]?.toUpperCase()}
          </div>
          <span className="font-semibold text-[var(--text-primary)]">{user.name}</span>
        </div>
      )
    },
    {
      header: 'Email',
      key: 'email',
      className: 'hidden sm:table-cell text-[var(--text-secondary)]'
    },
    {
      header: 'Rol',
      key: 'role',
      render: () => (
        <span className="text-[11px] uppercase font-semibold tracking-[0.06em] text-[var(--text-muted)]">
          Alumno
        </span>
      )
    }
  ];

  if (isLoading && students.length === 0) return <LoadingOverlay message="Cargando alumnos..." progress={loadProgress} variant="circle" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alumnos"
        subtitle={`Gestiona a tus deportistas (${students.length})`}
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus size={18} /> Nuevo alumno
          </Button>
        }
      />

      <div className="max-w-sm">
        <SearchInput
          placeholder="Buscar alumno..."
          value={searchTerm}
          onChange={setSearchTerm}
        />
      </div>

      <div className="hidden md:block">
        <DataTable
          columns={columns}
          data={paginatedStudents}
          keyExtractor={(user) => user.id}
          emptyMessage="No se encontraron alumnos."
          showPagination={false}
        />
      </div>

      <div className="block md:hidden">
        <MobileCardList<User>
          data={paginatedStudents}
          keyExtractor={(user) => user.id}
          titleField={(user) => user.name}
          subtitleField={(user) => user.email}
          metaFields={[
            {
              key: 'role',
              render: () => (
                <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.06em]">
                  Alumno
                </span>
              )
            }
          ]}
          emptyMessage="No se encontraron alumnos."
        />
      </div>

      <PaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        startEntry={startEntry}
        endEntry={endEntry}
        totalEntries={totalEntries}
        onPageChange={setCurrentPage}
      />

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Nuevo alumno" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Nombre"
              value={newUser.firstName}
              onChange={e => setNewUser({ ...newUser, firstName: e.target.value })}
              required
            />
            <Input
              label="Apellido"
              value={newUser.lastName}
              onChange={e => setNewUser({ ...newUser, lastName: e.target.value })}
              required
            />
          </div>
          <Input
            label="Correo electrónico"
            type="email"
            value={newUser.email}
            onChange={e => setNewUser({ ...newUser, email: e.target.value })}
            required
          />
          <div className="flex gap-2.5 pt-3 justify-end">
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancelar</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando...' : 'Crear alumno'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StudentManager;