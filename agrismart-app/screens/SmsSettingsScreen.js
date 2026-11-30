import { useEffect, useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { getSmsConfig, updateSmsConfig, sendTestSms } from '../api/sensors'
import { hapticSuccess } from '../utils/haptics'
import { colors, type, radius } from '../theme'
import Screen from '../components/ui/Screen'
import Button from '../components/ui/Button'

export default function SmsSettingsScreen({ navigation }) {
  const [settings, setSettings] = useState(null)
  const [configured, setConfigured] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [message, setMessage] = useState(null)

  const load = async () => {
    setSettings('loading')
    setMessage(null)
    try {
      const config = await getSmsConfig()
      setConfigured(config.configured)
      setEnabled(config.enabled)
      setPhone(config.phone || '')
      setSettings('ready')
    } catch {
      setSettings('error')
    }
  }

  useEffect(() => { load() }, [])

  const save = async () => {
    setSaving(true)
    setMessage(null)
    try {
      await updateSmsConfig({ enabled, phone: phone.trim() })
      hapticSuccess()
      setMessage({ text: 'Réglages enregistrés.' })
    } catch (error) {
      setMessage({ error: true, text: error.message || 'Impossible d’enregistrer les réglages.' })
    } finally {
      setSaving(false)
    }
  }

  const test = async () => {
    if (!phone.trim()) {
      setMessage({ error: true, text: 'Saisis un numéro au format international.' })
      return
    }
    setTesting(true)
    setMessage(null)
    try {
      await sendTestSms(phone.trim())
      hapticSuccess()
      setMessage({ text: 'SMS de test envoyé.' })
    } catch (error) {
      setMessage({ error: true, text: error.message || 'Impossible d’envoyer le SMS.' })
    } finally {
      setTesting(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen onBack={() => navigation.goBack()} title="Alertes SMS" subtitle="Reçois une alerte quand la température ou l’humidité dépasse les seuils du capteur.">
        {settings === 'error' ? (
          <View style={styles.form}>
            <Text accessibilityRole="alert" style={styles.errorText}>Impossible de charger les réglages. Vérifie ta connexion au serveur.</Text>
            <Button title="Réessayer" icon="refresh-cw" variant="secondary" onPress={load} />
          </View>
        ) : settings !== 'ready' ? (
          <View style={styles.loading} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.small}>Chargement des réglages…</Text>
          </View>
        ) : (
          <>
            <View style={styles.service}>
              <Feather name={configured ? 'check-circle' : 'alert-circle'} size={19} color={colors.primary} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.serviceTitle}>{configured ? 'Service SMS disponible' : 'Service SMS non configuré'}</Text>
                <Text style={styles.serviceNote}>{configured ? 'Un SMS au maximum toutes les 30 minutes.' : 'Tu peux enregistrer ton numéro. Les envois nécessitent la configuration de Twilio.'}</Text>
              </View>
            </View>
            <View style={styles.form}>
              <View style={styles.switchRow}>
                <Text style={styles.label}>Activer les alertes SMS</Text>
                <Switch accessibilityLabel="Activer les alertes SMS" value={enabled} onValueChange={setEnabled} disabled={saving} thumbColor={colors.white} trackColor={{ true: colors.primary, false: colors.borderStrong }} />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Numéro de téléphone</Text>
                <TextInput accessibilityLabel="Numéro de téléphone, format international" autoComplete="tel" keyboardType="phone-pad" placeholder="+226 70 00 00 00" placeholderTextColor={colors.textFaint} value={phone} onChangeText={setPhone} editable={!saving && !testing} style={styles.input} />
                <Text style={styles.small}>Utilise l’indicatif international, par exemple +226 pour le Burkina Faso.</Text>
              </View>
            </View>
            {message ? <Text accessibilityRole={message.error ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[styles.message, message.error && styles.errorText]}>{message.text}</Text> : null}
            <View style={styles.actions}>
              <Button title="Enregistrer" icon="check" loading={saving} disabled={testing} onPress={save} />
              <Button title="Envoyer un SMS de test" icon="send" variant="secondary" loading={testing} disabled={saving || !configured} onPress={test} />
            </View>
          </>
        )}
      </Screen>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  service: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.md, backgroundColor: colors.primaryLight },
  serviceTitle: { ...type.title, color: colors.primaryDark },
  serviceNote: { ...type.caption, color: colors.textSecondary },
  form: { padding: 16, gap: 15, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingBottom: 14, borderBottomWidth: 1, borderColor: colors.border },
  label: { ...type.label, color: colors.ink, flexShrink: 1 },
  field: { gap: 7 },
  input: { ...type.body, color: colors.ink, padding: 12, minHeight: 49, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted },
  small: { ...type.caption, color: colors.textSecondary },
  actions: { gap: 8 },
  message: { ...type.bodyMed, color: colors.success },
  errorText: { ...type.bodyMed, color: colors.danger },
})
