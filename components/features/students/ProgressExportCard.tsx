import React from 'react';
import {
  ExerciseStats, StudentStats, StrengthGain, ComparisonSeries, ComparisonPoint, OkkoScore, formatPct, toFlatComparison
} from '../../../utils/gymMetrics';
import {
  AreaChart, Area, LineChart, Line, ScatterChart, Scatter,
  XAxis, YAxis, ZAxis, CartesianGrid
} from 'recharts';

interface ProgressExportCardProps {
  studentName: string;
  coachName?: string;
  stats: StudentStats | null;
  series: ComparisonSeries[];
  comparisonData: ComparisonPoint[];
  okkoScore: OkkoScore | null;
  planDays: number | null;
  strengthGain?: StrengthGain;
  strengthWindowLabel?: string;
  accentColor?: string;
  generatedAt?: Date;
}

const CANVAS_W = 1080;
const CANVAS_H = 1920;
const PAD_X = 64;
const CHART_WIDTH = CANVAS_W - PAD_X * 2 - 48;

const FONT = `'Archivo', system-ui, sans-serif`;
const MONO = `'JetBrains Mono', monospace`;
const MARTIAN = `'Martian Mono', 'JetBrains Mono', monospace`;

const BG = '#0B1220';
const SURFACE = '#121C2E';
const BORDER = '#1F2D45';
const TEXT_MAIN = '#F8FAFC';
const TEXT_SUB = '#94A3B8';
const TEXT_DIM = '#64748B';

const OkkoLogoLight: React.FC<{ width?: number; accentColor: string }> = ({ width = 220, accentColor }) => (
  <svg width={width} viewBox="19.802 364.356 960.396 269.307" xmlns="http://www.w3.org/2000/svg">
    <g transform="matrix(1, 0, 0, 1, -103.224945, 102.505997)">
      <path d="M 531.575 302.144 C 530.575 301.444 531.075 299.944 532.275 299.944 L 598.775 299.944 C 608.975 299.944 618.975 303.144 627.175 309.144 L 716.975 374.344 L 716.975 314.344 C 716.975 306.344 723.475 299.944 731.375 299.944 L 767.575 299.944 C 768.275 299.944 768.775 300.544 768.775 301.144 L 768.775 493.844 C 768.775 494.544 768.175 495.044 767.575 495.044 L 731.375 495.044 C 723.375 495.044 716.975 488.544 716.975 480.644 L 716.975 420.444 L 627.275 485.744 C 618.975 491.744 608.975 495.044 598.775 495.044 L 532.275 495.044 C 531.075 495.044 530.575 493.544 531.575 492.844 L 657.675 399.444 C 658.975 398.444 658.975 396.544 657.675 395.544 L 531.575 302.144 Z" fill={accentColor} />
      <path d="M 397.475 299.844 L 463.975 299.844 C 474.175 299.844 484.075 303.144 492.375 309.144 L 607.475 393.744 C 609.975 395.544 609.975 399.344 607.475 401.144 L 492.375 485.744 C 484.175 491.744 474.175 495.044 463.975 495.044 L 397.475 495.044 C 396.275 495.044 395.775 493.544 396.775 492.844 L 523.075 399.144 C 524.175 398.344 524.175 396.744 523.075 395.844 L 396.775 302.144 C 395.775 301.344 396.275 299.844 397.475 299.844 Z" fill="#FFFFFF" />
      <path d="M 270.475 296.844 L 310.175 296.844 C 378.175 296.844 419.975 335.544 419.975 398.744 C 419.975 461.244 379.375 498.144 310.175 498.144 L 270.475 498.144 C 203.675 498.144 163.675 460.944 163.675 398.744 C 163.675 335.544 204.275 296.844 270.475 296.844 Z M 271.675 446.244 L 310.075 446.244 C 342.375 446.244 364.975 432.844 364.975 398.344 C 364.975 364.144 342.375 348.644 310.075 348.644 L 271.675 348.644 C 238.075 348.644 218.575 366.644 218.575 398.344 C 218.575 429.144 237.275 446.244 271.675 446.244 Z" fill={accentColor} />
      <path d="M 893.275 296.844 L 932.975 296.844 C 1000.98 296.844 1042.78 335.544 1042.78 398.744 C 1042.78 461.244 1002.17 498.144 932.975 498.144 L 893.275 498.144 C 826.475 498.144 786.475 460.944 786.475 398.744 C 786.575 335.544 827.075 296.844 893.275 296.844 Z M 894.475 446.244 L 932.875 446.244 C 965.175 446.244 987.775 432.844 987.775 398.344 C 987.775 364.144 965.175 348.644 932.875 348.644 L 894.475 348.644 C 860.975 348.644 841.375 366.644 841.375 398.344 C 841.475 429.144 860.075 446.244 894.475 446.244 Z" fill="#FFFFFF" />
    </g>
  </svg>
);

const ChartBlock: React.FC<{
  title: string;
  highlight?: string;
  highlightColor?: string;
  legend?: Array<{ name: string; color: string }>;
  compact?: boolean;
  children: React.ReactNode;
}> = ({ title, highlight, highlightColor = TEXT_MAIN, legend, compact = false, children }) => (
  <div
    style={{
      backgroundColor: SURFACE,
      border: `1px solid ${BORDER}`,
      borderRadius: 24,
      padding: compact ? '22px 24px 16px' : '28px 24px 20px',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, marginBottom: legend ? 12 : 16 }}>
      <div style={{ fontSize: compact ? 28 : 32, fontWeight: 700, color: TEXT_MAIN, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
        {title}
      </div>
      {highlight && (
        <div style={{ fontSize: compact ? 30 : 36, fontWeight: 700, color: highlightColor, fontFamily: MONO, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
          {highlight}
        </div>
      )}
    </div>
    {legend && (
      <div style={{ display: 'flex', gap: 24, marginBottom: 14, flexWrap: 'wrap' }}>
        {legend.map(l => (
          <span key={l.name} style={{ fontSize: 21, color: TEXT_SUB, display: 'flex', alignItems: 'center', gap: 10, fontWeight: 500 }}>
            <span style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: l.color, display: 'inline-block' }} />
            {l.name}
          </span>
        ))}
      </div>
    )}
    {children}
  </div>
);

const rpeScatterData = (series: ComparisonSeries, comparisonData: ComparisonPoint[]) =>
  comparisonData
    .filter(p => p[series.key] && (p[series.key] as ExerciseStats).rpe > 0)
    .map(p => ({ date: p.date, rpe: (p[series.key] as ExerciseStats).rpe }));

const maxMetric = (s: ComparisonSeries, field: 'rm' | 'volume'): number | null => {
  const vals = s.data.map(d => d[field]).filter(v => typeof v === 'number' && v > 0);
  return vals.length > 0 ? Math.max(...vals) : null;
};

export const ProgressExportCard = React.forwardRef<HTMLDivElement, ProgressExportCardProps>(
  ({
    studentName,
    coachName,
    stats,
    series,
    comparisonData,
    okkoScore,
    planDays,
    strengthGain,
    strengthWindowLabel = '4v4',
    accentColor = '#3B82F6',
    generatedAt = new Date()
  }, ref) => {
    const hasRpe = series.some(s => s.data.some(d => d.rpe > 0));
    const multi = series.length > 1;
    const chartCount = series.length > 0 ? (hasRpe ? 3 : 2) : 0;
    const compact = chartCount === 3;
    const chartHeight = compact ? 190 : 300;

    const streakWeeks = stats?.streakCurrent ?? 0;
    const sessionsWeek = stats?.sessionsThisWeek ?? 0;
    const weekPct = planDays ? Math.min(100, (sessionsWeek / planDays) * 100) : 0;
    const gainPct = strengthGain?.hasData ? (strengthGain.pct ?? 0) : null;
    const gainLabel = gainPct !== null ? formatPct(gainPct) : '—';
    const gainColor = gainPct !== null ? (gainPct >= 0 ? '#22C55E' : '#EF4444') : TEXT_DIM;
    const scoreValue = okkoScore?.score ?? null;
    const scoreColor = okkoScore?.zone?.color ?? TEXT_MAIN;

    const windowChip = strengthWindowLabel === 'custom' ? 'RANGO PERSONALIZADO' : `VENTANA ${strengthWindowLabel.toUpperCase()}`;
    const windowSub = strengthWindowLabel === 'custom'
      ? 'Rango elegido'
      : strengthWindowLabel === '2v2'
        ? '2 sem vs 2 previas'
        : strengthWindowLabel === '8v8'
          ? '8 sem vs 8 previas'
          : '4 sem vs 4 previas';

    const legend = multi ? series.map(s => ({ name: s.name, color: s.color })) : undefined;

    const singleChart = (mode: '1rm' | 'volume') => {
      const s = series[0];
      const data = s.data;
      const tickInterval = Math.max(0, Math.ceil(data.length / 5) - 1);
      const peak = maxMetric(s, mode === '1rm' ? 'rm' : 'volume');
      const peakLabel = peak !== null
        ? mode === '1rm'
          ? `MAX ${Math.round(peak)} kg`
          : `MAX ${Math.round(peak).toLocaleString('es-CL')} kg`
        : undefined;

      return (
        <ChartBlock
          title={mode === '1rm' ? `1RM · ${s.name}` : `Volumen · ${s.name}`}
          highlight={peakLabel}
          highlightColor={mode === '1rm' ? accentColor : '#22C55E'}
          compact={compact}
        >
          {mode === '1rm' ? (
            <AreaChart width={CHART_WIDTH} height={chartHeight} data={data} margin={{ top: 12, right: 16, left: 16, bottom: 4 }}>
              <defs>
                <linearGradient id="exportRmStory" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accentColor} stopOpacity={0.38} />
                  <stop offset="100%" stopColor={accentColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={BORDER} />
              <XAxis
                dataKey="date"
                interval={tickInterval}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 22, fill: TEXT_SUB, fontFamily: MONO }}
                dy={8}
              />
              <YAxis hide domain={['dataMin - 4', 'dataMax + 4']} />
              <Area
                type="monotone"
                dataKey="rm"
                stroke={accentColor}
                strokeWidth={6}
                fill="url(#exportRmStory)"
                dot={{ r: 6, fill: accentColor, stroke: BG, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          ) : (
            <LineChart width={CHART_WIDTH} height={chartHeight} data={data} margin={{ top: 12, right: 16, left: 16, bottom: 4 }}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={BORDER} />
              <XAxis
                dataKey="date"
                interval={tickInterval}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 22, fill: TEXT_SUB, fontFamily: MONO }}
                dy={8}
              />
              <YAxis hide />
              <Line
                type="monotone"
                dataKey="volume"
                stroke="#22C55E"
                strokeWidth={6}
                dot={{ r: 7, fill: '#22C55E', stroke: BG, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          )}
        </ChartBlock>
      );
    };

    const multiChart = (mode: '1rm' | 'volume') => {
      const field = mode === '1rm' ? 'rm' : 'volume';
      const flat = toFlatComparison(comparisonData, series, field);
      const tickInterval = Math.max(0, Math.ceil(flat.length / 5) - 1);
      return (
        <ChartBlock
          title={mode === '1rm' ? '1RM Estimado' : 'Volumen Total'}
          legend={legend}
          compact={compact}
        >
          <LineChart width={CHART_WIDTH} height={chartHeight} data={flat} margin={{ top: 12, right: 16, left: 16, bottom: 4 }}>
            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={BORDER} />
            <XAxis
              dataKey="date"
              interval={tickInterval}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 22, fill: TEXT_SUB, fontFamily: MONO }}
              dy={8}
            />
            <YAxis hide />
            {series.map(s => (
              <Line
                key={s.key}
                type="monotone"
                connectNulls
                dataKey={s.key}
                stroke={s.color}
                strokeWidth={6}
                dot={{ r: 7, fill: s.color, stroke: BG, strokeWidth: 2 }}
                name={s.name}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ChartBlock>
      );
    };

    const rpeFlat = toFlatComparison(comparisonData, series, 'rpe');
    const rpeTickInterval = Math.max(0, Math.ceil(rpeFlat.length / 5) - 1);

    const rpeChart = (
      <ChartBlock
        title={multi ? 'Esfuerzo (RPE)' : `RPE · ${series[0].name}`}
        legend={multi ? legend : undefined}
        compact={compact}
      >
        <ScatterChart
          width={CHART_WIDTH}
          height={chartHeight}
          data={multi ? rpeFlat : undefined}
          margin={{ top: 12, right: 16, left: 16, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={BORDER} />
          <XAxis
            dataKey="date"
            type="category"
            interval={rpeTickInterval}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 22, fill: TEXT_SUB, fontFamily: MONO }}
            allowDuplicatedCategory={false}
            dy={8}
          />
          {multi && series.map(s => (
            <YAxis key={s.key} yAxisId={s.key} type="number" dataKey={s.key} domain={[0, 10]} hide />
          ))}
          <ZAxis type="number" range={[180, 420]} />
          {multi
            ? series.map(s => (
                <Scatter key={s.name} name={s.name} yAxisId={s.key} dataKey={s.key} fill={s.color} shape="circle" isAnimationActive={false} />
              ))
            : <Scatter name={series[0].name} data={rpeScatterData(series[0], comparisonData)} fill="#FB923C" shape="circle" isAnimationActive={false} />}
        </ScatterChart>
      </ChartBlock>
    );

    return (
      <div
        ref={ref}
        style={{
          position: 'fixed',
          top: 0,
          left: -9999,
          width: CANVAS_W,
          height: CANVAS_H,
          backgroundColor: BG,
          color: TEXT_MAIN,
          overflow: 'hidden',
          pointerEvents: 'none',
          fontFamily: FONT,
          display: 'flex',
          flexDirection: 'column',
          padding: `64px ${PAD_X}px 52px`,
          boxSizing: 'border-box',
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 }}>
          <OkkoLogoLight width={220} accentColor={accentColor} />
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 22, fontFamily: MARTIAN, color: TEXT_SUB, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              {generatedAt.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
          </div>
        </div>

        {/* Hero athlete block */}
        <div style={{ borderTop: `4px solid ${accentColor}`, paddingTop: 28, marginBottom: 40 }}>
          <div style={{ fontSize: 21, fontFamily: MARTIAN, fontWeight: 600, color: accentColor, letterSpacing: '0.08em', marginBottom: 12 }}>
            {windowChip}
          </div>
          <div style={{ fontSize: 76, fontWeight: 800, color: TEXT_MAIN, letterSpacing: '-0.03em', lineHeight: 1.02 }}>
            {studentName}
          </div>
          {coachName && (
            <div style={{ fontSize: 26, color: TEXT_SUB, marginTop: 10, fontWeight: 500 }}>
              Coach · {coachName}
            </div>
          )}
        </div>

        {/* Strava-style Primary Hero Metrics */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 20,
            marginBottom: 20,
          }}
        >
          <div style={{ backgroundColor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 24, padding: '28px 30px' }}>
            <div style={{ fontSize: 20, fontFamily: MARTIAN, color: TEXT_SUB, letterSpacing: '0.06em', marginBottom: 14 }}>
              OKKO SCORE
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span style={{ fontSize: 96, fontWeight: 700, fontFamily: MONO, color: scoreValue !== null ? scoreColor : TEXT_DIM, lineHeight: 0.95, letterSpacing: '-0.04em' }}>
                {scoreValue !== null ? scoreValue : '—'}
              </span>
              {scoreValue !== null && (
                <span style={{ fontSize: 34, fontFamily: MONO, color: TEXT_DIM, fontWeight: 600 }}>/100</span>
              )}
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: scoreValue !== null ? scoreColor : TEXT_SUB, marginTop: 12 }}>
              {okkoScore?.zone?.label ?? 'Sin historial suficiente'}
            </div>
          </div>

          <div style={{ backgroundColor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 24, padding: '28px 30px' }}>
            <div style={{ fontSize: 20, fontFamily: MARTIAN, color: TEXT_SUB, letterSpacing: '0.06em', marginBottom: 14 }}>
              FUERZA
            </div>
            <div style={{ fontSize: 82, fontWeight: 700, fontFamily: MONO, color: gainColor, lineHeight: 1.02, letterSpacing: '-0.04em' }}>
              {gainLabel}
            </div>
            <div style={{ fontSize: 24, fontWeight: 500, color: TEXT_SUB, marginTop: 16 }}>
              {strengthGain?.hasData ? windowSub : 'Más historial requerido'}
            </div>
          </div>
        </div>

        {/* Condensed Secondary KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 20,
            marginBottom: 34,
          }}
        >
          <div style={{ backgroundColor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 24, padding: '24px 30px' }}>
            <div style={{ fontSize: 19, fontFamily: MARTIAN, color: TEXT_SUB, letterSpacing: '0.06em', marginBottom: 10 }}>
              ESTA SEMANA
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span style={{ fontSize: 64, fontWeight: 700, fontFamily: MONO, color: TEXT_MAIN, lineHeight: 1, letterSpacing: '-0.03em' }}>
                {sessionsWeek}
              </span>
              {planDays && (
                <span style={{ fontSize: 32, fontFamily: MONO, color: TEXT_DIM, fontWeight: 600 }}>/ {planDays}</span>
              )}
            </div>
            {planDays ? (
              <div style={{ height: 10, width: '100%', backgroundColor: BORDER, borderRadius: 99, overflow: 'hidden', marginTop: 16 }}>
                <div style={{ height: '100%', width: `${weekPct}%`, backgroundColor: accentColor, borderRadius: 99 }} />
              </div>
            ) : (
              <div style={{ fontSize: 22, color: TEXT_SUB, marginTop: 10 }}>
                vs {stats?.sessionsLastWeek ?? 0} sem. pasada
              </div>
            )}
          </div>

          <div style={{ backgroundColor: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 24, padding: '24px 30px' }}>
            <div style={{ fontSize: 19, fontFamily: MARTIAN, color: TEXT_SUB, letterSpacing: '0.06em', marginBottom: 10 }}>
              RACHA ACTUAL
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <span style={{ fontSize: 64, fontWeight: 700, fontFamily: MONO, color: TEXT_MAIN, lineHeight: 1, letterSpacing: '-0.03em' }}>
                {streakWeeks}
              </span>
              <span style={{ fontSize: 26, color: TEXT_SUB, fontWeight: 600 }}>
                {streakWeeks === 1 ? 'sem' : 'sems'}
              </span>
            </div>
            <div style={{ fontSize: 22, color: TEXT_SUB, marginTop: 12 }}>
              Mejor marca: <strong style={{ color: TEXT_MAIN, fontFamily: MONO }}>{stats?.streakBest ?? 0}</strong> {stats?.streakBest === 1 ? 'sem' : 'sems'}
            </div>
          </div>
        </div>

        {/* Bold Oversized Charts */}
        {series.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 20 : 26 }}>
            {multi ? multiChart('1rm') : singleChart('1rm')}
            {multi ? multiChart('volume') : singleChart('volume')}
            {hasRpe && rpeChart}
          </div>
        )}

        {/* Bottom brand signature */}
        <div style={{ marginTop: 'auto', paddingTop: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `1px solid ${BORDER}` }}>
          <span style={{ fontSize: 20, fontFamily: MARTIAN, fontWeight: 600, color: TEXT_DIM, letterSpacing: '0.1em' }}>
            OKKO · GYM TRACKER
          </span>
          <span style={{ fontSize: 20, fontFamily: MONO, color: TEXT_DIM }}>
            {series.length} {series.length === 1 ? 'EJERCICIO' : 'EJERCICIOS'}
          </span>
        </div>
      </div>
    );
  }
);

ProgressExportCard.displayName = 'ProgressExportCard';
