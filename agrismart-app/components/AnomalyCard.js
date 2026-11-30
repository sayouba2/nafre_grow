import { View, Text, StyleSheet } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors, radius, type } from '../theme'
import Pill from './ui/Pill'
import Button from './ui/Button'
import ActionPressable from './ui/ActionPressable'

const status = {
  open: { tone: 'danger', label: 'À traiter' },
  monitoring: { tone: 'warning', label: 'En suivi' },
  resolved: { tone: 'success', label: 'Résolue' },
}

export default function AnomalyCard({ anomaly, onResolve, onPress, resolving }) {
  const { tone, label } = status[anomaly.status] ?? status.open

  return (
    <View style={styles.card}>
      <ActionPressable onPress={onPress} accessibilityLabel={`Voir le diagnostic, ${anomaly.type}`} haptic style={styles.diagnostic}>
        <View style={styles.body}>
          <View style={styles.heading}>
            <Pill label={label} tone={tone} />
            {anomaly.severity ? <Text style={styles.caption}>Gravité {anomaly.severity}</Text> : null}
          </View>
          <Text style={styles.title}>{anomaly.type}</Text>
          {anomaly.treatment ? <Text style={styles.caption}>{anomaly.treatment}</Text> : null}
          {anomaly.resolved_at ? <Text style={styles.caption}>Résolue le {new Date(anomaly.resolved_at).toLocaleDateString('fr-FR')}</Text> : null}
        </View>
        <Feather name="arrow-up-right" size={19} color={colors.primary} />
      </ActionPressable>
      {onResolve ? <Button title="Vérifier la résolution" icon="camera" variant="secondary" disabled={resolving} onPress={() => onResolve(anomaly)} /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { padding: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.md, gap: 10 },
  diagnostic: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingVertical: 4 },
  body: { gap: 7, flex: 1 },
  heading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  caption: { ...type.caption, color: colors.textSecondary },
  title: { ...type.h2, color: colors.ink },
})
