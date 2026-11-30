import { View } from 'react-native'
import { colors, radius } from '../../theme'

export default function Skeleton({ height = 16, width = '100%' }) {
  return <View style={{ height, width, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }} />
}
