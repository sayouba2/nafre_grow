import { StyleSheet, Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors, radius, type } from '../theme'
import Pill from './ui/Pill'

const statusInfo = {
  done: { label: 'Validé', tone: 'success', color: colors.success, icon: 'check' },
  active: { label: 'En cours', tone: 'warning', color: colors.warning, icon: 'calendar' },
  locked: { label: 'À venir', tone: 'neutral', color: colors.textMuted, icon: 'lock' },
}

export default function StageStepper({ stages, stageDefs = [] }) {
  return (
    <View>
      {stages.map((stage, index) => {
        const definition = stageDefs[stage.order_index]
        const { color, label, icon, tone } = statusInfo[stage.status] ?? statusInfo.locked
        return (
          <View key={stage.id} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.node, { backgroundColor: color }]} />
              {index < stages.length - 1 ? <View style={styles.line} /> : null}
            </View>
            <View style={[styles.stage, stage.status === 'active' && styles.active]}>
              <View style={[styles.marker, stage.status === 'active' && styles.activeMarker]}>
                <Feather name={icon} size={16} color={color} />
              </View>
              <View style={styles.body}>
                <Text style={styles.label}>{stage.label}</Text>
                {definition ? <Text style={styles.targets}>≈ {definition.durationDays} j · {definition.temp.min}–{definition.temp.max} °C · {definition.hum.min}–{definition.hum.max} %</Text> : null}
              </View>
              <Pill label={label} tone={tone} style={styles.badge} />
            </View>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 7 },
  rail: { width: 14, alignItems: 'center', marginTop: 20 },
  node: { width: 10, height: 10, borderRadius: 5 },
  line: { position: 'absolute', top: 11, width: 2, bottom: -18, backgroundColor: colors.border },
  stage: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9, padding: 10, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  active: { backgroundColor: colors.warningBg, borderColor: '#E7CB91' },
  marker: { width: 32, height: 32, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  activeMarker: { backgroundColor: colors.surface },
  body: { flex: 1, minWidth: 0 },
  label: { ...type.label, color: colors.ink },
  targets: { ...type.caption, color: colors.textMuted },
  badge: { paddingHorizontal: 7 },
})
