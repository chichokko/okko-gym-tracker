import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { User } from '../../../types';
import { PageHeader, DataTable, Column, Modal, Input, Button, toast, MobileCardList, PaginationBar, FloatingActionButton, SearchInput } from '../../ui';
import { Edit2, Save, Loader2, Link2, Unlink, UserPlus, Copy } from 'lucide-react';
import * as DataService from '../../../services/dataService';
import { useGymData } from '../../../context/GymContext';
import { usePagination } from '../../../hooks/usePagination';
import SessionHistory from '../../features/sessions/SessionHistory';
import { useConfirm } from '../../../hooks/useConfirm';
import { ConfirmDialog } from '../../ui/animations';

const PAGE_SIZE = 10;

type Tab = 'alumnos' | 'historial';

interface Props {
  user: User;
}

const AlumnosWithHistory: React.FC<Props> = ({ user }) => {
  const location = useLocation();
  const { students, refreshStudents } = useGymData();
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const state = location.state as { tab?: Tab } | null;
    return state?.tab === 'historial' ? 'historial' : 'alumnos';
  });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const state = location.state as { tab?: Tab } | null;
    if (state?.tab === 'historial' || state?.tab === 'alumnos') {
      setActiveTab(state.tab);
    }
  }, [location.state]);

  // Linking students state
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [unlinkedStudents, setUnlinkedStudents] = useState<User[]>([]);
  const [isLinking, setIsLinking] = useState(false);
  const [linkSearchTerm, setLinkSearchTerm] = useState('');

  // Edit student state
  const [editingStudent, setEditingStudent] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', email: '', activo: true });
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const unlinkConfirm = useConfirm();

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

  const filteredUnlinked = unlinkedStudents.filter(s =>
    s.name.toLowerCase().includes(linkSearchTerm.toLowerCase()) ||
    (s.email && s.email.toLowerCase().includes(linkSearchTerm.toLowerCase()))
  );

  const loadUnlinkedStudents = async () => {
    const list = await DataService.getUnlinkedStudents();
    setUnlinkedStudents(list);
  };

  useEffect(() => {
    if (showLinkModal) {
      loadUnlinkedStudents();
    }
  }, [showLinkModal]);

  const handleLinkStudent = async (studentId: string) => {
    setIsLinking(true);
    const ok = await DataService.linkStudentToCoach(studentId);
    if (ok) {
      toast.success('Alumno vinculado correctamente');
      await refreshStudents();
      await loadUnlinkedStudents();
    } else {
      toast.error('Error al vincular alumno');
    }
    setIsLinking(false);
  };

  const handleUnlinkStudent = async (studentId: string) => {
    const okConfirm = await unlinkConfirm.confirm({
      message: '¿Estás seguro de que quieres desvincular a este alumno?',
      confirmLabel: 'Desvincular',
      variant: 'danger'
    });
    if (!okConfirm) return;

    const ok = await DataService.unlinkStudent(studentId);
    if (ok) {
      toast.success('Alumno desvinculado');
      await refreshStudents();
    } else {
      toast.error('Error al desvincular alumno');
    }
  };

  const handleCopyCode = () => {
    if (!user.coachCode) return;
    navigator.clipboard?.writeText(user.coachCode).then(
      () => toast.success('Código copiado al portapapeles'),
      () => toast.info(`Código: ${user.coachCode}`)
    );
  };

  const handleEditClick = (student: User) => {
    const [firstName = '', lastName = ''] = student.name.split(' ');
    setEditingStudent(student);
    setEditForm({
      firstName: student.firstName || firstName,
      lastName: student.lastName || lastName,
      email: student.email || '',
      activo: student.activo !== false,
    });
  };

  const handleSaveEdit = async () => {
    if (!editingStudent) return;
    setIsSavingEdit(true);
    const ok = await DataService.updateStudent(editingStudent.id, { ...editForm });
    if (ok) {
      toast.success('Alumno actualizado');
      await refreshStudents();
      setEditingStudent(null);
    } else {
      toast.error('Error al actualizar alumno');
    }
    setIsSavingEdit(false);
  };

  const columns: Column<User>[] = [
    {
      header: 'Nombre',
      key: 'name',
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0">
            {u.name[0]?.toUpperCase()}
          </div>
          <span className="font-semibold text-[var(--text-primary)]">{u.name}</span>
        </div>
      )
    },
    {
      header: 'Email',
      key: 'email',
      className: 'hidden sm:table-cell text-[var(--text-secondary)]'
    },
    {
      header: 'Estado',
      key: 'activo',
      render: (u) => (
        <span
          className={`text-xs font-semibold uppercase tracking-[0.05em] ${
            u.activo !== false ? 'text-[var(--success)]' : 'text-[var(--danger)]'
          }`}
        >
          {u.activo !== false ? 'Activo' : 'Inactivo'}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Coach Code Strip */}
      {user.coachCode && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Código de entrenador
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Compártelo para que tus alumnos se vinculen automáticamente al registrarse.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center justify-center gap-2.5 bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] px-4 py-2 rounded-lg font-mono font-bold text-sm tracking-wider hover:opacity-90 transition-opacity shrink-0 cursor-pointer"
          >
            {user.coachCode}
            <Copy size={14} />
          </button>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="grid grid-cols-2 sm:inline-flex p-1 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setActiveTab('alumnos')}
          className={`py-2 px-5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'alumnos'
              ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          Alumnos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('historial')}
          className={`py-2 px-5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'historial'
              ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
          }`}
        >
          Historial de entrenos
        </button>
      </div>

      {activeTab === 'alumnos' ? (
        <>
          <PageHeader
            title="Alumnos"
            subtitle={`Gestiona tu plantel (${students.length} ${students.length === 1 ? 'alumno' : 'alumnos'})`}
            action={
              <Button onClick={() => setShowLinkModal(true)} className="hidden md:inline-flex">
                <Link2 size={17} /> Vincular alumno
              </Button>
            }
          />

          <div className="max-w-sm">
            <SearchInput
              placeholder="Buscar alumno vinculado..."
              value={searchTerm}
              onChange={(val) => setSearchTerm(val)}
            />
          </div>

          <div className="hidden md:block">
            <DataTable
              columns={columns}
              data={paginatedStudents}
              keyExtractor={(u) => u.id}
              emptyMessage="No se encontraron alumnos."
              showPagination={false}
              renderActions={(u) => (
                <div className="flex justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => handleEditClick(u)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                    title="Editar alumno"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnlinkStudent(u.id)}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                    title="Desvincular"
                  >
                    <Unlink size={16} />
                  </button>
                </div>
              )}
            />
          </div>

          <div className="block md:hidden">
            <MobileCardList<User>
              data={paginatedStudents}
              keyExtractor={(u) => u.id}
              titleField={(u) => u.name}
              subtitleField={(u) => u.email}
              metaFields={[
                {
                  key: 'activo',
                  render: (u) => (
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-[0.05em] ${
                        u.activo !== false ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                      }`}
                    >
                      {u.activo !== false ? 'Activo' : 'Inactivo'}
                    </span>
                  )
                }
              ]}
              getActions={(u) => [
                { label: 'Editar', icon: Edit2, onClick: () => handleEditClick(u) },
                { label: 'Desvincular', icon: Unlink, onClick: () => handleUnlinkStudent(u.id), variant: 'danger' }
              ]}
              getSwipeActions={(u) => ({
                left: { label: 'Editar', icon: <Edit2 size={16} />, onClick: () => handleEditClick(u), color: '#155EFB' },
                right: { label: 'Desvincular', icon: <Unlink size={16} />, onClick: () => handleUnlinkStudent(u.id), color: '#ef4444' }
              })}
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

          {/* Link Student Modal */}
          <Modal
            isOpen={showLinkModal}
            onClose={() => setShowLinkModal(false)}
            title="Vincular alumno"
            size="md"
          >
            <div className="space-y-4">
              <p className="text-sm text-[var(--text-secondary)]">
                Selecciona a un alumno registrado que aún no tenga entrenador asignado.
              </p>

              <SearchInput
                placeholder="Buscar por nombre o correo..."
                value={linkSearchTerm}
                onChange={(val) => setLinkSearchTerm(val)}
              />

              <div className="max-h-64 overflow-y-auto space-y-2 pr-0.5">
                {filteredUnlinked.length === 0 ? (
                  <p className="text-center p-6 text-[var(--text-muted)] text-sm">
                    No hay alumnos disponibles que coincidan con tu búsqueda.
                  </p>
                ) : (
                  filteredUnlinked.map(u => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 p-3 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border)]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] flex items-center justify-center font-bold text-xs shrink-0">
                          {u.name[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[var(--text-primary)] truncate">{u.name}</p>
                          <p className="text-xs text-[var(--text-secondary)] truncate">{u.email}</p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleLinkStudent(u.id)}
                        disabled={isLinking}
                      >
                        {isLinking ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
                        Vincular
                      </Button>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-3 flex justify-end border-t border-[var(--border)]">
                <Button variant="ghost" onClick={() => setShowLinkModal(false)}>Cerrar</Button>
              </div>
            </div>
          </Modal>

          {/* Edit Student Modal */}
          <Modal
            isOpen={!!editingStudent}
            onClose={() => setEditingStudent(null)}
            title={editingStudent ? `Editar: ${editingStudent.name}` : ''}
            size="md"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Nombre"
                  value={editForm.firstName}
                  onChange={e => setEditForm({ ...editForm, firstName: e.target.value })}
                />
                <Input
                  label="Apellido"
                  value={editForm.lastName}
                  onChange={e => setEditForm({ ...editForm, lastName: e.target.value })}
                />
              </div>
              <Input
                label="Correo electrónico"
                type="email"
                value={editForm.email}
                onChange={e => setEditForm({ ...editForm, email: e.target.value })}
              />
              <label className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">Cuenta activa</p>
                  <p className="text-xs text-[var(--text-secondary)]">Desmarca para desactivar el acceso del alumno</p>
                </div>
                <input
                  type="checkbox"
                  checked={editForm.activo}
                  onChange={(e) => setEditForm({ ...editForm, activo: e.target.checked })}
                  className="w-5 h-5 accent-[var(--accent)] rounded cursor-pointer"
                />
              </label>
              <div className="flex gap-2.5 pt-3 justify-end">
                <Button type="button" variant="ghost" onClick={() => setEditingStudent(null)}>Cancelar</Button>
                <Button onClick={handleSaveEdit} disabled={isSavingEdit}>
                  {isSavingEdit ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
                  Guardar
                </Button>
              </div>
            </div>
          </Modal>
        </>
      ) : (
        <SessionHistory />
      )}

      {activeTab === 'alumnos' && (
        <FloatingActionButton
          onClick={() => setShowLinkModal(true)}
          icon={<UserPlus size={22} />}
          label="Vincular alumno"
        />
      )}

      <ConfirmDialog {...unlinkConfirm.getDialogProps()} />
    </div>
  );
};

export default AlumnosWithHistory;
