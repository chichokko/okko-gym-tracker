import React, { useMemo, useState } from 'react';
import { Modal, Button, Input, toast } from '../ui';
import { Calculator } from 'lucide-react';
import { AppConfig } from '../../types';

interface OneRMCalculatorProps {
  config?: AppConfig;
}

type CalcTab = '1rm' | 'plates' | 'bricks';

interface RMEntry {
  percentage: number;
  weight: number;
  reps: number;
}

const PERCENTAGES = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50];
const DEFAULT_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const BAR_WEIGHTS = [20, 15, 10, 0];

const PLATE_COLORS: Record<number, string> = {
  25: 'bg-[#DC2626] text-white h-14',
  20: 'bg-[#155EFB] text-white h-13',
  15: 'bg-[#D97706] text-white h-12',
  10: 'bg-[#16A34A] text-white h-11',
  5: 'bg-[var(--text-primary)] text-[var(--surface)] h-9',
  2.5: 'bg-[var(--text-secondary)] text-white h-8',
  1.25: 'bg-[var(--border-strong)] text-[var(--text-primary)] h-7',
};

const calculateRM = (weight: number, reps: number): RMEntry[] | null => {
  if (weight <= 0 || reps <= 0) return null;
  const rm = reps === 1 ? weight : weight * (1 + reps / 30);
  return PERCENTAGES.map(pct => {
    const w = (rm * pct) / 100;
    const estimatedReps = Math.max(1, Math.round(30 * (100 / pct - 1)));
    return { percentage: pct, weight: Math.round(w * 100) / 100, reps: estimatedReps };
  });
};

const calculatePlatesPerSide = (target: number, barWeight: number, available: number[]) => {
  if (target <= barWeight || available.length === 0) {
    return { plates: [] as { weight: number; count: number }[], perSide: 0, achievedTotal: barWeight, remainder: Math.max(0, target - barWeight) };
  }
  const sorted = [...available].sort((a, b) => b - a);
  let remaining = Math.round(((target - barWeight) / 2) * 100) / 100;
  const plates: { weight: number; count: number }[] = [];

  for (const plate of sorted) {
    if (plate <= 0) continue;
    const count = Math.floor((remaining + 1e-6) / plate);
    if (count > 0) {
      plates.push({ weight: plate, count });
      remaining = Math.round((remaining - count * plate) * 100) / 100;
    }
  }

  const perSide = plates.reduce((acc, p) => acc + p.weight * p.count, 0);
  const achievedTotal = Math.round((barWeight + perSide * 2) * 100) / 100;
  const remainder = Math.round((target - achievedTotal) * 100) / 100;
  return { plates, perSide: Math.round(perSide * 100) / 100, achievedTotal, remainder };
};

const calculateBricks = (target: number, smallW: number, largeW: number) => {
  if (target <= 0 || (smallW <= 0 && largeW <= 0)) return null;

  let best = { large: 0, small: 0, total: 0, diff: target };
  const maxLarge = largeW > 0 ? Math.ceil(target / largeW) + 1 : 0;

  for (let l = 0; l <= maxLarge; l++) {
    const base = l * largeW;
    if (smallW > 0) {
      const rem = Math.max(0, target - base);
      const sFloor = Math.floor(rem / smallW);
      const sCeil = Math.ceil(rem / smallW);
      for (const s of [sFloor, sCeil]) {
        const total = Math.round((base + s * smallW) * 100) / 100;
        const diff = Math.round(Math.abs(target - total) * 100) / 100;
        const count = l + s;
        const bestCount = best.large + best.small;
        if (diff < best.diff - 1e-6 || (Math.abs(diff - best.diff) <= 1e-6 && count < bestCount)) {
          best = { large: l, small: s, total, diff };
        }
      }
    } else {
      const total = Math.round(base * 100) / 100;
      const diff = Math.round(Math.abs(target - total) * 100) / 100;
      if (diff < best.diff - 1e-6) {
        best = { large: l, small: 0, total, diff };
      }
    }
  }

  return best;
};

const OneRMCalculator: React.FC<OneRMCalculatorProps> = ({ config }) => {
  const unit = config?.unit || 'kg';
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CalcTab>('1rm');

  // 1RM state
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [results, setResults] = useState<RMEntry[] | null>(null);

  // Plates state
  const [targetPlateWeight, setTargetPlateWeight] = useState('100');
  const [barWeight, setBarWeight] = useState<number>(20);
  const [enabledPlates, setEnabledPlates] = useState<number[]>(DEFAULT_PLATES);

  // Bricks state
  const [targetBrickWeight, setTargetBrickWeight] = useState('35');
  const [smallBrick, setSmallBrick] = useState(String(config?.smallBrickWeight ?? 5));
  const [largeBrick, setLargeBrick] = useState(String(config?.largeBrickWeight ?? 7.5));

  const handleCalculateRM = () => {
    const w = parseFloat(weight);
    const r = parseInt(reps, 10);
    if (!w || !r || w <= 0 || r <= 0) {
      toast.error('Ingresa peso y repeticiones válidos');
      return;
    }
    setResults(calculateRM(w, r));
  };

  const togglePlate = (plate: number) => {
    setEnabledPlates(prev =>
      prev.includes(plate) ? prev.filter(p => p !== plate) : [...prev, plate].sort((a, b) => b - a)
    );
  };

  const plateBreakdown = useMemo(() => {
    const target = parseFloat(targetPlateWeight) || 0;
    return calculatePlatesPerSide(target, barWeight, enabledPlates);
  }, [targetPlateWeight, barWeight, enabledPlates]);

  const flatPlates = useMemo(() => {
    const out: number[] = [];
    plateBreakdown.plates.forEach(p => {
      for (let i = 0; i < Math.min(p.count, 8); i++) out.push(p.weight);
    });
    return out;
  }, [plateBreakdown.plates]);

  const brickBreakdown = useMemo(() => {
    const t = parseFloat(targetBrickWeight) || 0;
    const s = parseFloat(smallBrick) || 0;
    const l = parseFloat(largeBrick) || 0;
    return calculateBricks(t, s, l);
  }, [targetBrickWeight, smallBrick, largeBrick]);

  const handleOpen = () => {
    if (config?.smallBrickWeight) setSmallBrick(String(config.smallBrickWeight));
    if (config?.largeBrickWeight) setLargeBrick(String(config.largeBrickWeight));
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom)+1rem)] left-5 lg:bottom-8 lg:left-[280px] z-30 h-11 px-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
        title="Calculadoras de gimnasio"
        aria-label="Abrir calculadoras de gimnasio"
      >
        <Calculator size={17} strokeWidth={1.9} />
        <span className="font-martian font-semibold text-[11px] tracking-wide">1RM</span>
      </button>

      <Modal isOpen={isOpen} onClose={handleClose} title="Calculadoras" size="md">
        <div className="space-y-5">
          {/* Segmented tabs */}
          <div className="grid grid-cols-3 gap-1 bg-[var(--surface-subtle)] border border-[var(--border)] p-1 rounded-xl">
            {([
              { id: '1rm', label: '1RM' },
              { id: 'plates', label: 'Discos' },
              { id: 'bricks', label: 'Ladrillos' },
            ] as { id: CalcTab; label: string }[]).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === '1rm' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={`Peso (${unit})`}
                  type="number"
                  inputMode="decimal"
                  value={weight}
                  onChange={e => setWeight(e.target.value)}
                  placeholder="80"
                  min={1}
                />
                <Input
                  label="Repeticiones"
                  type="number"
                  inputMode="numeric"
                  value={reps}
                  onChange={e => setReps(e.target.value)}
                  placeholder="8"
                  min={1}
                />
              </div>

              <Button fullWidth onClick={handleCalculateRM}>
                <Calculator size={17} /> Calcular 1RM
              </Button>

              {results && (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between p-3.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)]">
                    <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                      1RM estimado · Epley
                    </span>
                    <span className="font-mono tabular-nums text-xl font-bold text-[var(--accent)]">
                      {results[0].weight} {unit}
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-[var(--border)] rounded-xl">
                    <table className="w-full text-sm border-collapse">
                      <thead className="bg-[var(--surface-subtle)]">
                        <tr className="border-b border-[var(--border)]">
                          <th className="text-left py-2.5 px-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">%</th>
                          <th className="text-right py-2.5 px-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Peso ({unit})</th>
                          <th className="text-right py-2.5 px-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Reps est.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {results.map(row => (
                          <tr key={row.percentage} className={row.percentage === 100 ? 'bg-[var(--surface-subtle)]/50 font-semibold' : ''}>
                            <td className="py-2 px-3.5 font-mono tabular-nums text-[var(--text-primary)]">{row.percentage}%</td>
                            <td className="py-2 px-3.5 text-right font-mono tabular-nums font-medium text-[var(--text-primary)]">{row.weight}</td>
                            <td className="py-2 px-3.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">{row.reps}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'plates' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label={`Peso total objetivo (${unit})`}
                  type="number"
                  inputMode="decimal"
                  value={targetPlateWeight}
                  onChange={e => setTargetPlateWeight(e.target.value)}
                  placeholder="100"
                  min={0}
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)] tracking-wide">
                    Barra ({unit})
                  </label>
                  <div className="grid grid-cols-4 gap-1 bg-[var(--surface-subtle)] border border-[var(--border)] p-1 rounded-lg h-11">
                    {BAR_WEIGHTS.map(bw => (
                      <button
                        key={bw}
                        type="button"
                        onClick={() => setBarWeight(bw)}
                        className={`font-mono text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                          barWeight === bw
                            ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)] shadow-xs'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                        }`}
                      >
                        {bw}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Discos disponibles por lado</span>
                <div className="flex flex-wrap gap-1.5">
                  {DEFAULT_PLATES.map(plate => {
                    const active = enabledPlates.includes(plate);
                    return (
                      <button
                        key={plate}
                        type="button"
                        onClick={() => togglePlate(plate)}
                        className={`px-2.5 h-8 rounded-lg font-mono text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                            : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
                        }`}
                      >
                        {plate}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Result readout */}
              <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Por lado
                  </span>
                  <span className="font-mono tabular-nums text-2xl font-bold text-[var(--text-primary)]">
                    {plateBreakdown.perSide} {unit}
                  </span>
                </div>

                {/* Barbell side visual */}
                <div className="flex items-center justify-start gap-1 min-h-[60px] overflow-x-auto py-1">
                  <div className="w-8 h-3 rounded-l-sm bg-[var(--border-strong)] shrink-0" />
                  <div className="w-2.5 h-8 rounded-sm bg-[var(--text-muted)] shrink-0" />
                  {flatPlates.length === 0 ? (
                    <span className="text-xs text-[var(--text-muted)] pl-2">Solo barra</span>
                  ) : (
                    flatPlates.map((pw, idx) => (
                      <div
                        key={`${pw}-${idx}`}
                        className={`min-w-[30px] px-1 rounded-sm flex items-center justify-center font-mono text-[10px] font-bold shrink-0 ${PLATE_COLORS[pw] || 'bg-[var(--accent)] text-white h-10'}`}
                      >
                        {pw}
                      </div>
                    ))
                  )}
                  <div className="flex-1 min-w-[16px] h-2.5 rounded-r-sm bg-[var(--border-strong)]" />
                </div>

                {plateBreakdown.plates.length > 0 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-mono tabular-nums text-[var(--text-primary)]">
                    {plateBreakdown.plates.map(p => (
                      <span key={p.weight}>
                        <strong>{p.count}×</strong> {p.weight} {unit}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs text-[var(--text-secondary)]">
                  <span>
                    Total logrado: <strong className="font-mono tabular-nums text-[var(--text-primary)]">{plateBreakdown.achievedTotal} {unit}</strong>
                  </span>
                  {plateBreakdown.remainder > 0 && (
                    <span className="font-mono text-[var(--warning)] font-semibold">
                      Faltan {plateBreakdown.remainder} {unit}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bricks' && (
            <div className="space-y-4">
              <Input
                label={`Peso objetivo en polea (${unit})`}
                type="number"
                inputMode="decimal"
                value={targetBrickWeight}
                onChange={e => setTargetBrickWeight(e.target.value)}
                placeholder="35"
                min={0}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={`Ladrillo pequeño (${unit})`}
                  type="number"
                  inputMode="decimal"
                  value={smallBrick}
                  onChange={e => setSmallBrick(e.target.value)}
                  min={0}
                />
                <Input
                  label={`Ladrillo grande (${unit})`}
                  type="number"
                  inputMode="decimal"
                  value={largeBrick}
                  onChange={e => setLargeBrick(e.target.value)}
                  min={0}
                />
              </div>

              {brickBreakdown ? (
                <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                      <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] block">
                        Grandes ({largeBrick || 0} {unit})
                      </span>
                      <span className="font-mono tabular-nums text-3xl font-bold text-[var(--accent)] mt-1 block">
                        {brickBreakdown.large}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
                      <span className="font-martian text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)] block">
                        Pequeños ({smallBrick || 0} {unit})
                      </span>
                      <span className="font-mono tabular-nums text-3xl font-bold text-[var(--text-primary)] mt-1 block">
                        {brickBreakdown.small}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs text-[var(--text-secondary)]">
                    <span>
                      Total: <strong className="font-mono tabular-nums text-[var(--text-primary)]">{brickBreakdown.total} {unit}</strong>
                    </span>
                    {brickBreakdown.diff > 0 ? (
                      <span className="font-mono text-[var(--warning)] font-semibold">
                        Diferencia: {brickBreakdown.diff} {unit}
                      </span>
                    ) : (
                      <span className="font-mono text-[var(--success)] font-semibold">
                        Peso exacto
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)] text-center py-4">
                  Ingresa un peso objetivo y los pesos de los ladrillos.
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
};

export default OneRMCalculator;
