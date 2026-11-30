import { StyleSheet, Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors, radius, type } from '../theme'

export default function AlertBanner({ alerts }) {
  const dangers = alerts.filter((alert) => alert.level === 'danger')
  if (!dangers.length) return null

  return (
    <View style={styles.banner}>
      <Feather name="alert-triangle" size={19} color={colors.warning} />
      <View style={styles.messages}>
        {dangers.map(({ metric, message }) => <Text key={metric} style={styles.text}>{message}</Text>)}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 12, borderRadius: radius.sm, backgroundColor: colors.warningBg, borderLeftWidth: 3, borderLeftColor: '#DEAB4C' },
  messages: { flex: 1, gap: 4 },
  text: { ...type.caption, color: colors.warning },
})
