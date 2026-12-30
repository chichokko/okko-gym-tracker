import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Trophy,
  Flame,
  Calendar,
  Dumbbell,
  TrendingUp,
  TrendingDown,
  History,
} from 'lucide-react';
import { User } from '../../../types';
import { Card, Modal } from '../../ui';
import * as DataService from '../../../services/dataService';
import type { CompletedSession } from '../../../services/dataService';
import {
  processStats,
  getPersonalRecords,
  getStrengthGain,
  getOkkoScore,
  parsePlanDurationWeeks,
  StudentStats,
  PlanScoreInfo,
} from '../../../utils/gymMetrics';

interface StudentHomeProps {
  user: User;
}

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
    year: 'numeric',
  }).format(date);

const ScoreRing: React.FC<{ score: number; color: string; size?: number }> = ({
  score,
  color,
  size = 54,
}) => {
  const radius = size / 2 - 5;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * circumference;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth="5"
        fill="none"
        stroke="var(--surface-subtle)"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth="5"
        fill="none"
        stroke={color}
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x={size / 2}
        y={size / 2 + 1}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--text-primary)"
        fontSize={size * 0.29}
        fontWeight="700"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        {score}
      </text>
    </svg>
  );
};

const StudentHome: React.FC<StudentHomeProps> = ({ user }) => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<CompletedSession[]>([]);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [planInfo, setPlanInfo] = useState<PlanScoreInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailOpen, setDetailOpen] = useState(false);

  const unit = user.config?.unit || 'kg';
  const firstName = user.firstName || user.name.split(' ')[0] || 'Atleta';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      DataService.getCompletedSessions(user.id),
      DataService.getStudentPlanDetail(user.id),
      DataService.getExercises(),
    ])
      .then(([data, planDetail, allExercises]) => {
        if (cancelled) return;
        setSessions(data);
        setStats(processStats(data));
        if (planDetail) {
          const nameById = new Map(allExercises.map((e) => [e.id, e.name]));
          const planExerciseNames = [
            ...new Set(
              planDetail.exerciseIds
                .map((id) => nameById.get(id))
                .filter((n): n is string => Boolean(n))
            ),
          ];
          setPlanInfo({
            days: planDetail.dayCount,
            durationWeeks: parsePlanDurationWeeks(planDetail.duration),
            hasPlan: true,
            exercises: planExerciseNames,
          });
        } else {
          setPlanInfo(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSessions([]);
          setStats(null);
          setPlanInfo(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const strengthGain = useMemo(
    () =>
      getStrengthGain(
        sessions,
        4,
        planInfo && planInfo.exercises.length > 0 ? planInfo.exercises : undefined
      ),
    [sessions, planInfo]
  );

  const okkoScore = useMemo(
    () => getOkkoScore(sessions, strengthGain, planInfo),
    [sessions, strengthGain, planInfo]
  );

  const featuredPR = useMemo(() => {
    const records = getPersonalRecords(sessions);
    if (records.length === 0) return null;
    // Prefer the most recent record (already ordered or sort by date desc)
    const sorted = [...records].sort((a, b) => b.date.getTime() - a.date.getTime());
    return sorted[0];
  }, [sessions]);

  const lastSession = sessions[0] || null;
  const prevSession = sessions[1] || null;

  const volumeDelta = useMemo(() => {
    if (!lastSession || !prevSession) return null;
    const diff = lastSession.totalVolume - prevSession.totalVolume;
    const pct = prevSession.totalVolume > 0 ? (diff / prevSession.totalVolume) * 100 : null;
    return { diff: Math.round(diff), pct };
  }, [lastSession, prevSession]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            {formatToday()}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-tight mt-1">
            Hola, {firstName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/progreso')}
          className="inline-flex items-center justify-center gap-2 px-4 h-11 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] text-sm font-semibold transition-colors shrink-0 cursor-pointer"
        >
          Ver progreso <ArrowRight size={16} />
        </button>
      </header>

      {/* KPI Strip: OKKO Score / Streak / This Week */}
      <section aria-label="Resumen actual" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="p-5 flex items-center gap-4">
          {loading ? (
            <div className="w-[54px] h-[54px] rounded-full bg-[var(--surface-subtle)] animate-pulse shrink-0" />
          ) : okkoScore.hasData && okkoScore.score !== null && okkoScore.zone ? (
            <ScoreRing score={okkoScore.score} color={okkoScore.zone.color} />
          ) : (
            <div className="w-[54px] h-[54px] rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center font-mono text-sm font-bold text-[var(--text-muted)] shrink-0">
              —
            </div>
          )}
          <div className="min-w-0">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] block">
              OKKO Score
            </span>
            <div className="font-display text-lg font-bold text-[var(--text-primary)] mt-0.5 truncate">
              {loading
                ? 'Cargando...'
                : okkoScore.zone
                  ? okkoScore.zone.label
                  : 'Sin datos aún'}
            </div>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Racha actual
            </span>
            <Flame size={16} className="text-[var(--warning)]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-[var(--text-primary)]">
              {loading ? '—' : stats?.streakCurrent ?? 0}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {stats?.streakCurrent === 1 ? 'semana' : 'semanas'}
            </span>
          </div>
          {!loading && stats && stats.streakBest > 0 && (
            <span className="text-xs text-[var(--text-muted)] mt-1 font-mono tabular-nums">
              Mejor: {stats.streakBest} sem.
            </span>
          )}
        </Card>

        <Card className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Esta semana
            </span>
            <Calendar size={16} className="text-[var(--accent)]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-3xl font-bold text-[var(--text-primary)]">
              {loading ? '—' : stats?.sessionsThisWeek ?? 0}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              {stats?.sessionsThisWeek === 1 ? 'sesión' : 'sesiones'}
            </span>
          </div>
          {!loading && stats && (
            <span className="text-xs text-[var(--text-muted)] mt-1 font-mono tabular-nums">
              Anterior: {stats.sessionsLastWeek}
            </span>
          )}
        </Card>
      </section>

      {/* 2-Column Split: Last Session + Featured PR */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Last Session */}
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] tracking-tight">
                Última sesión
              </h2>
              {lastSession && (
                <span className="font-mono tabular-nums text-xs text-[var(--text-muted)]">
                  {formatSessionDate(lastSession.date)}
                </span>
              )}
            </div>

            {loading ? (
              <div className="h-24 rounded-xl bg-[var(--surface-subtle)] animate-pulse" />
            ) : !lastSession ? (
              <div className="py-8 text-center rounded-xl border border-dashed border-[var(--border)] space-y-2">
                <Dumbbell size={20} className="mx-auto text-[var(--text-muted)]" />
                <p className="text-sm text-[var(--text-secondary)]">
                  Cuando completes tu primera sesión verás tu resumen aquí.
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setDetailOpen(true)}
                className="w-full text-left p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer space-y-3"
              >
                <div className="grid grid-cols-3 divide-x divide-[var(--border)]">
                  <div className="pr-2">
                    <span className="font-martian text-[9px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] block">
                      Ejercicios
                    </span>
                    <span className="font-mono tabular-nums text-xl font-bold text-[var(--text-primary)]">
                      {lastSession.exerciseCount}
                    </span>
                  </div>
                  <div className="px-3">
                    <span className="font-martian text-[9px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] block">
                      Series
                    </span>
                    <span className="font-mono tabular-nums text-xl font-bold text-[var(--text-primary)]">
                      {lastSession.totalSets}
                    </span>
                  </div>
                  <div className="pl-3">
                    <span className="font-martian text-[9px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)] block">
                      Volumen
                    </span>
                    <span className="font-mono tabular-nums text-xl font-bold text-[var(--accent)]">
                      {lastSession.totalVolume.toLocaleString('es-CL')}
                    </span>
                  </div>
                </div>

                {volumeDelta && (
                  <div className="pt-2.5 border-t border-[var(--border)] flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">Vs. sesión anterior</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono tabular-nums font-semibold ${
                        volumeDelta.diff >= 0 ? 'text-[var(--success)]' : 'text-[var(--warning)]'
                      }`}
                    >
                      {volumeDelta.diff >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                      {volumeDelta.diff >= 0 ? '+' : ''}
                      {volumeDelta.diff.toLocaleString('es-CL')} {unit}
                      {volumeDelta.pct !== null && ` (${volumeDelta.diff >= 0 ? '+' : ''}${Math.round(volumeDelta.pct)}%)`}
                    </span>
                  </div>
                )}
              </button>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
            {lastSession ? (
              <button
                type="button"
                onClick={() => setDetailOpen(true)}
                className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer min-h-[32px]"
              >
                Ver detalle
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => navigate('/historial')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:opacity-80 cursor-pointer min-h-[32px]"
            >
              <History size={14} /> Ver historial
            </button>
          </div>
        </Card>

        {/* Featured PR */}
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] tracking-tight">
                Récord destacado
              </h2>
              <Trophy size={16} className="text-[var(--warning)]" />
            </div>

            {loading ? (
              <div className="h-24 rounded-xl bg-[var(--surface-subtle)] animate-pulse" />
            ) : !featuredPR ? (
              <div className="py-8 text-center rounded-xl border border-dashed border-[var(--border)] space-y-2">
                <Trophy size={20} className="mx-auto text-[var(--text-muted)]" />
                <p className="text-sm text-[var(--text-secondary)]">
                  Registra más entrenamientos para destacar tus récords personales.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-2">
                <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] block">
                  {featuredPR.exercise}
                </span>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono tabular-nums text-4xl font-bold text-[var(--text-primary)] tracking-tight">
                    {featuredPR.kg} {unit}
                  </span>
                  {featuredPR.deltaPct !== null && (
                    <span className="font-mono tabular-nums text-sm font-semibold text-[var(--success)]">
                      {featuredPR.deltaPct >= 0 ? '+' : ''}
                      {featuredPR.deltaPct.toFixed(1)}%
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                  {formatSessionDate(featuredPR.date)}
                  {featuredPR.isNew30d && ' · Nuevo en los últimos 30 días'}
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => navigate('/progreso')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:opacity-80 cursor-pointer min-h-[32px]"
            >
              Ver todos los PRs <ArrowRight size={14} />
            </button>
          </div>
        </Card>
      </div>

      {/* Last Session Detail Modal */}
      <Modal
        isOpen={detailOpen && !!lastSession}
        onClose={() => setDetailOpen(false)}
        title={lastSession ? `Sesión del ${formatSessionDate(lastSession.date)}` : ''}
        size="lg"
      >
        {lastSession && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 divide-x divide-[var(--border)] bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl py-3.5">
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                  {lastSession.exerciseCount}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">Ejercicios</div>
              </div>
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                  {lastSession.totalSets}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">Series</div>
              </div>
              <div className="text-center px-2">
                <div className="font-mono tabular-nums text-2xl font-bold text-[var(--accent)]">
                  {lastSession.totalVolume.toLocaleString('es-CL')}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">{unit} totales</div>
              </div>
            </div>

            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl overflow-hidden">
              {lastSession.exercises.map((ex, idx) => (
                <div key={idx} className="p-3.5 bg-[var(--surface)]">
                  <div className="flex items-baseline justify-between mb-2 gap-3">
                    <span className="font-semibold text-sm text-[var(--text-primary)]">{ex.name}</span>
                    <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums shrink-0">
                      {ex.sets.length} series
                    </span>
                  </div>
                  {ex.sets.map((set, setIdx) => (
                    <div
                      key={setIdx}
                      className="grid grid-cols-3 gap-2 text-sm py-1 border-t border-[var(--border)]/60 font-mono tabular-nums"
                    >
                      <span className="text-[var(--text-muted)]">{setIdx + 1}</span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {set.weight} {unit} × {set.reps}
                      </span>
                      <span className="text-right text-[var(--text-secondary)]">
                        {set.rpe > 0 ? `@${set.rpe}` : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentHome;
