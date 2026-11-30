import { Platform } from 'react-native'
import * as Haptics from 'expo-haptics'

// Safe wrapper around expo-haptics (no-op on web or unsupported devices)
export function hapticLight() {
  if (Platform.OS === 'web') return
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {})
}

export function hapticSelection() {
  if (Platform.OS === 'web') return
  Haptics.selectionAsync().catch(() => {})
}

export function hapticSuccess() {
  if (Platform.OS === 'web') return
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
}
