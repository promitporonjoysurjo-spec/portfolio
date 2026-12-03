import type {
  AccentPreset,
  BackgroundStyle,
  BorderRadiusPreset,
  CardStyle,
  FontPair,
  SiteSettings,
  ThemeMode,
} from '../types/portfolio';

export const BACKGROUND_PRESETS: {
  id: Exclude<BackgroundStyle, 'mesh-3d' | 'aurora-glass'>;
  label: string;
  description: string;
}[] = [
  {
    id: 'crystal-prisms',
    label: '3D Crystal Prisms',
    description: 'Rotating 3D faceted glass polyhedra with specular edges & pointer parallax',
  },
  {
    id: 'aurora-silk',
    label: 'Aurora Silk Waves',
    description: 'Flowing luminous sky-blue glass ribbons gliding across the viewport',
  },
  {
    id: 'constellation-mesh',
    label: 'Neural Constellation',
    description: 'Interactive geometric mesh nodes connecting softly near your cursor',
  },
  {
    id: 'kinetic-waves',
    label: '3D Wave Terrain',
    description: 'Undulating 3D perspective particle wave matrix in depth',
  },
  {
    id: 'orbital-rings',
    label: 'Celestial Orbits',
    description: 'Tilted 3D gyroscopic glass rings and drifting satellite nodes',
  },
  {
    id: 'caustic-ripples',
    label: 'Liquid Glass Caustics',
    description: 'Expanding refractive water-like light rings and soft glowing orbs',
  },
  {
    id: 'prism-bokeh',
    label: 'Studio Glass Bokeh',
    description: 'Soft translucent depth-of-field discs drifting upward calmly',
  },
  {
    id: 'geometric-lattice',
    label: 'Isometric Lattice',
    description: 'Floating architectural isometric glass cubes and diamond frames',
  },
  {
    id: 'minimal-grid',
    label: 'Architectural Grid',
    description: 'Clean blueprint dot matrix with subtle cursor-tracking spotlight',
  },
];

export function normalizeBackgroundStyle(
  style: BackgroundStyle | undefined
): Exclude<BackgroundStyle, 'mesh-3d' | 'aurora-glass'> {
  if (!style || style === 'mesh-3d') return 'crystal-prisms';
  if (style === 'aurora-glass') return 'aurora-silk';
  return style;
}

export const ACCENT_HEX_MAP: Record<Exclude<AccentPreset, 'custom'>, { light: string; dark: string; label: string }> = {
  sky: { light: '#0284c7', dark: '#38bdf8', label: 'Sky Blue' },
  cobalt: { light: '#2563eb', dark: '#60a5fa', label: 'Cobalt Blue' },
  cyan: { light: '#0891b2', dark: '#22d3ee', label: 'Glacier Cyan' },
  indigo: { light: '#4f46e5', dark: '#818cf8', label: 'Deep Indigo' },
  teal: { light: '#0d9488', dark: '#2dd4bf', label: 'Arctic Teal' },
};

export const FONT_PAIR_MAP: Record<FontPair, { display: string; body: string; label: string }> = {
  'outfit-jakarta': {
    display: '"Outfit", "Plus Jakarta Sans", system-ui, sans-serif',
    body: '"Plus Jakarta Sans", system-ui, sans-serif',
    label: 'Outfit + Plus Jakarta Sans',
  },
  'bricolage-manrope': {
    display: '"Bricolage Grotesque", "Manrope", system-ui, sans-serif',
    body: '"Manrope", system-ui, sans-serif',
    label: 'Bricolage Grotesque + Manrope',
  },
  'playfair-jakarta': {
    display: '"Playfair Display", Georgia, serif',
    body: '"Plus Jakarta Sans", system-ui, sans-serif',
    label: 'Playfair Display + Plus Jakarta Sans',
  },
};

export function resolveEffectiveDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(2, 132, 199, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getAccentHex(settings: SiteSettings, isDark: boolean): string {
  if (settings.accentPreset === 'custom' && /^#[0-9a-fA-F]{6}$/.test(settings.customAccentHex)) {
    return settings.customAccentHex;
  }
  const preset = settings.accentPreset === 'custom' ? 'sky' : settings.accentPreset;
  return isDark ? ACCENT_HEX_MAP[preset].dark : ACCENT_HEX_MAP[preset].light;
}

export function applySiteTheme(settings: SiteSettings, userThemeOverride: ThemeMode | null): boolean {
  const effectiveMode = userThemeOverride || settings.themeMode;
  const isDark = resolveEffectiveDark(effectiveMode);
  const root = document.documentElement;
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const accent = getAccentHex(settings, isDark);
  root.style.setProperty('--accent-color', accent);
  root.style.setProperty('--accent-soft', hexToRgba(accent, isDark ? 0.16 : 0.12));
  root.style.setProperty('--accent-border', hexToRgba(accent, isDark ? 0.36 : 0.28));

  const fonts = FONT_PAIR_MAP[settings.fontPair] || FONT_PAIR_MAP['outfit-jakarta'];
  root.style.setProperty('--font-display', fonts.display);
  root.style.setProperty('--font-body', fonts.body);

  const radiusMap: Record<BorderRadiusPreset, string> = {
    rounded: '1.25rem',
    soft: '0.85rem',
    sharp: '0.375rem',
  };
  root.style.setProperty('--glass-radius', radiusMap[settings.borderRadius] || '1.25rem');

  return isDark;
}

export function getCardSurfaceClass(cardStyle: CardStyle): string {
  if (cardStyle === 'crystal-clear') {
    return 'glass-panel bg-white/45 dark:bg-slate-900/40';
  }
  if (cardStyle === 'architectural-solid') {
    return 'glass-panel-solid bg-white dark:bg-slate-900';
  }
  return 'glass-panel';
}
