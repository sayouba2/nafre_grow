import { StyleSheet, Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { useApp } from '../context/AppContext'
import { getCrop } from '../data/crops'
import { colors, radius, type } from '../theme'
import Screen from '../components/ui/Screen'
import Button from '../components/ui/Button'
import ActionPressable from '../components/ui/ActionPressable'
import StageStepper from '../components/StageStepper'

export default function JourneyScreen({ navigation }) {
  const { profile, stages, currentStage, openAnomalyCount } = useApp()
  const crop = profile ? getCrop(profile.crop_type) : null
  const done = stages.filter((stage) => stage.status === 'done').length
  const active = currentStage?.status === 'active'

  return (
    <Screen title="Cycle de culture" subtitle={crop?.label}>
      <View style={styles.current}>
        <Text style={styles.kicker}>{active ? `Stade ${currentStage.order_index + 1} sur ${stages.length}` : 'Cycle terminé'}</Text>
        {active ? <Text accessibilityRole="header" style={styles.stage}>{currentStage.label}</Text> : null}
        <View style={styles.progress}>
          {stages.map((stage) => (
            <View key={stage.id} style={[styles.segment, stage.status === 'done' && styles.complete, stage.status === 'active' && styles.active]} />
          ))}
        </View>
        <Text style={styles.progressText}>{done}/{stages.length} stades validés</Text>
        {active ? <Button title="Inspecter ce stade" icon="camera" variant="ghost" onPress={() => navigation.navigate('Inspection', { stageId: currentStage.id })} /> : null}
      </View>
      {openAnomalyCount > 0 ? (
        <ActionPressable style={styles.warning} onPress={() => navigation.navigate('Anomalies')} haptic>
          <Feather name="alert-triangle" size={19} color={colors.warning} />
          <Text style={styles.warningText}>Traite les anomalies avant de valider ce stade.</Text>
          <Feather name="arrow-right" size={19} color={colors.warning} />
        </ActionPressable>
      ) : null}
      <Button title="Suivi sanitaire" icon="activity" variant="secondary" onPress={() => navigation.navigate('Anomalies')} />
      <View>
        <Text accessibilityRole="header" style={styles.section}>Calendrier des stades</Text>
        <StageStepper stages={stages} stageDefs={crop?.stages} />
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  current: { padding: 16, backgroundColor: colors.primary, borderRadius: radius.lg, gap: 12 },
  kicker: { ...type.overline, color: colors.primaryBright },
  stage: { ...type.h1, color: colors.white },
  progress: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)' },
  complete: { backgroundColor: colors.white },
  active: { backgroundColor: colors.primaryBright },
  progressText: { ...type.caption, color: colors.onInkMuted, marginBottom: 4 },
  warning: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.sm, backgroundColor: colors.warningBg },
  warningText: { flex: 1, ...type.bodyMed, color: colors.warning },
  section: { ...type.h2, color: colors.ink, marginBottom: 10 },
})
