import { View, StyleSheet } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors, radius } from '../../theme'

export default function IconCircle({ name, color = colors.primary, bg = colors.primaryLight, size = 40, iconSize = 18, style }) {
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: Math.min(radius.md, size / 2.4), backgroundColor: bg }, style]}>
      <Feather name={name} size={iconSize} color={color} />
    </View>
  )
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
})
