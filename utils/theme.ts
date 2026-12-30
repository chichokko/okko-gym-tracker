import type { AppConfig } from '../types';

export interface AccentPreset {
  id: string;
  name: string;
  description: string;
  light: string;
  dark: string;
}

export const DEFAULT_ACCENT_PRESET = 'okko-blue';

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'okko-blue',
    name: 'OKKO Blue',
    description: 'Eléctrico y técnico',
    light: '#155EFB',
    dark: '#3B82F6',
  },
  {
    id: 'voltaic-lime',
    name: 'Voltaic Lime',
    description: 'Energía deportiva',
    light: '#4D7C0F',
    dark: '#A3E635',
  },
  {
    id: 'track-orange',
    name: 'Track Orange',
    description: 'Dinámico y cálido',
    light: '#C2410C',
    dark: '#FB923C',
  },
  {
    id: 'endurance-emerald',
    name: 'Endurance',
    description: 'Rendimiento y balance',
    light: '#047857',
    dark: '#34D399',
  },
  {
    id: 'strength-crimson',
    name: 'Strength Red',
    description: 'Fuerza e intensidad',
    light: '#B91C1C',
    dark: '#F87171',
  },
  {
    id: 'carbon-slate',
    name: 'Carbon',
    description: 'Monocromo utilitario',
    light: '#0F172A',
    dark: '#F1F5F9',
  },
];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHex(value?: string): value is string {
  return Boolean(value && HEX_RE.test(value.trim()));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function mixHex(hexA: string, hexB: string, weight: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weight));
  return rgbToHex(
    a.r + (b.r - a.r) * w,
    a.g + (b.g - a.g) * w,
    a.b + (b.b - a.b) * w
  );
}

export function getContrastingForeground(bgHex: string): string {
  const lum = relativeLuminance(bgHex);
  return lum > 0.42 ? '#0F172A' : '#FFFFFF';
}

export function resolveAccentTokens(
  config: Pick<AppConfig, 'accentPreset' | 'accentHex'> | undefined,
  isDark: boolean
) {
  let baseHex: string;

  if (config?.accentPreset === 'custom' && isValidHex(config.accentHex)) {
    const raw = config.accentHex.trim();
    const lum = relativeLuminance(raw);
    if (isDark && lum < 0.14) {
      baseHex = mixHex(raw, '#FFFFFF', 0.35);
    } else if (!isDark && lum > 0.65) {
      baseHex = mixHex(raw, '#0F172A', 0.35);
    } else {
      baseHex = raw;
    }
  } else {
    const preset =
      ACCENT_PRESETS.find((p) => p.id === config?.accentPreset) ||
      ACCENT_PRESETS[0];
    baseHex = isDark ? preset.dark : preset.light;
  }

  const { r, g, b } = hexToRgb(baseHex);
  const fg = getContrastingForeground(baseHex);
  const hover = isDark
    ? mixHex(baseHex, '#FFFFFF', 0.12)
    : mixHex(baseHex, '#0F172A', 0.14);
  const soft = isDark
    ? `rgba(${r}, ${g}, ${b}, 0.16)`
    : `rgba(${r}, ${g}, ${b}, 0.10)`;
  const border = isDark
    ? `rgba(${r}, ${g}, ${b}, 0.38)`
    : `rgba(${r}, ${g}, ${b}, 0.28)`;

  return {
    accent: baseHex,
    hover,
    soft,
    border,
    fg,
    rgb: `${r}, ${g}, ${b}`,
  };
}

export function applyAccentTheme(
  config: Pick<AppConfig, 'accentPreset' | 'accentHex'> | undefined,
  isDark: boolean
): void {
  if (typeof document === 'undefined') return;
  const tokens = resolveAccentTokens(config, isDark);
  const root = document.documentElement.style;
  root.setProperty('--accent', tokens.accent);
  root.setProperty('--accent-hover', tokens.hover);
  root.setProperty('--accent-soft', tokens.soft);
  root.setProperty('--accent-border', tokens.border);
  root.setProperty('--accent-fg', tokens.fg);
  root.setProperty('--accent-rgb', tokens.rgb);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', isDark ? '#090E17' : '#F8FAFC');
  }
}

export function getSavedAccentConfig(): Pick<AppConfig, 'accentPreset' | 'accentHex'> {
  if (typeof window === 'undefined') return { accentPreset: DEFAULT_ACCENT_PRESET };
  try {
    const raw = localStorage.getItem('okko-accent');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        accentPreset: parsed.accentPreset || DEFAULT_ACCENT_PRESET,
        accentHex: parsed.accentHex,
      };
    }
  } catch {
    // ignore malformed storage
  }
  return { accentPreset: DEFAULT_ACCENT_PRESET };
}

export function persistAccentConfig(
  config: Pick<AppConfig, 'accentPreset' | 'accentHex'>
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      'okko-accent',
      JSON.stringify({
        accentPreset: config.accentPreset || DEFAULT_ACCENT_PRESET,
        accentHex: config.accentHex,
      })
    );
  } catch {
    // ignore storage errors
  }
}
