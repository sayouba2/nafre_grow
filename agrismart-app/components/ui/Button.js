import { ActivityIndicator, StyleSheet, Text } from 'react-native'
import { Feather } from '@expo/vector-icons'
import ActionPressable from './ActionPressable'
import { colors, radius, type } from '../../theme'

const variants = {
  primary: { backgroundColor: colors.primary, color: colors.white },
  secondary: { backgroundColor: colors.surface, borderColor: colors.borderStrong, color: colors.primaryDark },
  ghost: { backgroundColor: colors.primaryLight, color: colors.primaryDark },
  danger: { backgroundColor: colors.dangerBg, color: colors.danger },
  dark: { backgroundColor: colors.primaryDark, color: colors.white },
}

export default function Button({ title, onPress, icon, variant = 'primary', loading, disabled, style, full = true }) {
  const { color, ...surface } = variants[variant]

  return (
    <ActionPressable
      accessibilityLabel={title}
      accessibilityState={{ busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      haptic
      style={[styles.base, surface, full && styles.full, disabled && styles.disabled, style]}
    >
      {loading ? <ActivityIndicator color={color} /> : icon ? <Feather name={icon} size={18} color={color} /> : null}
      <Text style={[styles.label, { color }]}>{title}</Text>
    </ActionPressable>
  )
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  full: { alignSelf: 'stretch' },
  disabled: { opacity: 0.55 },
  label: { ...type.label, flexShrink: 1, textAlign: 'center' },
})
