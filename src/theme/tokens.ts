export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  background: string;
  secondaryBackground: string;
  card: string;
  cardElevated: string;
  primary: string;
  secondaryPurple: string;
  accentOrange: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  success: string;
  error: string;
  warning: string;
  inputBackground: string;
  overlay: string;
  tabBarBackground: string;
}

export const DarkColors: ThemeColors = {
  background: '#080812',
  secondaryBackground: '#111124',
  card: '#19192D',
  cardElevated: '#22223B',
  primary: '#873BFF',
  secondaryPurple: '#B13CFF',
  accentOrange: '#FF8B35',
  text: '#FFFFFF',
  textSecondary: '#A5A5B8',
  textMuted: '#6E6E85',
  border: '#292941',
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',
  inputBackground: '#19192D',
  overlay: 'rgba(8, 8, 18, 0.78)',
  tabBarBackground: '#0E0E1C',
};

export const LightColors: ThemeColors = {
  background: '#F5F6FA',
  secondaryBackground: '#FFFFFF',
  card: '#FFFFFF',
  cardElevated: '#ECEEF5',
  primary: '#873BFF',
  secondaryPurple: '#B13CFF',
  accentOrange: '#FF8B35',
  text: '#111124',
  textSecondary: '#5A5A72',
  textMuted: '#8E8EA6',
  border: '#E2E4EE',
  success: '#16A34A',
  error: '#DC2626',
  warning: '#D97706',
  inputBackground: '#ECEEF5',
  overlay: 'rgba(17, 17, 36, 0.55)',
  tabBarBackground: '#FFFFFF',
};

export const Gradients = {
  brandLogo: ['#FF8B35', '#E12885', '#873BFF'] as const,
  primaryButton: ['#873BFF', '#B13CFF'] as const,
  orangeButton: ['#FF8B35', '#FF6B1A'] as const,
  progress: ['#873BFF', '#E12885', '#FF8B35'] as const,
  audioArtwork: ['#873BFF', '#D9268E', '#FF8B35'] as const,
  splashWave: ['rgba(255, 139, 53, 0.45)', 'rgba(177, 60, 255, 0.45)', 'rgba(135, 59, 255, 0.55)'] as const,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 999,
} as const;

export const Typography = {
  hero: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  h1: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  h2: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.2 },
  h3: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, fontWeight: '500' as const },
  bodySemibold: { fontSize: 15, fontWeight: '600' as const },
  caption: { fontSize: 13, fontWeight: '400' as const },
  captionMedium: { fontSize: 13, fontWeight: '500' as const },
  small: { fontSize: 11, fontWeight: '500' as const },
} as const;
