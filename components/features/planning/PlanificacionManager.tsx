import React, { useState, useEffect } from 'react';
import { Planificacion, User, UserRole } from '../../../types';
import { Card, Button, PageHeader, EmptyState, LoadingOverlay, PaginationBar, FloatingActionButton, toast } from '../../ui';
import { Plus, CalendarDays, Eye, Copy, Loader2, ArrowUpRight } from 'lucide-react';
import * as DataService from '../../../services/dataService';
import PlanificacionBuilder from './PlanificacionBuilder';
import { useSession } from '../../../context/SessionContext';
import { usePagination } from '../../../hooks/usePagination';

const PAGE_SIZE = 5;

interface PlanificacionManagerProps {
  user: User;
}

const PlanificacionManager: React.FC<PlanificacionManagerProps> = ({ user }) => {
  const { session } = useSession();
  const [planes, setPlanes] = useState<Planificacion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewingPlan, setViewingPlan] = useState<Planificacion | null>(null);
  const [editingPlan, setEditingPlan] = useState<Planificacion | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const isStudent = user.role === UserRole.STUDENT;

  const fetchPlanes = async () => {
    setIsLoading(true);
    const data = await DataService.getPlanificaciones(isStudent);
    setPlanes(data);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchPlanes();
  }, []);

  const handleCreateNew = () => {
    setEditingPlan({
      id: '',
      name: '',
      creatorId: session?.user?.id || '',
      type: 'Mesociclo',
      days: []
    });
  };

  const handleCloseBuilder = (needsRefresh: boolean) => {
    setEditingPlan(null);
    if (needsRefresh) {
      fetchPlanes();
    }
  };

  const handleViewPlan = (plan: Planificacion) => {
    setViewingPlan(plan);
  };

  const handleEditPlan = (plan: Planificacion) => {
    setEditingPlan(plan);
  };

  const handleDuplicatePlan = async (plan: Planificacion) => {
    if (plan.studentId) return;

    setDuplicatingId(plan.id);
    const duplicated = await DataService.duplicatePlanificacion(plan);
    setDuplicatingId(null);

    if (!duplicated) {
      toast.error('No se pudo duplicar la planificación');
      return;
    }

    toast.success('Planificación duplicada');
    await fetchPlanes();
    setEditingPlan(duplicated);
  };

  const {
    paginatedData: paginatedPlanes,
    currentPage,
    totalPages,
    startEntry,
    endEntry,
    setCurrentPage,
    totalEntries
  } = usePagination<Planificacion>(planes, PAGE_SIZE);

  if (isLoading) return <LoadingOverlay message="Cargando planificaciones..." />;

  if (editingPlan) {
    return <PlanificacionBuilder initialPlan={editingPlan} onClose={handleCloseBuilder} />;
  }

  if (viewingPlan) {
    return (
      <PlanificacionBuilder
        initialPlan={viewingPlan}
        onClose={() => { setViewingPlan(null); fetchPlanes(); }}
        readOnly
      />
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Planificación"
        subtitle={isStudent ? 'Planificaciones asignadas a ti' : 'Gestiona los macro y mesociclos de tus alumnos'}
        action={
          !isStudent && (
            <Button onClick={handleCreateNew} className="hidden md:inline-flex">
              <Plus size={18} /> Crear plan
            </Button>
          )
        }
      />

      {planes.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          message={isStudent ? 'No tienes planificaciones asignadas.' : 'No hay planificaciones creadas.'}
        />
      ) : (
        <div className="space-y-3">
          {paginatedPlanes.map(plan => (
            <Card
              key={plan.id}
              className="p-5 flex flex-col md:flex-row justify-between gap-4 hover:border-[var(--border-strong)] transition-colors cursor-pointer group"
              onClick={() => (isStudent ? handleViewPlan(plan) : handleEditPlan(plan))}
            >
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-lg text-[var(--text-primary)] tracking-tight leading-tight truncate">
                      {plan.name}
                    </h3>
                    {/* Zero-pill inline metadata */}
                    <p className="text-xs text-[var(--text-muted)] mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-[var(--text-secondary)]">{plan.type}</span>
                      {plan.activo && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-[var(--success)]">Activa</span>
                        </>
                      )}
                      {!plan.studentId && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-[var(--accent)]">Plantilla</span>
                        </>
                      )}
                    </p>
                  </div>
                  <ArrowUpRight size={17} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0 md:hidden" />
                </div>

                <p className="text-sm text-[var(--text-secondary)] line-clamp-2">
                  {plan.description || 'Sin descripción'}
                </p>

                <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-xs text-[var(--text-secondary)]">
                  <span>
                    Duración:{' '}
                    <strong className="font-mono font-semibold text-[var(--text-primary)]">
                      {plan.duration || 'N/A'}
                    </strong>
                  </span>
                  <span>
                    Días de entreno:{' '}
                    <strong className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                      {plan.days?.length || 0}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="pt-3 md:pt-0 md:pl-5 border-t md:border-t-0 md:border-l border-[var(--border)] flex items-center justify-end gap-2 shrink-0">
                {!isStudent && !plan.studentId && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={duplicatingId === plan.id}
                    aria-label={`Duplicar planificación ${plan.name}`}
                    title="Duplicar planificación"
                    onClick={(event) => {
                      event.stopPropagation();
                      handleDuplicatePlan(plan);
                    }}
                  >
                    {duplicatingId === plan.id ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Copy size={15} />
                    )}
                    <span className="hidden sm:inline">
                      {duplicatingId === plan.id ? 'Duplicando...' : 'Duplicar'}
                    </span>
                  </Button>
                )}
                <span className="inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-[var(--accent)] whitespace-nowrap">
                  {isStudent ? 'Ver' : 'Editar'} <Eye size={15} />
                </span>
              </div>
            </Card>
          ))}

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            startEntry={startEntry}
            endEntry={endEntry}
            totalEntries={totalEntries}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {!isStudent && (
        <FloatingActionButton
          onClick={handleCreateNew}
          icon={<Plus size={22} />}
          label="Crear plan"
        />
      )}
    </div>
  );
};

export default PlanificacionManager;
