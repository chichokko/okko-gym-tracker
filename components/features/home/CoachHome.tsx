import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Users,
  ClipboardList,
  Copy,
  Play,
  ArrowRight,
  RefreshCw,
  Loader2,
  Dumbbell,
  WifiOff,
  History,
} from 'lucide-react';
import { User } from '../../../types';
import { Card, toast } from '../../ui';
import { useGymData } from '../../../context/GymContext';
import { useSessionStore } from '../../../store/useSessionStore';
import { useOnlineStatus } from '../../../hooks/useOnlineStatus';
import * as DataService from '../../../services/dataService';
import type { CompletedSession } from '../../../services/dataService';

interface CoachHomeProps {
  user: User;
}

const startOfWeek = (d: Date): Date => {
  const s = new Date(d);
  s.setHours(0, 0, 0, 0);
  s.setDate(s.getDate() - s.getDay());
  return s;
};

const formatToday = () =>
  new Intl.DateTimeFormat('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

const formatSessionDate = (date: Date) =>
  new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
  }).format(date);

const CoachHome: React.FC<CoachHomeProps> = ({ user }) => {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { students } = useGymData();
  const activeSessionsMap = useSessionStore((s) => s.activeSessions);
  const pendingQueue = useSessionStore((s) => s.pendingSyncQueue);
  const removeFromSyncQueue = useSessionStore((s) => s.removeFromSyncQueue);

  const activeSessions = useMemo(() => Object.values(activeSessionsMap), [activeSessionsMap]);
  const [recentSessions, setRecentSessions] = useState<CompletedSession[]>([]);
  const [allSessions, setAllSessions] = useState<CompletedSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const syncingRef = useRef(false);

  const unit = user.config?.unit || 'kg';
  const firstName = user.firstName || user.name.split(' ')[0] || 'Coach';

  useEffect(() => {
    let cancelled = false;
    setLoadingSessions(true);
    DataService.getCompletedSessions()
      .then((data) => {
        if (cancelled) return;
        setAllSessions(data);
        setRecentSessions(data.slice(0, 5));
      })
      .catch(() => {
        if (!cancelled) {
          setAllSessions([]);
          setRecentSessions([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSessions(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const weeklySummary = useMemo(() => {
    const weekStart = startOfWeek(new Date());
    const thisWeek = allSessions.filter((s) => new Date(s.date) >= weekStart);
    const totalVolume = thisWeek.reduce((acc, s) => acc + s.totalVolume, 0);
    const uniqueStudents = new Set(thisWeek.map((s) => s.studentId));
    return {
      sessionsCount: thisWeek.length,
      totalVolume: Math.round(totalVolume),
      activeAthletes: uniqueStudents.size,
    };
  }, [allSessions]);

  const handleCopyCode = () => {
    if (!user.coachCode) return;
    navigator.clipboard?.writeText(user.coachCode).then(
      () => toast.success('Código de entrenador copiado'),
      () => toast.info(`Código: ${user.coachCode}`)
    );
  };

  const handleSyncQueue = useCallback(async () => {
    if (syncingRef.current || !navigator.onLine) {
      if (!navigator.onLine) toast.warning('Sin conexión para sincronizar');
      return;
    }
    const queue = useSessionStore.getState().pendingSyncQueue;
    if (queue.length === 0) return;

    syncingRef.current = true;
    setSyncing(true);
    let synced = 0;

    for (const session of queue) {
      try {
        await DataService.saveSession({
          id: '',
          studentId: session.student.id,
          coachId: '',
          date: new Date(session.startTime),
          active: false,
          exercises: session.exercises,
        });
        removeFromSyncQueue(session.internalId);
        synced += 1;
      } catch {
        break;
      }
    }

    syncingRef.current = false;
    setSyncing(false);

    if (synced > 0) {
      toast.success(
        synced === 1 ? '1 sesión sincronizada' : `${synced} sesiones sincronizadas`
      );
      DataService.getCompletedSessions()
        .then((data) => {
          setAllSessions(data);
          setRecentSessions(data.slice(0, 5));
        })
        .catch(() => {});
    } else {
      toast.error('No se pudieron sincronizar las sesiones');
    }
  }, [removeFromSyncQueue]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Coach Code */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {formatToday()}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-tight mt-1">
            Hola, {firstName}
          </h1>
        </div>

        {user.coachCode && (
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center justify-between sm:justify-center gap-3 px-4 h-11 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer shrink-0"
            title="Copiar código de entrenador"
            aria-label="Copiar código de entrenador"
          >
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Código
            </span>
            <span className="font-mono font-bold text-sm tracking-wider text-[var(--accent)]">
              {user.coachCode}
            </span>
            <Copy size={14} className="text-[var(--text-muted)] shrink-0" />
          </button>
        )}
      </header>

      {/* Quick Launchers (Focal Anchor) */}
      <section aria-label="Accesos rápidos" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => navigate('/logger', { state: { openSetup: true } })}
          className="group p-5 min-h-[104px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] border border-transparent text-left flex flex-col justify-between transition-all duration-150 active:scale-[0.99] hover:bg-[var(--accent-hover)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
        >
          <div className="flex items-center justify-between w-full">
            <Plus size={22} strokeWidth={2.2} />
            <ArrowRight size={16} className="opacity-80 transition-transform duration-150 group-hover:translate-x-0.5" />
          </div>
          <div className="mt-4">
            <div className="font-display text-base font-bold leading-tight">
              Nueva sesión
            </div>
            <div className="text-xs opacity-85 mt-0.5">
              Iniciar entreno en vivo
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/alumnos')}
          className="group p-5 min-h-[104px] rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <div className="flex items-center justify-between w-full">
            <Users size={20} strokeWidth={1.85} className="text-[var(--accent)]" />
            <ArrowRight size={16} className="text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5" />
          </div>
          <div className="mt-4">
            <div className="font-display text-base font-bold text-[var(--text-primary)] leading-tight">
              Alumnos
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5 font-mono tabular-nums">
              {students.length} {students.length === 1 ? 'vinculado' : 'vinculados'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/planificacion')}
          className="group p-5 min-h-[104px] rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-left flex flex-col justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <div className="flex items-center justify-between w-full">
            <ClipboardList size={20} strokeWidth={1.85} className="text-[var(--accent)]" />
            <ArrowRight size={16} className="text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5" />
          </div>
          <div className="mt-4">
            <div className="font-display text-base font-bold text-[var(--text-primary)] leading-tight">
              Planificación
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              Planes y rutinas
            </div>
          </div>
        </button>
      </section>

      {/* Weekly Summary Strip (single elevation, hairline dividers) */}
      <Card className="p-0 overflow-hidden">
        <div className="grid grid-cols-3 divide-x divide-[var(--border)]">
          <div className="p-4 sm:p-5">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] block truncate">
              Semana
            </span>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
              {loadingSessions ? '—' : weeklySummary.sessionsCount}
            </div>
            <span className="text-xs text-[var(--text-secondary)]">sesiones</span>
          </div>
          <div className="p-4 sm:p-5">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] block truncate">
              Volumen
            </span>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1 truncate">
              {loadingSessions ? '—' : weeklySummary.totalVolume.toLocaleString('es-CL')}
            </div>
            <span className="text-xs text-[var(--text-secondary)]">{unit} totales</span>
          </div>
          <div className="p-4 sm:p-5">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] block truncate">
              Activos
            </span>
            <div className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
              {loadingSessions ? '—' : weeklySummary.activeAthletes}
            </div>
            <span className="text-xs text-[var(--text-secondary)]">alumnos</span>
          </div>
        </div>
      </Card>

      {/* 2-Column Split: Active / Offline & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Active Sessions & Offline Queue */}
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] tracking-tight">
                Sesiones activas y cola offline
              </h2>
              <span className="font-mono tabular-nums text-xs text-[var(--text-muted)]">
                {activeSessions.length} en curso
              </span>
            </div>

            {activeSessions.length === 0 ? (
              <div className="py-6 text-center rounded-xl border border-dashed border-[var(--border)] text-sm text-[var(--text-secondary)]">
                No tienes sesiones abiertas en este momento.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                {activeSessions.map((session) => {
                  const totalSets = session.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
                  const doneSets = session.exercises
                    .flatMap((ex) => ex.sets)
                    .filter((s) => s.weight > 0 || s.reps > 0).length;
                  return (
                    <button
                      key={session.internalId}
                      type="button"
                      onClick={() =>
                        navigate('/logger', { state: { focusStudentId: session.student.id } })
                      }
                      className="w-full py-3 min-h-[56px] flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-subtle)]/70 px-1.5 -mx-1.5 rounded-lg transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {session.student.name}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                          {session.routineName} ·{' '}
                          <span className="font-mono tabular-nums">
                            {doneSets}/{totalSets} series
                          </span>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] shrink-0">
                        <Play size={13} /> Retomar
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Offline Queue */}
            {pendingQueue.length > 0 && (
              <div className="pt-2 flex items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-2 text-[var(--warning)] font-medium min-w-0">
                  <WifiOff size={15} className="shrink-0" />
                  <span className="truncate">
                    {pendingQueue.length}{' '}
                    {pendingQueue.length === 1 ? 'sesión offline pendiente' : 'sesiones offline pendientes'}
                  </span>
                </div>
                {isOnline && (
                  <button
                    type="button"
                    onClick={() => void handleSyncQueue()}
                    disabled={syncing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    {syncing ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                    Sincronizar
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => navigate('/logger')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:opacity-80 cursor-pointer min-h-[32px]"
            >
              Ir a sesiones <ArrowRight size={14} />
            </button>
          </div>
        </Card>

        {/* Recent Activity */}
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] tracking-tight">
                Actividad reciente
              </h2>
              <span className="font-mono tabular-nums text-xs text-[var(--text-muted)]">
                Últimos 5
              </span>
            </div>

            {loadingSessions ? (
              <div className="space-y-3 py-1">
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="h-11 rounded-lg bg-[var(--surface-subtle)] animate-pulse" />
                ))}
              </div>
            ) : recentSessions.length === 0 ? (
              <div className="py-6 text-center rounded-xl border border-dashed border-[var(--border)] space-y-2">
                <Dumbbell size={20} className="mx-auto text-[var(--text-muted)]" />
                <p className="text-sm text-[var(--text-secondary)]">
                  {students.length === 0
                    ? 'Vincula tu primer alumno para ver actividad aquí.'
                    : 'Aún no hay entrenamientos finalizados.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
                {recentSessions.map((session) => (
                  <div
                    key={session.id}
                    className="py-3 min-h-[52px] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {session.studentName}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] font-mono tabular-nums mt-0.5">
                        {formatSessionDate(session.date)} · {session.exerciseCount} ej.
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)] shrink-0">
                      {session.totalVolume.toLocaleString('es-CL')} {unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => navigate('/alumnos', { state: { tab: 'historial' } })}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:opacity-80 cursor-pointer min-h-[32px]"
            >
              <History size={14} /> Ver historial
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default CoachHome;
