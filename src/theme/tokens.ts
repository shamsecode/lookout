import { Platform, ViewStyle } from 'react-native';

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceMuted: string;
  surfaceWarm: string;
  warmBorder: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
  gold: string;
  goldSoft: string;
  sage: string;
  sageSoft: string;
  danger: string;
  dangerSoft: string;
  border: string;
  borderStrong: string;
  white: string;
  onInk: string;
  overlay: string;
  badgeSurface: string;
}

export const lightColors: ThemeColors = {
  bg: '#FAF8F5',
  surface: '#FFFFFF',
  surfaceMuted: '#F3EFE9',
  surfaceWarm: '#FBF4EC',
  warmBorder: '#EFE3D6',
  ink: '#1C1917',
  inkSecondary: '#57534E',
  inkMuted: '#8C857D',
  accent: '#B85D3B',
  accentDark: '#96472A',
  accentSoft: '#F7E8E1',
  gold: '#C9922A',
  goldSoft: '#FDF5E6',
  sage: '#2F6F55',
  sageSoft: '#E6F2EC',
  danger: '#B9382C',
  dangerSoft: '#FBECEB',
  border: '#E7E2DA',
  borderStrong: '#D6CFC4',
  white: '#FFFFFF',
  onInk: '#FFFFFF',
  overlay: 'rgba(28, 25, 23, 0.48)',
  badgeSurface: 'rgba(255, 255, 255, 0.94)',
};

export const darkColors: ThemeColors = {
  bg: '#12100E',
  surface: '#1B1815',
  surfaceMuted: '#26221E',
  surfaceWarm: '#241C16',
  warmBorder: '#3A2D24',
  ink: '#F5F2EC',
  inkSecondary: '#BDB6AC',
  inkMuted: '#8B8379',
  accent: '#D67652',
  accentDark: '#B85D3B',
  accentSoft: '#332018',
  gold: '#E3AE48',
  goldSoft: '#2E2514',
  sage: '#57B089',
  sageSoft: '#172B22',
  danger: '#E8685B',
  dangerSoft: '#311917',
  border: '#2C2722',
  borderStrong: '#3D362F',
  white: '#FFFFFF',
  onInk: '#141210',
  overlay: 'rgba(0, 0, 0, 0.72)',
  badgeSurface: 'rgba(27, 24, 21, 0.92)',
};

// Default static export for compatibility
export const colors = lightColors;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 40,
} as const;

export const fontFamily = {
  display: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, "Times New Roman", serif',
    default: 'serif',
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    web: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    default: 'sans-serif',
  }),
};

export const shadows: Record<'card' | 'elevated' | 'subtle', ViewStyle> = {
  subtle: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.08)',
    } as ViewStyle,
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
      elevation: 2,
    },
  })!,
  card: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 6px 24px rgba(0, 0, 0, 0.12)',
    } as ViewStyle,
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 4,
    },
  })!,
  elevated: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0 14px 36px rgba(0, 0, 0, 0.2)',
    } as ViewStyle,
    default: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.18,
      shadowRadius: 20,
      elevation: 8,
    },
  })!,
};
