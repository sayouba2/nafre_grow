import { StyleSheet, View } from 'react-native'
import { colors, radius } from '../../theme'

export default function Card({ children, style, dark = false }) {
  return <View style={[styles.card, dark && styles.dark, style]}>{children}</View>
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dark: { backgroundColor: colors.ink, borderColor: colors.ink },
})
