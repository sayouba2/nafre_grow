export const colors = {
  bg: '#F3F7F3',
  surface: '#FFFFFF',
  surfaceAlt: '#E6F2E7',
  surfaceMuted: '#F6FAF6',
  ink: '#182C21',
  inkLight: '#2D5140',
  onInkMuted: '#D8F2DE',
  primary: '#246D3B',
  primaryBright: '#BEEBCD',
  primaryDark: '#174A29',
  primaryLight: '#E7F5EA',
  accent: '#935012',
  accentLight: '#FFF2D8',
  water: '#13637A',
  waterLight: '#E5F3F7',
  text: '#182C21',
  textSecondary: '#354F41',
  textMuted: '#4A6656',
  textFaint: '#526D5B',
  border: '#D7E4D9',
  borderStrong: '#86A48F',
  success: '#236A3B',
  successBg: '#E5F5E9',
  warning: '#83500E',
  warningBg: '#FFF1D3',
  danger: '#A52E2B',
  dangerBg: '#FCECEA',
  white: '#FFFFFF',
}

export const brandGradient = ['#155133', '#24723F']
export const radius = { xs: 6, sm: 10, md: 14, lg: 18, xl: 22, xxl: 28, pill: 999 }

export const font = {
  displayBold: 'PlusJakartaSans_700Bold',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extra: 'PlusJakartaSans_800ExtraBold',
}

export const type = {
  display: { fontFamily: font.extra, fontSize: 30, letterSpacing: -0.9, lineHeight: 38 },
  h1: { fontFamily: font.extra, fontSize: 25, letterSpacing: -0.65, lineHeight: 32 },
  h2: { fontFamily: font.extra, fontSize: 19, letterSpacing: -0.42, lineHeight: 26 },
  title: { fontFamily: font.bold, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 22 },
  bodyMed: { fontFamily: font.medium, fontSize: 14, lineHeight: 21 },
  label: { fontFamily: font.bold, fontSize: 13, lineHeight: 19 },
  caption: { fontFamily: font.medium, fontSize: 12, lineHeight: 17 },
  overline: { fontFamily: font.extra, fontSize: 10, lineHeight: 16, letterSpacing: 1.25, textTransform: 'uppercase' },
  metric: { fontFamily: font.extra, fontSize: 29, letterSpacing: -1, lineHeight: 36, fontVariant: ['tabular-nums'] },
}

export {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans'
