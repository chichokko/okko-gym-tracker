import React, { useState, useEffect, useRef, useMemo } from 'react';
import { User } from '../../../types';
import { Card, LoadingOverlay, EmptyState, Modal, Input, Button, IconButton, toast } from '../../ui';
import { Calendar, TrendingUp, Dumbbell, Trophy, Search, Share2, Loader2, Flame, AlertTriangle, Info, Check, CalendarRange } from 'lucide-react';
import * as DataService from '../../../services/dataService';
import {
  processStats, getExerciseProgress, getAllPerformedExercises, getPersonalRecords, getStrengthGain, getOkkoScore,
  mergeExerciseSeries, toFlatComparison, parsePlanDurationWeeks,
  StudentStats, PersonalRecord, ComparisonSeries, PlanScoreInfo,
  STRENGTH_WINDOWS, StrengthWindowKey, formatPct
} from '../../../utils/gymMetrics';
import { SafeChart } from './SafeChart';
import { ProgressExportCard } from './ProgressExportCard';
import { toPng } from 'html-to-image';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  LineChart, Line, ScatterChart, Scatter, ZAxis
} from 'recharts';
import { getSavedAccentConfig, resolveAccentTokens } from '../../../utils/theme';

const MAX_COMPARE = 3;
const DAY_MS = 24 * 3600 * 1000;

const toDateInput = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

type WindowChoice = StrengthWindowKey | 'custom';

const useCurrentAccentHex = (): string => {
  const readAccent = () => {
    const saved = getSavedAccentConfig();
    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    return resolveAccentTokens(saved, isDark).accent;
  };

  const [accentHex, setAccentHex] = useState<string>(readAccent);

  useEffect(() => {
    const sync = () => setAccentHex(readAccent());
    window.addEventListener('okko-accent-updated', sync);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => {
      window.removeEventListener('okko-accent-updated', sync);
      observer.disconnect();
    };
  }, []);

  return accentHex;
};

const ScoreRing: React.FC<{ score: number; color: string; size?: number }> = ({ score, color, size = 56 }) => {
  const radius = size / 2 - 5;
  const circumference = 2 * Math.PI * radius;
  const filled = (score / 100) * circumference;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={radius} strokeWidth="5.5" fill="none" stroke="var(--surface-subtle)" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth="5.5"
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
        fontSize={size * 0.28}
        fontWeight="700"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        {score}
      </text>
    </svg>
  );
};

const chartTooltipStyle: React.CSSProperties = {
  backgroundColor: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: '10px',
  boxShadow: '0 8px 24px -4px rgba(15, 23, 42, 0.14)',
  color: 'var(--text-primary)',
  fontSize: '12px',
  padding: '8px 12px',
};

const chartLabelStyle: React.CSSProperties = {
  color: 'var(--text-secondary)',
  fontSize: '11px',
  fontWeight: 600,
  marginBottom: '2px',
};

const StudentDashboard: React.FC<{ user: User }> = ({ user }) => {
  const accentHex = useCurrentAccentHex();
  const seriesColors = useMemo(() => [accentHex, '#10b981', '#f97316'], [accentHex]);

  const [sessions, setSessions] = useState<DataService.CompletedSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [planInfo, setPlanInfo] = useState<PlanScoreInfo | null>(null);
  const [coachName, setCoachName] = useState<string | null>(null);

  // Chart State
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);
  const [pendingSelection, setPendingSelection] = useState<string[]>([]);
  const [exerciseOptions, setExerciseOptions] = useState<string[]>([]);
  const [chartMode, setChartMode] = useState<'1rm' | 'volume' | 'rpe'>('1rm');
  const [exercisePickerOpen, setExercisePickerOpen] = useState(false);
  const [exSearchTerm, setExSearchTerm] = useState('');
  const [exporting, setExporting] = useState(false);
  const exportCardRef = useRef<HTMLDivElement>(null);
  const [windowChoice, setWindowChoice] = useState<WindowChoice>(() => {
    const saved = localStorage.getItem('okko_strength_window');
    if (saved === 'custom') return 'custom';
    return saved === '2v2' || saved === '4v4' || saved === '8v8' ? saved : '4v4';
  });
  const [customFrom, setCustomFrom] = useState<string>(() => toDateInput(new Date(Date.now() - 56 * DAY_MS)));
  const [customTo, setCustomTo] = useState<string>(() => toDateInput(new Date()));

  const records = useMemo(() => getPersonalRecords(sessions), [sessions]);

  const range = useMemo(() => {
    if (windowChoice === 'custom') {
      const from = customFrom ? new Date(`${customFrom}T00:00:00`) : null;
      const to = customTo ? new Date(`${customTo}T23:59:59`) : null;
      return {
        from: from && !isNaN(from.getTime()) ? from : new Date(Date.now() - 56 * DAY_MS),
        to: to && !isNaN(to.getTime()) ? to : new Date()
      };
    }
    const totalWeeks = STRENGTH_WINDOWS[windowChoice].weeks * 2;
    return { from: new Date(Date.now() - totalWeeks * 7 * DAY_MS), to: new Date() };
  }, [windowChoice, customFrom, customTo]);

  const gainWeeks = useMemo(() => {
    if (windowChoice === 'custom') {
      const spanDays = (range.to.getTime() - range.from.getTime()) / DAY_MS;
      return Math.max(1, Math.round(spanDays / 7 / 2));
    }
    return STRENGTH_WINDOWS[windowChoice].weeks;
  }, [windowChoice, range]);

  const strengthGain = useMemo(
    () =>
      getStrengthGain(
        sessions,
        gainWeeks,
        planInfo && planInfo.exercises.length > 0 ? planInfo.exercises : undefined
      ),
    [sessions, gainWeeks, planInfo]
  );
  const okkoScore = useMemo(() => getOkkoScore(sessions, strengthGain, planInfo), [sessions, strengthGain, planInfo]);

  const currentPrs = useMemo(() => {
    const map = new Map<string, PersonalRecord>();
    records.forEach(r => {
      if (!map.has(r.exercise)) map.set(r.exercise, r);
    });
    return Array.from(map.values());
  }, [records]);

  const series = useMemo<ComparisonSeries[]>(
    () =>
      selectedExercises.map((name, i) => ({
        key: String(i),
        name,
        color: seriesColors[i % seriesColors.length],
        data: getExerciseProgress(sessions, name).filter(d => d.rawDate >= range.from && d.rawDate <= range.to)
      })),
    [sessions, selectedExercises, range, seriesColors]
  );
  const comparisonData = useMemo(() => mergeExerciseSeries(series), [series]);
  const modeData = useMemo(
    () => toFlatComparison(comparisonData, series, chartMode === '1rm' ? 'rm' : chartMode === 'volume' ? 'volume' : 'rpe'),
    [comparisonData, series, chartMode]
  );
  const xTickInterval = useMemo(() => Math.max(1, Math.ceil(modeData.length / 8)), [modeData.length]);

  const filteredExercises = !exSearchTerm
    ? exerciseOptions
    : exerciseOptions.filter(e => e.toLowerCase().includes(exSearchTerm.toLowerCase()));

  useEffect(() => {
    loadData();
  }, [user.id]);

  const loadData = async () => {
    setLoading(true);
    setLoadProgress(10);
    let completed = 0;
    const total = 4;
    const track = <T,>(promise: Promise<T>) =>
      promise.finally(() => {
        completed += 1;
        setLoadProgress(Math.round((completed / total) * 100));
      });

    const [data, planDetail, allExercises, coach] = await Promise.all([
      track(DataService.getCompletedSessions(user.id)),
      track(DataService.getStudentPlanDetail(user.id)),
      track(DataService.getExercises()),
      track(DataService.getStudentCoachName(user.id))
    ]);
    setSessions(data);
    setStats(processStats(data));
    setCoachName(coach);

    const performed = getAllPerformedExercises(data);
    setExerciseOptions(performed);
    setSelectedExercises(prev => {
      const kept = prev.filter(e => performed.includes(e));
      return kept.length > 0 ? kept.slice(0, MAX_COMPARE) : (performed[0] ? [performed[0]] : []);
    });

    if (planDetail) {
      const nameById = new Map(allExercises.map(e => [e.id, e.name]));
      const planExerciseNames = [
        ...new Set(planDetail.exerciseIds.map(id => nameById.get(id)).filter((n): n is string => Boolean(n)))
      ];
      setPlanInfo({
        days: planDetail.dayCount,
        durationWeeks: parsePlanDurationWeeks(planDetail.duration),
        hasPlan: true,
        exercises: planExerciseNames
      });
    } else {
      setPlanInfo(null);
    }

    setLoading(false);
  };

  const changeWindow = (choice: WindowChoice) => {
    setWindowChoice(choice);
    localStorage.setItem('okko_strength_window', choice);
  };

  const windowInfoText =
    windowChoice === 'custom'
      ? `${customFrom ? new Date(`${customFrom}T00:00:00`).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }) : '—'} → ${customTo ? new Date(`${customTo}T00:00:00`).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }) : '—'}`
      : `Últimas ${STRENGTH_WINDOWS[windowChoice].weeks * 2} semanas (${windowChoice})`;

  const openPicker = () => {
    setPendingSelection(selectedExercises);
    setExSearchTerm('');
    setExercisePickerOpen(true);
  };

  const closePicker = () => {
    setExercisePickerOpen(false);
    setExSearchTerm('');
  };

  const togglePending = (ex: string) => {
    setPendingSelection(prev =>
      prev.includes(ex)
        ? prev.filter(e => e !== ex)
        : prev.length >= MAX_COMPARE
          ? prev
          : [...prev, ex]
    );
  };

  const confirmSelection = () => {
    setSelectedExercises(pendingSelection);
    closePicker();
  };

  const handleExport = async () => {
    const card = exportCardRef.current;
    if (!card || exporting) return;
    setExporting(true);

    const originalStyle = { top: card.style.top, left: card.style.left, zIndex: card.style.zIndex };
    card.style.top = '0';
    card.style.left = '0';
    card.style.zIndex = '9999';

    try {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      const baseOptions = {
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: '#0B1220',
      };

      let fontEmbedCSS: string | undefined;
      try {
        const res = await fetch(
          'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&family=Martian+Mono:wght@500;600;700&display=swap'
        );
        if (res.ok) {
          fontEmbedCSS = await res.text();
        }
      } catch {
        fontEmbedCSS = undefined;
      }

      const dataUrl = await toPng(
        card,
        fontEmbedCSS
          ? { ...baseOptions, fontEmbedCSS }
          : { ...baseOptions, skipFonts: true }
      );

      const link = document.createElement('a');
      link.download = `progreso-${user.name.split(' ')[0].toLowerCase()}-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      toast.success('Resumen exportado como imagen');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Error al exportar la imagen');
    } finally {
      card.style.top = originalStyle.top;
      card.style.left = originalStyle.left;
      card.style.zIndex = originalStyle.zIndex;
      setExporting(false);
    }
  };

  if (loading) return <LoadingOverlay message="Cargando tu progreso..." progress={loadProgress} variant="circle" />;

  if (sessions.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            Hola, {user.name}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">Bienvenido a OKKO Gym Tracker.</p>
        </div>
        <EmptyState
          icon={Dumbbell}
          message="Aún no tienes sesiones registradas."
          action={<span className="text-xs text-[var(--text-muted)]">Pide a tu entrenador que registre tu primera sesión.</span>}
        />
      </div>
    );
  }

  const planDays = planInfo?.hasPlan && planInfo.days > 0 ? planInfo.days : null;
  const weekPct = planDays ? Math.min(100, ((stats?.sessionsThisWeek ?? 0) / planDays) * 100) : 0;

  return (
    <div className="space-y-7 pb-8">
      {/* Header */}
      <div className="flex items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-tight">
            Hola, {user.name}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Resumen de rendimiento y evolución de cargas.
          </p>
        </div>
        <IconButton
          onClick={handleExport}
          disabled={exporting}
          title="Exportar resumen (PNG)"
          aria-label="Exportar resumen como imagen"
          className="border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)] hover:text-[var(--accent)] shrink-0"
        >
          {exporting ? <Loader2 size={18} className="animate-spin" /> : <Share2 size={18} />}
        </IconButton>
      </div>

      {/* Global progress window */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <span className="text-[11px] uppercase font-semibold tracking-[0.07em] text-[var(--text-muted)] flex items-center gap-1.5">
          <CalendarRange size={14} className="text-[var(--accent)]" /> Ventana de progreso
          <span title={windowChoice === 'custom' ? 'Rango de fechas personalizado' : STRENGTH_WINDOWS[windowChoice].desc}>
            <Info size={12} className="text-[var(--text-muted)]" />
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-[var(--surface-subtle)] border border-[var(--border)] p-1 rounded-xl">
            {(['2v2', '4v4', '8v8', 'custom'] as const).map(choice => (
              <button
                key={choice}
                type="button"
                title={choice === 'custom' ? 'Rango de fechas personalizado' : STRENGTH_WINDOWS[choice].desc}
                onClick={() => changeWindow(choice)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  windowChoice === choice
                    ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                {choice === 'custom' ? 'Personalizado' : choice}
              </button>
            ))}
          </div>
          {windowChoice === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customFrom}
                max={customTo}
                onChange={e => setCustomFrom(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
              <span className="text-[var(--text-muted)] text-xs">→</span>
              <input
                type="date"
                value={customTo}
                min={customFrom}
                onChange={e => setCustomTo(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] text-xs font-mono text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}
        </div>
      </div>

      {/* KPI Row — clean single-elevation Athletic Utilitarian cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Weekly sessions */}
        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Esta semana
            </span>
            <Calendar size={15} className="text-[var(--accent)]" />
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono tabular-nums text-3xl font-bold text-[var(--text-primary)] leading-none">
                {stats?.sessionsThisWeek ?? 0}
              </span>
              {planDays && (
                <span className="font-mono tabular-nums text-sm text-[var(--text-muted)]">/ {planDays}</span>
              )}
            </div>
            {planDays ? (
              <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                  style={{ width: `${weekPct}%` }}
                />
              </div>
            ) : null}
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            {planDays
              ? `vs ${stats?.sessionsLastWeek ?? 0} la semana pasada`
              : `Sin plan activo · ${stats?.sessionsLastWeek ?? 0} la sem. pasada`}
          </span>
        </Card>

        {/* Streak */}
        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Racha
            </span>
            <Flame size={15} className="text-[var(--warning)]" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono tabular-nums text-3xl font-bold text-[var(--text-primary)] leading-none">
              {stats?.streakCurrent ?? 0}
            </span>
            <span className="text-sm text-[var(--text-muted)]">
              {(stats?.streakCurrent ?? 0) === 1 ? 'semana' : 'semanas'}
            </span>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            Mejor racha:{' '}
            <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
              {stats?.streakBest ?? 0}
            </span>{' '}
            {(stats?.streakBest ?? 0) === 1 ? 'semana' : 'semanas'}
          </span>
        </Card>

        {/* OKKO Score */}
        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              OKKO Score
            </span>
            <Trophy size={15} style={{ color: okkoScore?.zone?.color ?? 'var(--text-muted)' }} />
          </div>
          {okkoScore && okkoScore.score !== null && okkoScore.zone ? (
            <>
              <div className="flex items-center gap-3">
                <ScoreRing score={okkoScore.score} color={okkoScore.zone.color} size={52} />
                <div className="min-w-0">
                  <div className="font-display font-bold text-base leading-tight truncate" style={{ color: okkoScore.zone.color }}>
                    {okkoScore.zone.label}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                    {okkoScore.score}/100 pts
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                {okkoScore.breakdown.map(b => (
                  <div key={b.label} className="space-y-0.5">
                    <div className="flex justify-between text-[10px] leading-none">
                      <span className="text-[var(--text-secondary)]">{b.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-[var(--text-muted)]">
                        {b.pts}/{b.max}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.min(100, (b.pts / b.max) * 100)}%`, backgroundColor: b.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <span className="font-mono text-3xl font-bold text-[var(--text-muted)] leading-none">—</span>
              <span className="text-xs text-[var(--text-secondary)]">Necesita más historial.</span>
            </>
          )}
        </Card>

        {/* Strength Gain */}
        <Card className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Ganancia de fuerza
            </span>
            <TrendingUp size={15} className="text-[var(--success)]" />
          </div>
          {strengthGain.hasData ? (
            <>
              <span
                className={`font-mono tabular-nums text-3xl font-bold leading-none ${
                  (strengthGain.pct ?? 0) >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                }`}
              >
                {formatPct(strengthGain.pct ?? 0)}
              </span>
              <span className="text-xs text-[var(--text-secondary)] truncate">{windowInfoText}</span>
            </>
          ) : (
            <>
              <span className="font-mono text-3xl font-bold text-[var(--text-muted)] leading-none">—</span>
              <span className="text-xs text-[var(--text-secondary)]">Necesita más historial para esta ventana.</span>
            </>
          )}
        </Card>
      </div>

      {/* Warning for short comparison window */}
      {windowChoice === '2v2' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning-soft)] px-4 py-3 text-sm text-[var(--warning)]">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>
            Ventana corta (2v2 semanas): útil para detectar cambios recientes, pero sensible a variaciones puntuales. Usa 4v4 para mayor estabilidad.
          </span>
        </div>
      )}

      {/* Main Chart Section */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <TrendingUp size={19} className="text-[var(--accent)]" /> Progreso por ejercicio
          </h2>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
            <button
              type="button"
              onClick={openPicker}
              className="h-10 w-full sm:w-64 px-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-left hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Search size={15} className="text-[var(--text-muted)] shrink-0" />
              <span className="text-sm text-[var(--text-primary)] truncate">
                {selectedExercises.length === 0
                  ? 'Seleccionar ejercicio...'
                  : selectedExercises.length === 1
                    ? selectedExercises[0]
                    : `${selectedExercises.join(' · ')} (${selectedExercises.length})`}
              </span>
            </button>

            <div className="inline-flex bg-[var(--surface-subtle)] border border-[var(--border)] p-1 rounded-xl self-start">
              {(
                [
                  { id: '1rm', label: '1RM' },
                  { id: 'volume', label: 'Volumen' },
                  { id: 'rpe', label: 'RPE' },
                ] as const
              ).map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMode(m.id)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    chartMode === m.id
                      ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {series.length > 1 && (
          <div className="flex flex-wrap gap-4 px-1">
            {series.map(s => (
              <span key={s.key} className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                {s.name}
              </span>
            ))}
          </div>
        )}

        <Card className="p-4 sm:p-6">
          {series.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--text-secondary)]">
              Selecciona al menos un ejercicio para ver su gráfico.
            </p>
          ) : series.length === 1 ? (
            <SafeChart height={300}>
              {chartMode === '1rm' ? (
                <AreaChart data={series[0].data}>
                  <defs>
                    <linearGradient id="colorRm" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={accentHex} stopOpacity={0.26} />
                      <stop offset="95%" stopColor={accentHex} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} />
                  <YAxis hide domain={['dataMin - 5', 'dataMax + 5']} />
                  <Tooltip contentStyle={chartTooltipStyle} labelStyle={chartLabelStyle} />
                  <Area type="monotone" dataKey="rm" stroke={accentHex} strokeWidth={2.5} fillOpacity={1} fill="url(#colorRm)" name="1RM Estimado (kg)" />
                </AreaChart>
              ) : chartMode === 'volume' ? (
                <LineChart data={series[0].data}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} />
                  <YAxis hide />
                  <Tooltip contentStyle={chartTooltipStyle} labelStyle={chartLabelStyle} />
                  <Line type="monotone" dataKey="volume" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3.5, fill: '#10b981', strokeWidth: 0 }} name="Volumen Total (kg)" />
                </LineChart>
              ) : (
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} allowDuplicatedCategory={false} />
                  <YAxis type="number" dataKey="rpe" name="RPE" domain={[0, 10]} hide />
                  <ZAxis type="number" range={[90, 260]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3', stroke: 'var(--chart-grid)' }} contentStyle={chartTooltipStyle} labelStyle={chartLabelStyle} />
                  <Scatter name="RPE" data={series[0].data} fill="#f97316" shape="circle" />
                </ScatterChart>
              )}
            </SafeChart>
          ) : (
            <SafeChart height={300}>
              {chartMode === '1rm' || chartMode === 'volume' ? (
                <LineChart data={modeData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" interval={xTickInterval} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} />
                  <YAxis hide />
                  <Tooltip contentStyle={chartTooltipStyle} labelStyle={chartLabelStyle} />
                  {series.map(s => (
                    <Line
                      key={s.key}
                      type="monotone"
                      connectNulls
                      dataKey={s.key}
                      stroke={s.color}
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: s.color, strokeWidth: 0 }}
                      name={s.name}
                    />
                  ))}
                </LineChart>
              ) : (
                <ScatterChart data={modeData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="date" type="category" interval={xTickInterval} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--chart-axis)' }} allowDuplicatedCategory={false} />
                  {series.map(s => (
                    <YAxis key={s.key} yAxisId={s.key} type="number" dataKey={s.key} domain={[0, 10]} hide />
                  ))}
                  <ZAxis type="number" range={[90, 260]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3', stroke: 'var(--chart-grid)' }} contentStyle={chartTooltipStyle} labelStyle={chartLabelStyle} />
                  {series.map(s => (
                    <Scatter key={s.key} name={s.name} yAxisId={s.key} dataKey={s.key} fill={s.color} shape="circle" />
                  ))}
                </ScatterChart>
              )}
            </SafeChart>
          )}
        </Card>
      </section>

      {/* PRs + Consistency 2-column grid on desktop */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Personal Records */}
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
            <Trophy size={19} className="text-[var(--warning)]" /> Récords actuales
          </h2>
          <Card className="overflow-hidden">
            {currentPrs.length === 0 ? (
              <p className="p-8 text-center text-sm text-[var(--text-secondary)]">
                Aún no hay récords registrados.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {currentPrs.map(r => (
                  <div key={r.exercise} className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h5 className="font-semibold text-sm text-[var(--text-primary)] truncate capitalize">
                          {r.exercise}
                        </h5>
                        {r.isNew30d && (
                          <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--accent)] shrink-0">
                            Nuevo
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {r.date.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                    <div className="flex items-baseline gap-2.5 shrink-0 font-mono tabular-nums">
                      {r.deltaPct !== null && (
                        <span className={`text-xs font-semibold ${r.deltaPct >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                          {formatPct(r.deltaPct)}
                        </span>
                      )}
                      <span className="font-bold text-base text-[var(--text-primary)]">{r.kg} kg</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        {/* Consistency Heatmap + Recent Sessions */}
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
              <Calendar size={19} className="text-[var(--accent)]" /> Constancia
            </h2>
            <Card className="p-5">
              <p className="text-xs text-[var(--text-secondary)] mb-3.5">
                Días entrenados en los últimos 90 días
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: 90 }).map((_, i) => {
                  const d = new Date();
                  d.setDate(d.getDate() - (89 - i));
                  const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                  const hasSession = sessions.some(s => {
                    const sd = new Date(s.date);
                    return `${sd.getFullYear()}-${String(sd.getMonth() + 1).padStart(2, '0')}-${String(sd.getDate()).padStart(2, '0')}` === dateStr;
                  });
                  return (
                    <div
                      key={i}
                      title={dateStr}
                      className={`w-3.5 h-3.5 rounded-[3px] ${
                        hasSession ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)] border border-[var(--border)]/60'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex justify-end gap-2 items-center mt-3 text-[11px] text-[var(--text-muted)]">
                <span>Descanso</span>
                <div className="w-3 h-3 bg-[var(--surface-subtle)] border border-[var(--border)]/60 rounded-[3px]" />
                <div className="w-3 h-3 bg-[var(--accent)] rounded-[3px]" />
                <span>Entreno</span>
              </div>
            </Card>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] tracking-tight">
              Últimas sesiones
            </h2>
            <Card className="overflow-hidden">
              <div className="divide-y divide-[var(--border)]">
                {sessions.slice(0, 5).map(session => (
                  <div key={session.id} className="flex items-center gap-3.5 px-4 py-3">
                    <div className="w-11 h-11 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)] font-mono font-bold text-[11px] uppercase shrink-0">
                      {session.date.toLocaleDateString('es-CL', { weekday: 'short' })}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h5 className="font-semibold text-sm text-[var(--text-primary)] capitalize truncate">
                        {session.date.toLocaleDateString('es-CL', { day: 'numeric', month: 'long' })}
                      </h5>
                      <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                        {session.exerciseCount} ej. · {session.totalVolume.toLocaleString('es-CL')} kg
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--success)] shrink-0">
                      Completado
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </section>
        </div>
      </div>

      {/* Exercise Picker Modal */}
      <Modal
        isOpen={exercisePickerOpen}
        onClose={closePicker}
        title="Comparar ejercicios"
        size="sm"
      >
        <div className="space-y-3">
          <Input
            placeholder="Buscar ejercicio..."
            value={exSearchTerm}
            onChange={e => setExSearchTerm(e.target.value)}
          />
          <p className="text-xs text-[var(--text-muted)]">
            Elige hasta <span className="font-mono">{MAX_COMPARE}</span> ejercicios para comparar su progreso.
          </p>
          <div className="max-h-60 overflow-y-auto space-y-1">
            {filteredExercises.length === 0 ? (
              <p className="p-4 text-center text-[var(--text-secondary)] text-sm">No se encontraron ejercicios.</p>
            ) : (
              filteredExercises.map(ex => {
                const selected = pendingSelection.includes(ex);
                const atLimit = !selected && pendingSelection.length >= MAX_COMPARE;
                return (
                  <button
                    key={ex}
                    type="button"
                    disabled={atLimit}
                    onClick={() => togglePending(ex)}
                    className={`w-full flex items-center gap-3 text-left px-3.5 py-2.5 min-h-[44px] rounded-xl transition-colors border cursor-pointer ${
                      selected
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] font-medium text-[var(--text-primary)]'
                        : 'border-transparent hover:bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                    } ${atLimit ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        selected
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-strong)] bg-[var(--surface)]'
                      }`}
                    >
                      {selected && <Check size={13} strokeWidth={2.5} />}
                    </span>
                    <span className="text-sm truncate">{ex}</span>
                  </button>
                );
              })
            )}
          </div>
          <div className="flex gap-2.5 pt-2">
            <Button variant="secondary" className="flex-1" onClick={closePicker}>Cancelar</Button>
            <Button className="flex-1" disabled={pendingSelection.length === 0} onClick={confirmSelection}>
              Aplicar ({pendingSelection.length})
            </Button>
          </div>
        </div>
      </Modal>

      {/* Off-screen export canvas */}
      <ProgressExportCard
        ref={exportCardRef}
        studentName={user.name}
        coachName={coachName ?? undefined}
        stats={stats}
        series={series}
        comparisonData={comparisonData}
        okkoScore={okkoScore}
        planDays={planDays}
        strengthGain={strengthGain}
        strengthWindowLabel={windowChoice}
        accentColor={accentHex}
      />

      {exporting && (
        <div className="fixed inset-0 z-[10000] bg-[#0B1220]/95 flex flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-white" size={32} />
          <p className="text-white text-sm font-medium">Generando imagen de progreso...</p>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
