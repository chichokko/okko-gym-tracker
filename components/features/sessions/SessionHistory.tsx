import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Eye, Calendar, Dumbbell, Search, RotateCcw, Users } from 'lucide-react';
import {
  PageHeader,
  DataTable,
  Column,
  Modal,
  Card,
  IconButton,
  LoadingOverlay,
  EmptyState,
  MobileCardList,
  PaginationBar,
  Button,
  Input,
  toast
} from '../../ui';
import * as DataService from '../../../services/dataService';
import type { CompletedSession } from '../../../services/dataService';
import { useGymData } from '../../../context/GymContext';
import { usePagination } from '../../../hooks/usePagination';
import { PersonPicker, PersonPickerOption } from '../students/PersonPicker';

const PAGE_SIZE = 10;

interface SessionHistoryProps {
  studentId?: string;
}

const SessionHistory: React.FC<SessionHistoryProps> = ({ studentId }) => {
  const { students } = useGymData();
  const [selectedStudentId, setSelectedStudentId] = useState(studentId || '');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sessions, setSessions] = useState<CompletedSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedSession, setSelectedSession] = useState<CompletedSession | null>(null);

  const {
    paginatedData: paginatedSessions,
    currentPage,
    totalPages,
    startEntry,
    endEntry,
    setCurrentPage,
    totalEntries
  } = usePagination<CompletedSession>(sessions, PAGE_SIZE);

  const studentPickerOptions: PersonPickerOption[] = useMemo(() => {
    const seen = new Set<string>();
    const items: PersonPickerOption[] = [
      {
        id: '',
        label: 'Todos los alumnos',
        subtitle: 'Mostrar sesiones de todos',
        icon: <Users size={15} />,
        isHighlighted: true,
        searchText: 'todos alumnos'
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

  const handleSearch = useCallback(async () => {
    setIsLoading(true);
    setHasSearched(true);
    try {
      const data = await DataService.getCompletedSessions(selectedStudentId || undefined);

      let filtered = data;
      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        filtered = filtered.filter(s => new Date(s.date) >= from);
      }
      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        filtered = filtered.filter(s => new Date(s.date) <= to);
      }

      setSessions(filtered);
      setCurrentPage(1);
    } catch (error) {
      console.error('Error loading session history:', error);
      toast.error('Error al cargar historial');
    } finally {
      setIsLoading(false);
    }
  }, [selectedStudentId, dateFrom, dateTo]);

  useEffect(() => {
    if (studentId) {
      setSelectedStudentId(studentId);
      handleSearch();
    }
  }, [studentId, handleSearch]);

  const handleClear = () => {
    setDateFrom('');
    setDateTo('');
    if (!studentId) setSelectedStudentId('');
    setSessions([]);
    setHasSearched(false);
  };

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat('es-CL', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);

  const columns: Column<CompletedSession>[] = [
    {
      key: 'date',
      header: 'Fecha',
      render: (session) => (
        <div className="flex items-center gap-2 text-[var(--text-secondary)]">
          <Calendar size={15} className="text-[var(--text-muted)] shrink-0" />
          <span className="font-mono tabular-nums text-xs sm:text-sm text-[var(--text-primary)]">
            {formatDate(session.date)}
          </span>
        </div>
      )
    },
    {
      key: 'studentName',
      header: 'Alumno',
      render: (session) => (
        <span className="font-semibold text-[var(--text-primary)]">
          {session.studentName}
        </span>
      )
    },
    {
      key: 'exerciseCount',
      header: 'Ejercicios',
      render: (session) => (
        <span className="font-mono tabular-nums text-sm text-[var(--text-secondary)]">
          {session.exerciseCount} ej.
        </span>
      )
    },
    {
      key: 'totalVolume',
      header: 'Volumen total',
      render: (session) => (
        <span className="font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)]">
          {session.totalVolume.toLocaleString('es-CL')} kg
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Historial de entrenos"
        subtitle={
          hasSearched
            ? `${sessions.length} ${sessions.length === 1 ? 'sesión encontrada' : 'sesiones encontradas'}`
            : 'Filtra y consulta sesiones completadas'
        }
      />

      {/* Filters */}
      <Card className="p-3.5 sm:p-5">
        <div
          className={`grid grid-cols-2 ${
            studentId
              ? 'md:grid-cols-[1fr_1fr_auto]'
              : 'md:grid-cols-[minmax(200px,1.25fr)_1fr_1fr_auto]'
          } gap-2.5 sm:gap-3.5 items-end`}
        >
          {!studentId && (
            <div className="col-span-2 md:col-span-1 min-w-0">
              <PersonPicker
                label="Alumno"
                options={studentPickerOptions}
                value={selectedStudentId}
                onChange={setSelectedStudentId}
                title="Seleccionar alumno"
                ariaLabel="Seleccionar alumno"
              />
            </div>
          )}
          <Input
            label="Desde"
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="text-xs sm:text-sm px-2.5 sm:px-3.5"
          />
          <Input
            label="Hasta"
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="text-xs sm:text-sm px-2.5 sm:px-3.5"
          />
          <div className="col-span-2 md:col-span-1 flex gap-2 pt-0.5 md:pt-0">
            <Button onClick={handleSearch} disabled={isLoading} className="flex-1 md:flex-none h-11">
              <Search size={16} /> Buscar
            </Button>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Limpiar filtros"
              title="Limpiar filtros"
              className="h-11 w-11 shrink-0 rounded-lg bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      </Card>

      {/* Results */}
      {isLoading ? (
        <LoadingOverlay message="Buscando sesiones..." />
      ) : !hasSearched ? (
        <EmptyState
          icon={Search}
          message="Selecciona un alumno y rango de fechas para buscar."
        />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={Dumbbell}
          message="No se encontraron sesiones con esos filtros."
        />
      ) : (
        <>
          <div className="hidden md:block">
            <DataTable
              columns={columns}
              data={paginatedSessions}
              keyExtractor={(s) => s.id}
              emptyMessage="No se encontraron sesiones."
              showPagination={false}
              renderActions={(session) => (
                <IconButton
                  onClick={() => setSelectedSession(session)}
                  className="hover:text-[var(--accent)]"
                  aria-label="Ver detalle de sesión"
                >
                  <Eye size={17} />
                </IconButton>
              )}
            />
          </div>
          <div className="block md:hidden">
            <MobileCardList<CompletedSession>
              data={paginatedSessions}
              keyExtractor={(s) => s.id}
              titleField={(s) => s.studentName}
              subtitleField={(s) => formatDate(s.date)}
              metaFields={[
                {
                  key: 'stats',
                  render: (s) => (
                    <span className="font-mono tabular-nums text-xs text-[var(--text-secondary)]">
                      {s.exerciseCount} ej. · <strong className="text-[var(--text-primary)]">{s.totalVolume.toLocaleString('es-CL')} kg</strong>
                    </span>
                  )
                }
              ]}
              getSwipeActions={(s) => ({
                right: { label: 'Ver', icon: <Eye size={16} />, onClick: () => setSelectedSession(s), color: '#155EFB' }
              })}
              emptyMessage="No se encontraron sesiones."
              onCardClick={(s) => setSelectedSession(s)}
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
        </>
      )}

      {/* Session Detail Modal */}
      <Modal
        isOpen={!!selectedSession}
        onClose={() => setSelectedSession(null)}
        title={selectedSession ? `Resumen — ${selectedSession.studentName}` : ''}
        size="lg"
      >
        {selectedSession && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 divide-x divide-[var(--border)] bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl py-3.5">
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                  {selectedSession.exerciseCount}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">Ejercicios</div>
              </div>
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                  {selectedSession.totalSets}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">Series</div>
              </div>
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--accent)]">
                  {selectedSession.totalVolume.toLocaleString('es-CL')}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">Kg totales</div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-xs text-[var(--text-muted)] uppercase tracking-[0.08em]">
                Detalle por ejercicio
              </h4>
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl overflow-hidden">
                {selectedSession.exercises.map((ex, idx) => (
                  <div key={idx} className="p-3.5 bg-[var(--surface)]">
                    <div className="flex items-baseline justify-between mb-2 gap-3">
                      <span className="font-semibold text-sm text-[var(--text-primary)]">{ex.name}</span>
                      <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums shrink-0">
                        {ex.sets.length} series
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-1">
                      <span>Serie</span>
                      <span>Peso × Reps</span>
                      <span className="text-right">RPE</span>
                    </div>
                    {ex.sets.map((set, setIdx) => (
                      <div
                        key={setIdx}
                        className="grid grid-cols-3 gap-2 text-sm py-1 border-t border-[var(--border)]/60 font-mono tabular-nums"
                      >
                        <span className="text-[var(--text-muted)]">{setIdx + 1}</span>
                        <span className="font-medium text-[var(--text-primary)]">{set.weight} kg × {set.reps}</span>
                        <span className="text-right text-[var(--text-secondary)]">{set.rpe > 0 ? `@${set.rpe}` : '—'}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="text-center text-xs text-[var(--text-muted)] font-mono">
              {formatDate(selectedSession.date)}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SessionHistory;
