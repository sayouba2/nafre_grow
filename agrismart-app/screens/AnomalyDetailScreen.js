import { useEffect, useState, useCallback, useRef } from 'react'
import { View, Text, Image, StyleSheet, Linking, Alert } from 'react-native'
import { Feather } from '@expo/vector-icons'
import * as Speech from 'expo-speech'
import { setAudioModeAsync, createAudioPlayer } from 'expo-audio'
import * as FileSystem from 'expo-file-system/legacy'

import { useApp } from '../context/AppContext'
import { getCrop } from '../data/crops'
import { getAnomaly, getInspection, saveAnomalyDetails } from '../db/repo'
import { fetchAnomalyDetails, fetchTts } from '../api/sensors'
import { buildAgroContext } from '../logic/agroContext'
import { colors, type, radius, font } from '../theme'
import Screen from '../components/ui/Screen'
import Card from '../components/ui/Card'
import Pill from '../components/ui/Pill'
import Button from '../components/ui/Button'
import IconCircle from '../components/ui/IconCircle'
import ActionPressable from '../components/ui/ActionPressable'
import Skeleton from '../components/ui/Skeleton'

const SEVERITY_TONE = { faible: 'warning', moyenne: 'warning', 'élevée': 'danger', elevée: 'danger' }

function Section({ icon, title, items }) {
  if (!items?.length) return null
  return (
    <Card>
      <View style={styles.sectionHead}>
        <IconCircle name={icon} color={colors.primary} bg={colors.primaryLight} size={32} iconSize={15} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={{ gap: 8, marginTop: 10 }}>
        {items.map((it, i) => (
          <View key={i} style={styles.itemRow}>
            <View style={styles.bullet} />
            <Text style={styles.itemText}>{it}</Text>
          </View>
        ))}
      </View>
    </Card>
  )
}

export default function AnomalyDetailScreen({ route, navigation }) {
  const { profile, stages } = useApp()
  const anomalyId = route.params?.anomalyId

  const [anomaly, setAnomaly] = useState(null)
  const [inspection, setInspection] = useState(null)
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [speaking, setSpeaking] = useState(false)
  const [audioBusy, setAudioBusy] = useState(false)
  const playerRef = useRef(null)
  const ttsUri = `${FileSystem.cacheDirectory}tts_${anomalyId}.mp3`

  const verdict = (() => {
    try {
      return inspection?.verdict_json ? JSON.parse(inspection.verdict_json) : null
    } catch {
      return null
    }
  })()
  const stage = anomaly ? stages.find((s) => s.id === anomaly.stage_id) : null

  const load = useCallback(
    async (force = false) => {
      setLoading(true)
      setError(null)
      if (force) {
        try {
          await FileSystem.deleteAsync(ttsUri, { idempotent: true })
        } catch {}
      }
      try {
        const a = await getAnomaly(anomalyId)
        setAnomaly(a)
        const insp = a?.inspection_id ? await getInspection(a.inspection_id) : null
        setInspection(insp)

        if (!force && a?.details_json) {
          try {
            setDetails(JSON.parse(a.details_json))
            setLoading(false)
            return
          } catch {}
        }

        let v = null
        try {
          v = insp?.verdict_json ? JSON.parse(insp.verdict_json) : null
        } catch {}

        const stg = a ? stages.find((s) => s.id === a.stage_id) : null
        const d = await fetchAnomalyDetails({
          anomalyType: a?.type,
          description: v?.anomalie?.description,
          severity: a?.severity,
          stage: stg?.label,
          health: v?.sante || insp?.health,
          ...buildAgroContext(profile),
        })
        setDetails(d)
        await saveAnomalyDetails(anomalyId, d)
      } catch {
        setError("Impossible de charger l'explication. Vérifie la connexion au serveur.")
      } finally {
        setLoading(false)
      }
    },
    [anomalyId, profile, stages, ttsUri]
  )

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})
    return () => {
      try {
        playerRef.current?.remove()
      } catch {}
      Speech.stop()
    }
  }, [])

  const speechText = (() => {
    if (!details) return ''
    const parts = [
      `${anomaly?.type}.`,
      details.resume,
      details.causes?.length ? 'Causes probables. ' + details.causes.join('. ') : '',
      details.symptomes?.length ? 'Symptômes. ' + details.symptomes.join('. ') : '',
      details.traitement?.length ? 'Traitement. ' + details.traitement.join('. ') : '',
      details.prevention?.length ? 'Prévention. ' + details.prevention.join('. ') : '',
    ]
    return parts.filter(Boolean).join(' ')
  })()

  const stopSpeech = () => {
    try {
      playerRef.current?.pause()
    } catch {}
    Speech.stop()
    setSpeaking(false)
  }

  const speakWithDevice = () => {
    Speech.speak(speechText, {
      language: 'fr-FR',
      rate: 0.95,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => {
        setSpeaking(false)
        Alert.alert('Lecture indisponible', "La synthèse vocale n'a pas pu démarrer sur cet appareil.")
      },
    })
    setSpeaking(true)
  }

  const toggleSpeech = async () => {
    if (speaking) return stopSpeech()
    if (!speechText) return

    await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})

    try {
      setAudioBusy(true)
      const info = await FileSystem.getInfoAsync(ttsUri)
      if (!info.exists) {
        const b64 = await fetchTts(speechText)
        await FileSystem.writeAsStringAsync(ttsUri, b64, { encoding: FileSystem.EncodingType.Base64 })
      }
      try {
        playerRef.current?.remove()
      } catch {}
      const player = createAudioPlayer(ttsUri)
      playerRef.current = player
      player.addListener('playbackStatusUpdate', (s) => {
        if (s?.didJustFinish) setSpeaking(false)
      })
      player.play()
      setSpeaking(true)
    } catch {
      speakWithDevice()
    } finally {
      setAudioBusy(false)
    }
  }

  const openResource = (requete) => {
    Linking.openURL(`https://www.google.com/search?q=${encodeURIComponent(requete)}`)
  }

  const cropLabel = profile ? getCrop(profile.crop_type)?.label : ''
  const tone = SEVERITY_TONE[(anomaly?.severity || '').toLowerCase()] || 'danger'

  return (
    <Screen onBack={() => navigation.goBack()} eyebrow="Diagnostic" title={anomaly?.type ?? 'Anomalie'} subtitle={stage?.label}>
        {inspection?.photo_uri ? (
          <View style={styles.photoWrap}>
            <Image accessibilityLabel="Photo de l’inspection" source={{ uri: inspection.photo_uri }} style={styles.photo} />
          </View>
        ) : null}

        {anomaly ? (
          <View style={styles.metaRow}>
            {anomaly.severity ? <Pill label={`Gravité ${anomaly.severity}`} tone={tone} icon="alert-triangle" /> : null}
            <Pill label={anomaly.status === 'resolved' ? 'Résolue' : 'À traiter'} tone={anomaly.status === 'resolved' ? 'success' : 'neutral'} />
          </View>
        ) : null}

        {verdict?.anomalie?.description ? (
          <View style={styles.quoteBox}>
            <Text style={styles.observation}>{verdict.anomalie.description}</Text>
          </View>
        ) : null}

        {details && !loading && !error ? (
          <ActionPressable
            onPress={toggleSpeech}
            disabled={audioBusy}
            accessibilityState={{ busy: audioBusy }}
            haptic
            style={styles.audioBar}
          >
            <View style={styles.playCircle}>
              <Feather name={speaking ? 'square' : 'volume-2'} size={19} color={colors.primaryDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.audioTitle}>{audioBusy ? 'Préparation de la voix…' : speaking ? 'Arrêter la lecture' : 'Écouter le diagnostic'}</Text>
              <Text style={styles.audioSub}>Lecture audio en français</Text>
            </View>
          </ActionPressable>
        ) : null}

        {loading ? (
          <View style={{ gap: 12 }}>
            <Skeleton height={90} />
            <Skeleton height={130} />
            <Skeleton height={130} />
          </View>
        ) : error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Button title="Réessayer" icon="refresh-cw" variant="secondary" onPress={() => load(true)} style={{ marginTop: 12 }} />
          </View>
        ) : details ? (
          <View style={{ gap: 12 }}>
            {details.resume ? (
              <Card>
                <Text style={styles.resumeLabel}>Résumé</Text>
                <Text style={styles.resume}>{details.resume}</Text>
              </Card>
            ) : null}

            <Section icon="help-circle" title="Causes probables" items={details.causes} />
            <Section icon="eye" title="Symptômes à observer" items={details.symptomes} />
            <Section icon="tool" title="Traitement recommandé" items={details.traitement} />
            <Section icon="shield" title="Prévention" items={details.prevention} />

            <Card>
              <View style={styles.sectionHead}>
                <IconCircle name="external-link" color={colors.primary} bg={colors.primaryLight} size={32} iconSize={15} />
                <Text style={styles.sectionTitle}>Pour aller plus loin</Text>
              </View>
              <View style={{ marginTop: 8 }}>
                {(details.ressources?.length
                  ? details.ressources
                  : [{ titre: `${anomaly?.type} ${cropLabel}`, requete: `${anomaly?.type} ${cropLabel} traitement` }]
                ).map((r, i) => (
                  <ActionPressable key={i} haptic onPress={() => openResource(r.requete || r.titre)} style={styles.resourceRow}>
                    <Feather name="search" size={15} color={colors.primary} />
                    <Text style={styles.resourceText}>{r.titre}</Text>
                    <Feather name="chevron-right" size={16} color={colors.textFaint} />
                  </ActionPressable>
                ))}
                <ActionPressable
                  haptic
                  onPress={() =>
                    Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${anomaly?.type} ${cropLabel}`)}`)
                  }
                  style={styles.resourceRow}
                >
                  <Feather name="youtube" size={15} color={colors.danger} />
                  <Text style={styles.resourceText}>Vidéos : {anomaly?.type} ({cropLabel})</Text>
                  <Feather name="chevron-right" size={16} color={colors.textFaint} />
                </ActionPressable>
              </View>
            </Card>

            <Button
              title="Régénérer l'explication"
              icon="refresh-cw"
              variant="ghost"
              onPress={() => load(true)}
            />
          </View>
        ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  photoWrap: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  photo: { width: '100%', height: 220, backgroundColor: colors.surfaceAlt },
  metaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  quoteBox: {
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
    padding: 13,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  observation: { ...type.bodyMed, color: colors.textSecondary, fontStyle: 'italic' },
  audioBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 14,
  },
  playCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioTitle: { ...type.title, color: colors.white, fontSize: 15 },
  audioSub: { ...type.caption, color: colors.onInkMuted },
  errorBox: { padding: 16, backgroundColor: colors.dangerBg, borderRadius: radius.lg },
  errorText: { ...type.bodyMed, color: colors.danger },
  resumeLabel: { ...type.overline, color: colors.primary, marginBottom: 6 },
  resume: { ...type.bodyMed, color: colors.text },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionTitle: { ...type.h2, color: colors.text, fontSize: 20 },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bullet: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent, marginTop: 7 },
  itemText: { ...type.body, color: colors.text, flex: 1 },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  resourceText: { ...type.bodyMed, color: colors.primary, flex: 1, fontFamily: font.semibold },
})
