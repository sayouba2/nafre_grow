import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { fetchHistory } from '../api/sensors'
import { colors, radius, type } from '../theme'
import Card from './ui/Card'
import LineChart from './ui/LineChart'
import ActionPressable from './ui/ActionPressable'

const cache = {}
const ranges = [
  { key: '24h', label: '24 heures' },
  { key: '7d', label: '7 jours' },
]

function MeasureChart({ title, values, color, unit }) {
  const average = values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '—'
  return (
    <View style={styles.chart}>
      <View style={styles.chartHeader}>
        <Text style={[styles.metric, { color }]}>{title}</Text>
        <Text style={styles.caption}>{values.length ? `Moyenne ${average} ${unit}` : 'Aucune mesure'}</Text>
      </View>
      {values.length ? <LineChart values={values} color={color} unit={unit} /> : null}
    </View>
  )
}

export default function HistoryCard() {
  const [range, setRange] = useState('24h')
  const [result, setResult] = useState(null)
  const points = result?.range === range ? result.points : cache[range]

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const data = await fetchHistory(range)
        cache[range] = data.points ?? []
        if (active) setResult({ range, points: cache[range] })
      } catch {
        if (active) setResult({ range, points: cache[range] ?? [], error: true })
      }
    }
    load()
    return () => { active = false }
  }, [range])

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Historique capteurs</Text>
        <View style={styles.ranges}>
          {ranges.map((item) => (
            <ActionPressable key={item.key} accessibilityState={{ selected: range === item.key }} onPress={() => setRange(item.key)} haptic style={[styles.range, range === item.key && styles.active]}>
              <Text style={[styles.rangeText, range === item.key && styles.activeText]}>{item.label}</Text>
            </ActionPressable>
          ))}
        </View>
      </View>
      {!points ? <Text style={styles.caption}>Chargement des mesures…</Text> : points.length ? (
        <>
          <MeasureChart title="Température" values={points.map((p) => p.temperature).filter((value) => value != null)} color={colors.primary} unit="°C" />
          <MeasureChart title="Humidité" values={points.map((p) => p.humidity).filter((value) => value != null)} color={colors.water} unit="%" />
        </>
      ) : (
        <Text style={styles.caption}>{result?.range === range && result.error ? 'Historique indisponible.' : 'Aucune mesure sur cette période.'}</Text>
      )}
    </Card>
  )
}

const styles = StyleSheet.create({
  card: { gap: 13 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  title: { ...type.h2, color: colors.ink },
  ranges: { flexDirection: 'row', gap: 3, padding: 3, backgroundColor: colors.surfaceAlt, borderRadius: radius.sm },
  range: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 9, borderRadius: radius.xs },
  active: { backgroundColor: colors.ink },
  rangeText: { ...type.caption, color: colors.textSecondary },
  activeText: { color: colors.white },
  chart: { paddingTop: 10, borderTopWidth: 1, borderColor: colors.border },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', marginBottom: 5 },
  metric: { ...type.label },
  caption: { ...type.caption, color: colors.textMuted },
})
