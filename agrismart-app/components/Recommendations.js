import { View, Text, StyleSheet } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors, radius, type } from '../theme'
import Button from './ui/Button'
import Card from './ui/Card'
import IconCircle from './ui/IconCircle'

export default function Recommendations({ tips, source, loading, error, onRefresh }) {
  return (
    <Card style={styles.panel}>
      <View style={styles.heading}>
        <IconCircle name="zap" color={colors.accent} bg={colors.accentLight} size={36} iconSize={18} />
        <Text accessibilityRole="header" style={styles.title}>Recommandations agronomiques</Text>
      </View>
      {tips.length ? (
        <View style={styles.list}>
          {tips.map((tip, index) => (
            <View key={index} style={styles.tip}>
              <Feather name="check" size={15} color={colors.primary} />
              <Text style={styles.text}>{tip}</Text>
            </View>
          ))}
        </View>
      ) : <Text style={styles.text}>Génère des conseils à partir des mesures du capteur et de ta parcelle.</Text>}
      {source ? <Text style={styles.source}>{source}</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Button icon={tips.length ? 'refresh-cw' : 'arrow-right'} title={loading ? 'Préparation des conseils…' : tips.length ? 'Actualiser les conseils' : 'Générer des conseils'} loading={loading} onPress={onRefresh} />
    </Card>
  )
}

const styles = StyleSheet.create({
  panel: { gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  title: { ...type.title, color: colors.ink, flex: 1 },
  text: { ...type.body, color: colors.textSecondary, flexShrink: 1 },
  list: { backgroundColor: colors.surfaceMuted, borderRadius: radius.sm, padding: 10, gap: 8 },
  tip: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  source: { ...type.caption, color: colors.textMuted },
  error: { ...type.caption, color: colors.danger },
})
