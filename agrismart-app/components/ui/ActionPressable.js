import { useState } from 'react'
import { Platform, Pressable, StyleSheet } from 'react-native'
import { colors } from '../../theme'
import { hapticLight } from '../../utils/haptics'

export default function ActionPressable({ children, style, onPress, disabled, haptic, accessibilityState, ...props }) {
  const [focused, setFocused] = useState(false)

  return (
    <Pressable
      {...props}
      aria-checked={accessibilityState?.checked}
      aria-selected={props.accessibilityRole === 'tab' ? accessibilityState?.selected : undefined}
      aria-pressed={!props.accessibilityRole && Platform.OS === 'web' ? accessibilityState?.selected : undefined}
      aria-busy={accessibilityState?.busy}
      accessibilityRole={props.accessibilityRole ?? 'button'}
      accessibilityState={{ ...accessibilityState, ...(disabled ? { disabled: true } : {}) }}
      disabled={disabled}
      onFocus={(event) => setFocused(Platform.OS === 'web' && event.target.matches?.(':focus-visible'))}
      onBlur={() => setFocused(false)}
      onPress={onPress && ((event) => {
        if (haptic) hapticLight()
        onPress(event)
      })}
      style={({ pressed }) => [style, pressed && styles.pressed, focused && Platform.OS === 'web' && styles.focus]}
    >
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },
  focus: { outlineColor: colors.water, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 },
})
