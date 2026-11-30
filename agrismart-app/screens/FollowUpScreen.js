import { useEffect, useState, useCallback } from 'react'
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native'
import { Feather } from '@expo/vector-icons'

import { useApp } from '../context/AppContext'
import { getCrop } from '../data/crops'
import { getAllAnomalies, resolveAnomaly, setAnomalyMonitoring } from '../db/repo'
import { analyzeInspection } from '../api/sensors'
import { isResolved } from '../logic/stageMachine'
import { pickPlantImage } from '../logic/capture'
import { hapticSuccess } from '../utils/haptics'
import { colors, type, radius } from '../theme'
import Screen from '../components/ui/Screen'
import ActionPressable from '../components/ui/ActionPressable'
import AnomalyCard from '../components/AnomalyCard'

export default function FollowUpScreen({ navigation }) {
  const { profile, currentStage, refreshAnomaliesCount } = useApp()
  const crop = profile ? getCrop(profile.crop_type) : null
  const [anomalies, setAnomalies] = useState([])
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState('open')
  const [result, setResult] = useState(null)

  const reload = useCallback(async () => {
    if (currentStage) {
      setAnomalies(await getAllAnomalies(currentStage.id))
      await refreshAnomaliesCount(currentStage)
    } else {
      setAnomalies([])
    }
  }, [currentStage, refreshAnomaliesCount])

  useEffect(() => {
    reload()
    const unsub = navigation?.addListener('focus', reload)
    return unsub
  }, [reload, navigation])

  const handleResolve = async (anomaly) => {
    setResult(null)
    try {
      const asset = await pickPlantImage()
      if (!asset?.base64) return
      setBusy(true)
      const v = await analyzeInspection({
        mode: 'resolution',
        imageBase64: asset.base64,
        cropType: crop?.label,
        variety: profile?.variety,
        stageKey: currentStage?.label,
        anomalyType: anomaly.type,
      })
      if (isResolved(v)) {
        await resolveAnomaly(anomaly.id, asset.uri)
        hapticSuccess()
        setResult({ text: v.note || 'L’analyse confirme que l’anomalie est résolue.' })
      } else {
        await setAnomalyMonitoring(anomaly.id)
        setResult({ text: v.note || 'L’anomalie est toujours présente. Continue le traitement et réessaie.' })
      }
      await reload()
    } catch {
      setResult({ error: true, text: 'La vérification a échoué. Vérifie la connexion et réessaie avec une photo nette.' })
    } finally {
      setBusy(false)
    }
  }

  const open = anomalies.filter((a) => a.status !== 'resolved')
  const resolved = anomalies.filter((a) => a.status === 'resolved')
  const showingOpen = filter === 'open'
  const visible = showingOpen ? open : resolved

  return (
    <Screen title="Santé des plants" onBack={() => navigation.goBack()} eyebrow={crop?.label} subtitle={currentStage ? `Stade suivi · ${currentStage.label}` : 'Cycle de culture terminé'}>
      <View style={styles.filters}>
        {[
          { key: 'open', label: 'À traiter', count: open.length },
          { key: 'resolved', label: 'Résolues', count: resolved.length },
        ].map(({ key, label, count }) => (
          <ActionPressable
            key={key}
            accessibilityState={{ selected: filter === key }}
            onPress={() => setFilter(key)}
            style={[styles.filter, filter === key && styles.selected]}
            haptic
          >
            <Text style={[styles.count, filter === key && styles.onSelected]}>{count}</Text>
            <Text style={[styles.filterLabel, filter === key && styles.onSelected]}>{label}</Text>
          </ActionPressable>
        ))}
      </View>

      {busy ? (
        <View style={styles.busy} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.emptyText}>Analyse de la photo de confirmation…</Text>
        </View>
      ) : null}

      {result ? <Text accessibilityLiveRegion="polite" style={[styles.emptyText, result.error && { color: colors.danger }]}>{result.text}</Text> : null}

      {visible.length ? (
        <View style={{ gap: 10 }}>
          {visible.map((anomaly) => (
            <AnomalyCard
              key={anomaly.id}
              anomaly={anomaly}
              onResolve={showingOpen ? handleResolve : undefined}
              resolving={busy}
              onPress={() => navigation.navigate('AnomalyDetail', { anomalyId: anomaly.id })}
            />
          ))}
        </View>
      ) : (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Feather name={showingOpen ? 'check-circle' : 'archive'} size={28} color={colors.ink} />
          </View>
          <Text accessibilityRole="header" style={styles.emptyTitle}>{showingOpen ? 'Aucune anomalie à traiter' : 'Aucune anomalie résolue'}</Text>
          <Text style={styles.emptyText}>{showingOpen ? 'Les anomalies détectées lors des inspections apparaîtront ici.' : 'Les anomalies confirmées comme résolues apparaîtront ici.'}</Text>
        </View>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: 10 },
  filter: { flex: 1, backgroundColor: colors.surface, padding: 16, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, gap: 2 },
  selected: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  count: { ...type.metric, color: colors.ink },
  filterLabel: { ...type.label, color: colors.textMuted },
  onSelected: { color: colors.primaryDark },
  busy: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primaryLight, padding: 14, borderRadius: radius.sm },
  empty: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface, padding: 25, alignItems: 'center', gap: 10 },
  emptyIcon: { width: 54, height: 54, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyTitle: { ...type.h2, color: colors.ink },
  emptyText: { ...type.body, color: colors.textSecondary, flexShrink: 1, textAlign: 'center' },
})
