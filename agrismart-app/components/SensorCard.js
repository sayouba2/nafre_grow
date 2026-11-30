import { View, Text, StyleSheet } from 'react-native'
import { statusOf } from '../logic/alerts'
import { colors, radius, type } from '../theme'
import IconCircle from './ui/IconCircle'
import Pill from './ui/Pill'

const statusInfo = {
  ok: { label: 'Normal', tone: 'success' },
  danger: { label: 'Hors seuil', tone: 'warning' },
  unknown: { label: 'En attente', tone: 'neutral' },
}

export default function SensorCard({ label, value, unit, range, icon, accentColor = colors.primary }) {
  const status = statusOf(value, range)
  const iconBg = accentColor === colors.water ? colors.waterLight : colors.accentLight
  const info = statusInfo[status]

  return (
    <View style={[styles.card, status === 'danger' && styles.warning]}>
      <View style={styles.heading}>
        <IconCircle name={icon} size={33} iconSize={17} color={accentColor} bg={iconBg} />
        <Pill tone={info.tone} label={info.label} style={styles.status} />
      </View>
      <Text style={styles.value}>{value == null ? '—' : Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}<Text style={styles.unit}>{value == null ? '' : ` ${unit}`}</Text></Text>
      <Text style={styles.label}>{label}</Text>
      {range ? <Text style={styles.caption}>Cible {range.min}–{range.max} {unit}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 11, gap: 3 },
  warning: { borderColor: '#EBD4A0' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5, marginBottom: 4 },
  status: { paddingHorizontal: 6, paddingVertical: 3 },
  value: { ...type.metric, color: colors.ink },
  unit: { ...type.caption, color: colors.textMuted },
  label: { ...type.label, color: colors.ink },
  caption: { ...type.caption, color: colors.textMuted },
})
