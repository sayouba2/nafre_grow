import { useState, useCallback, useRef } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { View, Text, StyleSheet, RefreshControl, useWindowDimensions } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { fetchSensors } from '../api/sensors'
import { evaluateAlerts } from '../logic/alerts'
import { POLL_INTERVAL } from '../config'
import { useApp } from '../context/AppContext'
import { getCrop } from '../data/crops'
import { getRegion } from '../data/regions'
import { colors, type, radius } from '../theme'
import Screen from '../components/ui/Screen'
import Card from '../components/ui/Card'
import Pill from '../components/ui/Pill'
import IconCircle from '../components/ui/IconCircle'
import Button from '../components/ui/Button'
import ActionPressable from '../components/ui/ActionPressable'
import SensorCard from '../components/SensorCard'
import AlertBanner from '../components/AlertBanner'
import WeatherCard from '../components/WeatherCard'
import HistoryCard from '../components/HistoryCard'

function plotLabel(profile) {
  if (!profile) return 'Ma parcelle'
  return [getCrop(profile.crop_type)?.label ?? profile.crop_type, profile.variety, getRegion(profile.region)?.name].filter(Boolean).join(' · ')
}

export default function HomeScreen({ navigation }) {
  const { profile, profiles, switchProfile, stages, currentStage, openAnomalyCount } = useApp()
  const { width } = useWindowDimensions()
  const crop = profile ? getCrop(profile.crop_type) : null
  const region = profile ? getRegion(profile.region) : null

  const [data, setData] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [netError, setNetError] = useState(null)

  const [fieldsOpen, setFieldsOpen] = useState(false)
  const [switchError, setSwitchError] = useState(false)
  const request = useRef(null)

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true)
    if (!request.current) {
      request.current = fetchSensors()
        .then((reading) => {
          setData(reading)
          setNetError(null)
        })
        .catch(() => setNetError('Connexion au serveur indisponible.'))
        .finally(() => { request.current = null })
    }
    await request.current
    if (manual) setRefreshing(false)
  }, [])

  useFocusEffect(useCallback(() => {
    load()
    const id = setInterval(load, POLL_INTERVAL)
    return () => clearInterval(id)
  }, [load]))

  const alerts = netError ? [] : evaluateAlerts(data)
  const connected = !netError && data?.connected === true
  const offline = !!netError || data?.connected === false
  const simulated = connected && data?.simulated === true
  const doneCount = stages.filter((stage) => stage.status === 'done').length
  const active = currentStage?.status === 'active'
  const wide = width >= 880
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

  const openHealth = () => navigation.navigate('Parcours', { screen: 'Anomalies', initial: false })
  const inspect = () => navigation.navigate('Parcours', active ? {
    screen: 'Inspection', params: { stageId: currentStage.id }, initial: false,
  } : { screen: 'Timeline' })

  return (
    <Screen
      wide
      title="AgriSmart"
      eyebrow={today}
      action={(
        <ActionPressable accessibilityLabel="Alertes de la parcelle" onPress={openHealth} style={styles.headerIcon} haptic>
          <Feather name="bell" size={21} color={colors.white} />
          {openAnomalyCount > 0 ? <View style={styles.bellDot} /> : null}
        </ActionPressable>
      )}
      header={(
        <View style={styles.fieldPicker}>
          <ActionPressable
            accessibilityLabel={`Choisir une parcelle, ${crop?.label ?? 'ma culture'}`}
            aria-expanded={fieldsOpen}
            onPress={() => setFieldsOpen(!fieldsOpen)}
            style={styles.fieldToggle}
            haptic
          >
            <Feather name="map-pin" size={20} color={colors.white} />
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Parcelle active</Text>
              <Text style={styles.fieldName}>{plotLabel(profile)}</Text>
            </View>
            <Feather name={fieldsOpen ? 'chevron-up' : 'chevron-down'} size={21} color={colors.white} />
          </ActionPressable>
          {fieldsOpen ? (
            <View style={styles.fieldChoices}>
              {profiles.map((item) => (
                <ActionPressable
                  key={item.id}
                  accessibilityLabel={plotLabel(item)}
                  accessibilityState={{ selected: item.id === profile?.id }}
                  style={styles.fieldOption}
                  onPress={async () => {
                    setFieldsOpen(false)
                    setSwitchError(false)
                    if (item.id !== profile?.id) {
                      try {
                        await switchProfile(item.id)
                      } catch {
                        setSwitchError(true)
                      }
                    }
                  }}
                  haptic
                >
                  <Text style={styles.fieldOptionLabel}>{plotLabel(item)}</Text>
                  {item.id === profile?.id ? <Feather name="check" size={17} color={colors.primary} /> : null}
                </ActionPressable>
              ))}
              <ActionPressable style={styles.fieldOption} haptic onPress={() => {
                setFieldsOpen(false)
                navigation.navigate('Profil', { screen: 'ProfilMain' })
              }}>
                <Text style={styles.fieldOptionLabel}>Gérer mes parcelles</Text>
                <Feather name="chevron-right" size={17} color={colors.primary} />
              </ActionPressable>
            </View>
          ) : null}
        </View>
      )}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
    >
      {switchError ? <Text accessibilityRole="alert" style={styles.error}>Impossible de changer de parcelle. Réessaie.</Text> : null}
      {openAnomalyCount > 0 ? (
        <ActionPressable onPress={openHealth} style={styles.warning} haptic>
          <Feather name="alert-triangle" size={18} color={colors.warning} />
          <Text style={styles.warningText}>{openAnomalyCount === 1 ? '1 anomalie à traiter' : `${openAnomalyCount} anomalies à traiter`}</Text>
          <Feather name="chevron-right" size={19} color={colors.warning} />
        </ActionPressable>
      ) : null}
      <AlertBanner alerts={alerts} />
      <View style={[styles.columns, wide && styles.twoColumns]}>
        <View style={[styles.column, wide && styles.mainColumn]}>
          <Card style={styles.sensorDevice}>
            <View style={styles.row}>
              <IconCircle name={offline ? 'wifi-off' : 'radio'} size={38} />
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={styles.cardTitle}>Capteur de terrain</Text>
                {profile?.sensor_id ? <Text style={styles.caption}>ID {profile.sensor_id}</Text> : null}
              </View>
              <Pill label={simulated ? 'Mode simulation' : connected ? 'Connecté' : offline ? 'Hors ligne' : 'Connexion…'} tone={simulated || offline ? 'warning' : connected ? 'success' : 'neutral'} />
            </View>
            {offline ? <Text style={styles.caption}>{data?.lastUpdate ? `Dernière réception à ${data.lastUpdate}.` : netError || 'Le serveur ne reçoit pas de mesures du capteur.'}</Text> : null}
            <Button title="Actualiser les mesures" icon="refresh-cw" variant="ghost" loading={refreshing} onPress={() => load(true)} />
          </Card>

          <View style={styles.measurements}>
            <View style={styles.measureHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Mesures du capteur</Text>
              {connected ? (
                <View style={styles.live}>
                  <View style={styles.statusDot} />
                  <Text style={styles.caption}>{simulated ? 'Mesures simulées' : data.lastUpdate ? `À ${data.lastUpdate}` : 'En direct'}</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.sensorGrid}>
              <SensorCard label="Température" icon="thermometer" value={data?.temperature} unit="°C" range={data?.thresholds?.temperature} accentColor={colors.accent} />
              <SensorCard label="Humidité" icon="droplet" value={data?.humidity} unit="%" range={data?.thresholds?.humidity} accentColor={colors.water} />
            </View>
          </View>

          <Card style={styles.cycle}>
            <View style={styles.row}>
              <View style={styles.cycleIcon}><Feather name="calendar" size={22} color={colors.white} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.cycleKicker}>{active ? 'Stade en cours' : 'Cycle de culture'}</Text>
                <Text style={styles.cycleTitle}>{active ? currentStage.label : 'Cycle terminé'}</Text>
              </View>
              <Text style={styles.cycleCount}>{doneCount}/{stages.length}</Text>
            </View>
            <View accessibilityLabel={`${doneCount} stades validés sur ${stages.length}`} style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${stages.length ? doneCount / stages.length * 100 : 0}%` }]} />
            </View>
            <Button title={active ? 'Inspecter' : 'Voir le cycle'} icon={active ? 'camera' : 'arrow-right'} variant="ghost" onPress={inspect} />
          </Card>
          {wide ? <HistoryCard /> : null}
        </View>

        <View style={[styles.column, wide && styles.sideColumn]}>
          <Card style={styles.sensorDevice}>
            <View style={styles.row}>
              <IconCircle name="zap" bg={colors.accentLight} color={colors.accent} size={36} />
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={styles.cardTitle}>Conseils pour la parcelle</Text>
                <Text style={styles.caption}>À partir des mesures et de la culture suivie</Text>
              </View>
            </View>
            <Button title="Ouvrir les conseils" icon="arrow-right" variant="ghost" onPress={() => navigation.navigate('Conseils')} />
          </Card>
          <WeatherCard key={region?.key} region={region} />
          {!wide ? <HistoryCard /> : null}
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  columns: { gap: 16 },
  twoColumns: { flexDirection: 'row', alignItems: 'flex-start' },
  column: { gap: 16, minWidth: 0 },
  sideColumn: { flex: 1 },
  mainColumn: { flex: 1.3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  headerIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.15)' },
  bellDot: { position: 'absolute', right: 10, top: 9, width: 7, height: 7, borderRadius: 4, backgroundColor: '#FBCD72' },
  fieldPicker: { gap: 6 },
  fieldToggle: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', padding: 11 },
  fieldLabel: { ...type.caption, color: colors.onInkMuted },
  fieldName: { ...type.label, color: colors.white },
  fieldChoices: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 5 },
  fieldOption: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 45, paddingHorizontal: 10, borderRadius: radius.sm },
  fieldOptionLabel: { ...type.label, color: colors.primaryDark, flex: 1 },
  warning: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: colors.warningBg, borderRadius: radius.md, borderLeftWidth: 3, borderLeftColor: '#DEAB4C' },
  warningText: { ...type.label, color: colors.warning, flex: 1 },
  sensorDevice: { gap: 12 },
  cardTitle: { ...type.title, color: colors.ink },
  caption: { ...type.caption, color: colors.textMuted },
  error: { ...type.body, color: colors.danger },
  measurements: { gap: 8 },
  measureHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 5, paddingHorizontal: 2 },
  sectionTitle: { ...type.h2, color: colors.ink },
  live: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  sensorGrid: { flexDirection: 'row', gap: 10 },
  cycle: { backgroundColor: colors.primary, borderColor: colors.primary, gap: 12 },
  cycleIcon: { width: 42, height: 42, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  cycleKicker: { ...type.caption, color: colors.onInkMuted },
  cycleTitle: { ...type.h2, color: colors.white },
  cycleCount: { ...type.metric, color: colors.white },
  progressTrack: { height: 5, backgroundColor: 'rgba(255,255,255,0.28)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 5, backgroundColor: colors.white },
})
