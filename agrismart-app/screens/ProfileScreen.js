import { View, Text, StyleSheet, Alert, Platform } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { useApp } from '../context/AppContext'
import { getCrop } from '../data/crops'
import { getRegion, getZone } from '../data/regions'
import { getSoil } from '../data/soils'
import { colors, type, radius } from '../theme'
import Screen from '../components/ui/Screen'
import Button from '../components/ui/Button'
import ActionPressable from '../components/ui/ActionPressable'

function CultureRow({ item, active, onPress }) {
  const crop = getCrop(item.crop_type)
  const region = getRegion(item.region)
  const content = (
    <>
      <View style={[styles.cropIcon, active && styles.activeIcon]}>
        <Text style={{ fontSize: 22 }}>{crop?.emoji ?? '🌱'}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{crop?.label ?? item.crop_type}{item.variety ? ` · ${item.variety}` : ''}</Text>
        <Text style={styles.rowSubtitle}>{region?.name ?? 'Région non renseignée'}</Text>
      </View>
      {active ? <Text style={styles.activeLabel}>Active</Text> : <Feather name="arrow-right" size={18} color={colors.textMuted} />}
    </>
  )
  if (active) return <View style={[styles.culture, styles.activeCulture]}>{content}</View>
  return <ActionPressable onPress={onPress} haptic style={styles.culture}>{content}</ActionPressable>
}

export default function ProfileScreen({ navigation }) {
  const { profile, profiles, switchProfile, removeProfile } = useApp()
  const crop = profile ? getCrop(profile.crop_type) : null
  const region = profile ? getRegion(profile.region) : null
  const details = [
    ['Variété', profile?.variety],
    ['Date de semis', profile?.planting_date],
    ['Région', region ? `${region.name} (ex-${region.oldName})` : null],
    ['Chef-lieu', region?.chefLieu],
    ['Zone climatique', region ? getZone(region.zone)?.label : null],
    ['Type de sol', profile ? getSoil(profile.soil_type)?.label : null],
    ['Irrigation', profile?.irrigation],
    ['Surface / plants', profile?.area],
    ['Capteur IoT', profile?.sensor_id],
  ]

  const confirmDelete = () => {
    const message = `Supprimer « ${crop?.label} » et tout son historique ? Cette action est irréversible.`
    if (Platform.OS === 'web') {
      if (window.confirm(message)) removeProfile(profile.id)
      return
    }
    Alert.alert('Supprimer cette parcelle', message, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => removeProfile(profile.id) },
    ])
  }

  return (
    <Screen
      title="Mes parcelles"
      subtitle={`${profiles.length} parcelle${profiles.length === 1 ? '' : 's'}`}
      action={<View style={styles.headerGlyph}><Feather name="layers" size={23} color={colors.white} /></View>}
    >
      <View style={styles.group}>
        {profiles.map((item) => (
          <CultureRow key={item.id} item={item} active={item.id === profile?.id} onPress={() => switchProfile(item.id)} />
        ))}
        <Button title="Ajouter une parcelle" icon="plus" variant="dark" onPress={() => navigation.navigate('AjouterCulture')} />
      </View>

      <View style={styles.detail}>
        <View style={styles.detailHead}>
          <Text style={styles.eyebrow}>Parcelle active</Text>
          <Text accessibilityRole="header" style={styles.detailTitle}>Fiche de culture</Text>
        </View>
        {details.map(([label, value]) => (
          <View key={label} style={styles.fact}>
            <Text style={styles.factLabel}>{label}</Text>
            <Text style={styles.factValue}>{value || '—'}</Text>
          </View>
        ))}
      </View>

      <View style={styles.group}>
        <Text accessibilityRole="header" style={styles.groupTitle}>Réglages</Text>
        <ActionPressable onPress={() => navigation.navigate('AlertesSMS')} haptic style={styles.culture}>
          <View style={styles.cropIcon}><Feather name="message-square" size={20} color={colors.ink} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Alertes SMS</Text>
            <Text style={styles.rowSubtitle}>Seuils de température et d’humidité</Text>
          </View>
          <Feather name="arrow-right" size={18} color={colors.textMuted} />
        </ActionPressable>
        <Button title="Supprimer la parcelle active" icon="trash-2" variant="danger" onPress={confirmDelete} />
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  headerGlyph: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.15)' },
  group: { gap: 9 },
  groupTitle: { ...type.h2, color: colors.ink, marginBottom: 3 },
  culture: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  activeCulture: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  cropIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, backgroundColor: colors.surfaceAlt },
  activeIcon: { backgroundColor: colors.surface },
  rowTitle: { ...type.title, color: colors.ink },
  rowSubtitle: { ...type.caption, color: colors.textSecondary },
  activeLabel: { ...type.caption, color: colors.primary },
  detail: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, overflow: 'hidden' },
  detailHead: { padding: 16, backgroundColor: colors.surfaceAlt, gap: 4 },
  eyebrow: { ...type.overline, color: colors.primary },
  detailTitle: { ...type.h2, color: colors.ink },
  fact: { flexDirection: 'row', gap: 12, justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderColor: colors.border },
  factLabel: { ...type.caption, color: colors.textMuted, flex: 0.85 },
  factValue: { ...type.label, color: colors.ink, textAlign: 'right', flex: 1.15 },
})
