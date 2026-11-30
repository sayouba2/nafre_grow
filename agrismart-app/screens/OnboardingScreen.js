import { useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { CROP_LIST, getCrop, IRRIGATION_TYPES } from '../data/crops'
import { REGIONS, getRegion, getZone } from '../data/regions'
import { SOILS, getSoil } from '../data/soils'
import { createProfile } from '../db/repo'
import { useApp } from '../context/AppContext'
import { hapticSuccess } from '../utils/haptics'
import { colors, radius, type } from '../theme'
import Screen, { Heading } from '../components/ui/Screen'
import Card from '../components/ui/Card'
import IconCircle from '../components/ui/IconCircle'
import Button from '../components/ui/Button'
import ActionPressable from '../components/ui/ActionPressable'

const steps = [
  { key: 'crop', title: 'Que cultives-tu ?', hint: 'Choisis la culture à suivre pour cette parcelle.' },
  { key: 'variety', title: 'Quelle variété ?', hint: 'La variété permet d’affiner le suivi de ta culture.' },
  { key: 'region', title: 'Où se trouve ta parcelle ?', hint: 'La région détermine la météo et les types de sol proposés.' },
  { key: 'soil', title: 'Quel type de sol ?' },
  { key: 'planting_date', title: 'Quand as-tu semé ?', hint: 'Choisis la période qui correspond à ton semis.' },
  { key: 'irrigation', title: 'Comment irrigues-tu ?', hint: 'Choisis le mode d’irrigation de ta parcelle.' },
  { key: 'area', title: 'Quelle est la taille de ta parcelle ?', hint: 'Indique sa surface ou le nombre de plants, si tu le connais.' },
  { key: 'sensor', title: 'As-tu un capteur ?', hint: 'Saisis l’identifiant du capteur associé à cette parcelle, si tu en as un.' },
  { key: 'summary', title: 'Vérifie ta parcelle', hint: 'Vérifie les informations avant de démarrer le suivi.' },
]

const dateOptions = [
  { label: 'Aujourd’hui', days: 0 },
  { label: 'Il y a 1 semaine', days: 7 },
  { label: 'Il y a 2 semaines', days: 14 },
  { label: 'Il y a 1 mois', days: 30 },
]

function isoDaysAgo(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function Choice({ label, detail, emoji, selected, onPress, style }) {
  return (
    <ActionPressable accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={onPress} style={[styles.choice, selected && styles.selected, style]} haptic>
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.choiceLabel}>{label}</Text>
        {detail ? <Text style={styles.small}>{detail}</Text> : null}
      </View>
      <View style={[styles.choiceIndicator, selected && styles.checked]}>
        {selected ? <Feather name="check" size={12} color={colors.white} /> : null}
      </View>
    </ActionPressable>
  )
}

function Field({ label, value, onChangeText, placeholder, onSubmitEditing }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.choiceLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        onSubmitEditing={onSubmitEditing}
        style={styles.input}
      />
    </View>
  )
}

export default function OnboardingScreen({ navigation }) {
  const { refresh } = useApp()
  const [stepIndex, setStepIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [query, setQuery] = useState('')
  const [allSoils, setAllSoils] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const created = useRef(false)
  const submitting = useRef(false)
  const { key, title, hint } = steps[stepIndex]
  const crop = answers.crop ? getCrop(answers.crop) : null
  const region = getRegion(answers.region)
  const zone = getZone(region?.zone)
  const optional = key === 'sensor' || key === 'area' || (key === 'variety' && !crop?.varieties?.length)
  const canContinue = optional || (typeof answers[key] === 'string' && !!answers[key].trim())

  const choose = (value) => {
    setAnswers((previous) => ({
      ...previous,
      [key]: value,
      ...(key === 'crop' && value !== previous.crop ? { variety: undefined } : {}),
      ...(key === 'region' && value !== previous.region ? { soil: getRegion(value)?.soils[0] } : {}),
    }))
  }

  const next = () => {
    if (canContinue) setStepIndex((index) => Math.min(index + 1, steps.length - 1))
  }

  const back = () => {
    if (stepIndex > 0) {
      setError(null)
      setStepIndex((index) => index - 1)
    } else if (navigation.canGoBack()) navigation.goBack()
  }

  const submit = async () => {
    if (submitting.current) return
    submitting.current = true
    setSaving(true)
    setError(null)
    try {
      if (!created.current) {
        await createProfile({
          crop_type: answers.crop,
          variety: answers.variety?.trim() || null,
          planting_date: answers.planting_date,
          region: answers.region,
          soil_type: answers.soil,
          irrigation: answers.irrigation,
          area: answers.area?.trim() || null,
          sensor_id: answers.sensor?.trim() || null,
        })
        created.current = true
      }
      await refresh()
      hapticSuccess()
      if (navigation.canGoBack()) navigation.goBack()
    } catch {
      setError('Impossible d’enregistrer la parcelle. Réessaie.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  const choice = (label, value, detail) => <Choice key={value} label={label} detail={detail} selected={answers[key] === value} onPress={() => choose(value)} />

  const renderStep = () => {
    switch (key) {
      case 'crop':
        return CROP_LIST.map((item) => (
          <Choice key={item.key} label={item.label} emoji={item.emoji} detail={`${item.stages.length} stades de culture`} selected={answers.crop === item.key} onPress={() => choose(item.key)} />
        ))
      case 'variety':
        return crop?.varieties?.length ? (
          <>{crop.varieties.map((item) => choice(item.label, item.label))}{choice('Je ne sais pas', 'Je ne sais pas')}</>
        ) : <Field label="Nom de la variété (facultatif)" value={answers.variety ?? ''} onChangeText={choose} placeholder="Ex. Roma" onSubmitEditing={next} />
      case 'region': {
        const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
        const matching = REGIONS.filter((item) => [item.name, item.oldName, item.chefLieu].some((name) => normalize(name).includes(normalize(query))))
        return (
          <>
            <Field label="Rechercher une région" value={query} onChangeText={setQuery} placeholder="Région ou chef-lieu" />
            {matching.length ? (
              <ScrollView style={styles.regionResults} contentContainerStyle={styles.options} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
                {matching.map((item) => choice(item.name, item.key, `Ex-${item.oldName} · ${item.chefLieu}`))}
              </ScrollView>
            ) : <Text style={styles.small}>Aucune région trouvée.</Text>}
          </>
        )
      }
      case 'soil':
        return (
          <>
            {(allSoils ? Object.keys(SOILS) : region?.soils ?? []).map((soil) => choice(getSoil(soil).label, soil))}
            {!allSoils ? <Button title="Afficher les autres sols" variant="secondary" onPress={() => setAllSoils(true)} /> : null}
          </>
        )
      case 'planting_date':
        return dateOptions.map((item) => choice(item.label, isoDaysAgo(item.days)))
      case 'irrigation':
        return IRRIGATION_TYPES.map((mode) => choice(mode, mode))
      case 'area':
        return <Field label="Surface ou nombre de plants (facultatif)" value={answers.area ?? ''} onChangeText={choose} placeholder="Ex. 0,5 ha ou 200 plants" onSubmitEditing={next} />
      case 'sensor':
        return <Field label="Identifiant du capteur (facultatif)" value={answers.sensor ?? ''} onChangeText={choose} placeholder="Ex. ESP32-01" onSubmitEditing={next} />
      case 'summary':
        return [
          ['Culture', crop?.label], ['Variété', answers.variety?.trim()], ['Région', region?.name],
          ['Sol', getSoil(answers.soil)?.label], ['Semis', answers.planting_date], ['Irrigation', answers.irrigation],
          ['Surface / plants', answers.area?.trim()], ['Capteur', answers.sensor?.trim()],
        ].map(([label, value]) => (
          <View key={label} style={styles.summaryRow}>
            <Text style={styles.small}>{label}</Text>
            <Text style={styles.summaryValue}>{value || '—'}</Text>
          </View>
        ))
      default:
        return null
    }
  }

  const progress = `Étape ${stepIndex + 1} sur ${steps.length}`
  const isFirstLaunch = stepIndex === 0 && !navigation.canGoBack()
  const canGoBack = !saving && !created.current && (stepIndex > 0 || navigation.canGoBack())
  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        key={key}
        title={isFirstLaunch ? 'AgriSmart' : 'Nouvelle parcelle'}
        subtitle={isFirstLaunch ? 'Suivi de tes cultures au Burkina Faso' : progress}
        onBack={canGoBack ? back : undefined}
      >
        <View style={styles.progress} accessibilityRole="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={stepIndex + 1} aria-valuetext={progress}>
          {steps.map((step, index) => <View key={step.key} style={[styles.segment, index <= stepIndex && styles.current]} />)}
        </View>
        <Card style={styles.form}>
          <View style={styles.formTitle}>
            <IconCircle name={{ crop: 'feather', variety: 'tag', region: 'map-pin', soil: 'layers', planting_date: 'calendar', irrigation: 'droplet', area: 'maximize', sensor: 'radio', summary: 'check-circle' }[key]} />
            <Heading title={title} />
          </View>
          {key === 'soil' && zone ? (
            <Text style={styles.small}>{region.name} · Zone {zone.label.toLowerCase()}. {zone.note}</Text>
          ) : hint ? <Text style={styles.small}>{hint}</Text> : null}
          <View style={styles.options}>{renderStep()}</View>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          {key === 'summary' ? (
            <Button title="Créer ma parcelle" icon="check" onPress={submit} loading={saving} />
          ) : <Button title={optional && !answers[key]?.trim() ? 'Passer cette étape' : 'Continuer'} icon="arrow-right" onPress={next} disabled={!canContinue} />}
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  form: { gap: 14 },
  formTitle: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progress: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 4, borderRadius: 3, backgroundColor: colors.border },
  current: { backgroundColor: colors.primary },
  options: { gap: 8 },
  regionResults: { maxHeight: 300 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, minHeight: 55, borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted },
  selected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  choiceIndicator: { width: 20, height: 20, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: colors.primary, borderColor: colors.primary },
  choiceLabel: { ...type.label, color: colors.ink },
  emoji: { fontSize: 23, minWidth: 30, textAlign: 'center' },
  small: { ...type.caption, color: colors.textMuted },
  input: { ...type.body, borderWidth: 1, borderColor: colors.borderStrong, padding: 12, minHeight: 49, borderRadius: radius.sm, backgroundColor: colors.surface, color: colors.ink },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, padding: 9, borderBottomWidth: 1, borderColor: colors.border },
  summaryValue: { ...type.label, color: colors.ink, flexShrink: 1, textAlign: 'right' },
  error: { ...type.body, color: colors.danger },
})
