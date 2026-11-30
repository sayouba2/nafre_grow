import { StyleSheet, Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, radius, type, font } from '../../theme'
import ActionPressable from '../ui/ActionPressable'

const TABS = {
  Accueil: { label: 'Accueil', icon: 'home' },
  Conseils: { label: 'Conseils', icon: 'zap' },
  Parcours: { label: 'Cycle', icon: 'calendar' },
  Profil: { label: 'Parcelles', icon: 'layers' },
}

export default function TabBar({ state, navigation, badgeCount }) {
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.shell, { paddingBottom: Math.max(insets.bottom, 4) }]}>
      <View style={styles.tabs}>
        {state.routes.map((route, index) => {
          const active = state.index === index
          const { icon, label } = TABS[route.name]
          const badge = route.name === 'Parcours' && badgeCount > 0
          const tint = active ? colors.primary : colors.textMuted
          return (
            <ActionPressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={badge ? `${label}, ${badgeCount} anomalie${badgeCount === 1 ? '' : 's'}` : label}
              accessibilityState={{ selected: active }}
              haptic
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
                if (!active && !event.defaultPrevented) navigation.navigate(route.name)
              }}
              style={styles.tab}
            >
              <View style={[styles.tabIcon, active && styles.selected]}>
                <Feather name={icon} size={19} color={tint} />
                {badge ? <Text style={styles.badge}>{badgeCount > 9 ? '9+' : badgeCount}</Text> : null}
              </View>
              <Text style={[styles.label, { color: tint }]}>{label}</Text>
            </ActionPressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  shell: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  tabs: { width: '100%', maxWidth: 640, alignSelf: 'center', flexDirection: 'row', paddingHorizontal: 6 },
  tab: { flex: 1, minHeight: 61, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 5 },
  tabIcon: { width: 48, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.primaryLight },
  label: { ...type.caption, fontFamily: font.bold, fontSize: 10.5, lineHeight: 15 },
  badge: { position: 'absolute', top: -3, right: 3, backgroundColor: colors.warningBg, color: colors.warning, fontFamily: font.extra, fontSize: 9, lineHeight: 16, minWidth: 16, paddingHorizontal: 3, textAlign: 'center', borderRadius: 8 },
})
