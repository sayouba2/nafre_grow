import { useState, useRef } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import Svg, { Path, Defs, LinearGradient, Stop, Line, Circle } from 'react-native-svg'
import { colors, type } from '../../theme'

let uid = 0

// Convert points into a smooth cubic Bezier SVG path (Catmull-Rom style)
function buildSmoothPath(pts) {
  if (pts.length < 2) return ''
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2 < pts.length ? i + 2 : i + 1]

    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

// Smooth Bezier line chart with dashed gridlines, gradient area fill, and live endpoint marker.
export default function LineChart({ values = [], color = colors.primary, height = 112, unit = '' }) {
  const [w, setW] = useState(0)
  const idRef = useRef(`grad${uid++}`)

  if (!values || values.length < 2) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>Pas encore assez de données</Text>
      </View>
    )
  }

  const padTop = 10
  const padBottom = 10
  const padLeft = 36
  const padRight = 10
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const innerH = height - padTop - padBottom
  const chartW = Math.max(w - padLeft - padRight, 0)
  const stepX = values.length > 1 ? chartW / (values.length - 1) : 0

  const pts = values.map((v, i) => ({
    x: padLeft + i * stepX,
    y: padTop + innerH - ((v - min) / span) * innerH,
  }))

  const linePath = w > 0 ? buildSmoothPath(pts) : ''
  const last = pts[pts.length - 1]
  const areaPath =
    w > 0
      ? `${linePath} L ${last.x.toFixed(1)} ${(height - padBottom).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`
      : ''

  const mid = Math.round(((min + max) / 2) * 10) / 10

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      <View style={styles.axisCol}>
        <Text style={styles.axis}>{Math.round(max * 10) / 10}{unit}</Text>
        <Text style={styles.axis}>{mid}{unit}</Text>
        <Text style={styles.axis}>{Math.round(min * 10) / 10}{unit}</Text>
      </View>

      {w > 0 ? (
        <Svg width={w} height={height}>
          <Defs>
            <LinearGradient id={idRef.current} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="0.28" />
              <Stop offset="0.85" stopColor={color} stopOpacity="0.03" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* Subtle horizontal dashed gridlines */}
          {[padTop, padTop + innerH / 2, padTop + innerH].map((yPos, idx) => (
            <Line
              key={idx}
              x1={padLeft}
              y1={yPos}
              x2={w - padRight}
              y2={yPos}
              stroke={colors.border}
              strokeWidth={1}
              strokeDasharray="3,4"
            />
          ))}

          <Path d={areaPath} fill={`url(#${idRef.current})`} />
          <Path d={linePath} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />

          {/* Highlighted current endpoint */}
          <Circle cx={last.x} cy={last.y} r={7} fill={color} fillOpacity={0.18} />
          <Circle cx={last.x} cy={last.y} r={3.5} fill={color} stroke={colors.white} strokeWidth={1.5} />
        </Svg>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceMuted, borderRadius: 12 },
  emptyText: { ...type.caption, color: colors.textFaint },
  axisCol: {
    position: 'absolute',
    left: 0,
    top: 2,
    bottom: 2,
    width: 34,
    justifyContent: 'space-between',
  },
  axis: { ...type.caption, color: colors.textFaint, fontSize: 10 },
})
