import { useState } from 'react'
import { View, Text, Image, StyleSheet, Platform } from 'react-native'
import { Feather } from '@expo/vector-icons'

import { useApp } from '../context/AppContext'
import { getCrop, getStageDef } from '../data/crops'
import { fetchSensors, analyzeInspection } from '../api/sensors'
import { addInspection, addAnomaly, openAnomaliesForStage, advanceStage } from '../db/repo'
import { canAdvance, anomaliesFromVerdict } from '../logic/stageMachine'
import { buildAgroContext } from '../logic/agroContext'
import { pickPlantImage } from '../logic/capture'
import { hapticSuccess } from '../utils/haptics'
import { colors, type, radius } from '../theme'
import Screen from '../components/ui/Screen'
import Button from '../components/ui/Button'
import VerdictCard from '../components/VerdictCard'

export default function InspectionScreen({ route, navigation }) {
  const { profile, stages, refresh } = useApp()
  const stageId = route.params?.stageId
  const stage = stages.find((s) => s.id === stageId)
  const crop = profile ? getCrop(profile.crop_type) : null
  const stageDef = stage ? getStageDef(profile.crop_type, stage.order_index) : null

  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(false)
  const [verdict, setVerdict] = useState(null)
  const [gate, setGate] = useState(null)
  const [analyzed, setAnalyzed] = useState(false)

  const [message, setMessage] = useState(null)
  const [validating, setValidating] = useState(false)

  const choosePhoto = async (source) => {
    try {
      const asset = await pickPlantImage(source)
      if (!asset) return
      setPhoto(asset)
      setVerdict(null)
      setGate(null)
      setAnalyzed(false)
      setMessage(null)
    } catch {
      setMessage('Impossible d’ouvrir la photo. Réessaie.')
    }
  }

  const analyze = async () => {
    if (!photo?.base64 || analyzed || loading) return
    setMessage(null)
    setLoading(true)
    try {
      let snapshot = { temperature: null, humidity: null }
      try {
        const s = await fetchSensors()
        const avg = s.avg24h
        snapshot =
          avg && avg.temperature != null
            ? { temperature: avg.temperature, humidity: avg.humidity }
            : { temperature: s.temperature, humidity: s.humidity }
      } catch {}

      const v = await analyzeInspection({
        mode: 'inspection',
        imageBase64: photo.base64,
        cropType: crop?.label,
        variety: profile?.variety,
        stageKey: stage?.label,
        stageRanges: { temp: stageDef?.temp, hum: stageDef?.hum },
        temperature: snapshot.temperature,
        humidity: snapshot.humidity,
        ...buildAgroContext(profile),
      })
      setVerdict(v)

      const inspectionId = await addInspection(stage.id, {
        photo_uri: photo.uri,
        temperature: snapshot.temperature,
        humidity: snapshot.humidity,
        verdict_json: JSON.stringify(v),
        detected_stage: v.stade_detecte,
        health: v.sante,
        ready_to_advance: v.pret_a_avancer,
      })

      const existing = await openAnomaliesForStage(stage.id)
      const existingTypes = new Set(existing.map((e) => e.type))
      const toCreate = anomaliesFromVerdict(v).filter((a) => !existingTypes.has(a.type))
      for (const a of toCreate) await addAnomaly(stage.id, inspectionId, a)

      setAnalyzed(true)
      const open = await openAnomaliesForStage(stage.id)
      setGate(canAdvance(v, open))
      await refresh()
      hapticSuccess()

    } catch {
      setMessage('L’analyse a échoué. Vérifie la connexion au serveur et réessaie avec une photo nette du plant.')
    } finally {
      setLoading(false)
    }
  }

  const validateStage = async () => {
    setValidating(true)
    try {
      const open = await openAnomaliesForStage(stage.id)
      const nextGate = canAdvance(verdict, open)
      setGate(nextGate)
      if (!nextGate.allowed) return
      await advanceStage(profile)
      await refresh()
      hapticSuccess()
      navigation.goBack()
    } catch {
      setMessage('Le stade n’a pas pu être validé. Réessaie.')
    } finally {
      setValidating(false)
    }
  }

  return (
    <Screen onBack={() => navigation.goBack()} eyebrow="Inspection" title={stage?.label ?? 'Stade introuvable'} subtitle={stage ? 'Photographie le plant entier à la lumière du jour.' : undefined}>
      {stage?.status === 'active' ? (
        <>
          <View style={styles.capture}>
            {photo ? <Image accessibilityLabel="Photo du plant à analyser" source={{ uri: photo.uri }} style={styles.preview} /> : (
              <View style={styles.empty}>
                <View style={styles.camera}><Feather name="camera" size={28} color={colors.ink} /></View>
                <Text style={styles.emptyTitle}>Photo du plant</Text>
                <Text style={styles.emptyText}>Cadre les feuilles et la tige pour faciliter l’analyse.</Text>
              </View>
            )}
            <View style={styles.tools}>
              {Platform.OS !== 'web' ? <Button icon="camera" title="Prendre une photo" variant="secondary" disabled={loading || validating} onPress={() => choosePhoto('camera')} style={styles.tool} /> : null}
              <Button icon="image" title={photo ? 'Remplacer la photo' : 'Choisir une photo'} variant="secondary" disabled={loading || validating} onPress={() => choosePhoto('library')} style={styles.tool} />
            </View>
          </View>
          <Button title={loading ? 'Analyse en cours…' : analyzed ? 'Photo analysée' : 'Analyser la photo'} icon="activity" loading={loading} disabled={!photo || analyzed} onPress={analyze} />
          {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
          {verdict ? (
            <View style={{ gap: 12 }}>
              <Text accessibilityRole="header" style={styles.emptyTitle}>Résultat de l’inspection</Text>
              <VerdictCard verdict={verdict} />
              {gate && !gate.allowed ? (
                <View style={styles.blocked}>
                  <Feather name="lock" size={17} color={colors.warning} />
                  <Text style={styles.blockedText}>{gate.reason}</Text>
                </View>
              ) : null}
              {gate?.allowed ? <Button title="Valider le stade" icon="check" loading={validating} onPress={validateStage} /> : null}
            </View>
          ) : null}
        </>
      ) : stage ? <Text style={styles.emptyText}>Ce stade n’est plus en cours.</Text> : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  capture: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  empty: { minHeight: 205, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 22, backgroundColor: colors.surfaceMuted },
  camera: { width: 55, height: 55, backgroundColor: colors.primaryLight, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  emptyTitle: { ...type.h2, color: colors.ink },
  emptyText: { ...type.body, color: colors.textSecondary, textAlign: 'center' },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 12 },
  tool: { flexGrow: 1 },
  preview: { width: '100%', aspectRatio: 4 / 3, maxHeight: 360, backgroundColor: colors.surfaceAlt },
  error: { ...type.body, color: colors.danger, backgroundColor: colors.dangerBg, padding: 12, borderRadius: radius.sm },
  blocked: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, backgroundColor: colors.warningBg, borderRadius: radius.sm },
  blockedText: { ...type.bodyMed, flex: 1, color: colors.warning },
})
