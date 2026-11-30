import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { brandGradient, colors, radius, type } from '../../theme'
import ActionPressable from './ActionPressable'

export function Brand() {
  return (
    <View style={styles.brand}>
      <LinearGradient colors={brandGradient} style={styles.mark}>
        <Feather name="feather" size={25} color={colors.white} />
      </LinearGradient>
      <Text style={styles.wordmark}>AgriSmart</Text>
    </View>
  )
}

export function Heading({ eyebrow, title, subtitle, inverse = false }) {
  return (
    <View style={styles.heading}>
      {eyebrow ? <Text style={[styles.eyebrow, inverse && styles.onGreen]}>{eyebrow}</Text> : null}
      <Text accessibilityRole="header" style={[styles.title, inverse && styles.white]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, inverse && styles.onGreen]}>{subtitle}</Text> : null}
    </View>
  )
}

export default function Screen({ children, title, subtitle, eyebrow, onBack, action, header, refreshControl, wide = false }) {
  const insets = useSafeAreaInsets()

  return (
    <View style={styles.screen}>
      <View style={{ height: insets.top, backgroundColor: brandGradient[0] }} />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ paddingBottom: Math.max(24, insets.bottom) }}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
      >
        <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={[styles.frame, styles.header, wide && styles.wide]}>
            <View style={styles.headerRow}>
              {onBack ? (
                <ActionPressable accessibilityLabel="Retour" onPress={onBack} haptic style={styles.back}>
                  <Feather name="arrow-left" size={22} color={colors.white} />
                </ActionPressable>
              ) : null}
              <Heading eyebrow={eyebrow} title={title ?? 'AgriSmart'} subtitle={subtitle} inverse />
              {action}
            </View>
            {header}
          </View>
        </LinearGradient>
        <View style={[styles.frame, styles.body, wide && styles.wide]}>{children}</View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  frame: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 16 },
  wide: { maxWidth: 1040 },
  header: { paddingTop: 22, paddingBottom: 22, gap: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  body: { paddingTop: 16, gap: 16 },
  brand: { alignItems: 'center', gap: 9 },
  mark: { width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  wordmark: { ...type.h1, color: colors.ink },
  back: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 3 },
  eyebrow: { ...type.overline, color: colors.primary },
  title: { ...type.h1, color: colors.ink },
  subtitle: { ...type.body, color: colors.textSecondary },
  white: { color: colors.white },
  onGreen: { color: colors.onInkMuted },
})
