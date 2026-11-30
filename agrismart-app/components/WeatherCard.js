import { useEffect, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { fetchWeather, weatherInfo, weatherAdvice } from '../logic/weather'
import { colors, type, radius } from '../theme'
import Card from './ui/Card'
import Skeleton from './ui/Skeleton'

const cache = {}
const ttl = 10 * 60 * 1000

function dayLabel(date, index) {
  if (!index) return 'Auj.'
  return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')
}

export default function WeatherCard({ region }) {
  const [data, setData] = useState(() => region ? cache[region.key]?.data : null)
  const [loading, setLoading] = useState(!data)

  useEffect(() => {
    if (!region?.lat) return
    let active = true
    const cached = cache[region.key]
    if (cached && Date.now() - cached.time < ttl) return

    const load = async () => {
      try {
        const forecast = await fetchWeather(region.lat, region.lon)
        cache[region.key] = { data: forecast, time: Date.now() }
        if (active) setData(forecast)
      } catch {
        // Cached weather is still available when the refresh fails.
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [region])

  if (!region?.lat) return null
  const info = data ? weatherInfo(data.current.code) : null
  const advice = data ? weatherAdvice(data.daily) : null

  return (
    <Card style={styles.panel}>
      <View style={styles.header}>
        <View style={styles.locality}>
          <Text accessibilityRole="header" style={styles.title}>Météo locale</Text>
          <Text style={styles.muted}>{region.chefLieu} · {region.name}</Text>
        </View>
        {info ? <Feather name={info.icon} size={32} color={colors.water} /> : null}
      </View>
      {loading ? (
        <View style={styles.skeletons} accessibilityLabel="Chargement de la météo">
          <Skeleton height={48} width="56%" />
          <Skeleton height={68} />
        </View>
      ) : data ? (
        <>
          <View style={styles.current}>
            <View>
              <Text style={styles.temperature}>{data.current.temp}°<Text style={styles.unit}>C</Text></Text>
              <Text style={styles.label}>{info.label}</Text>
            </View>
            <View style={styles.weatherDetails}>
              <Text style={styles.muted}><Feather name="droplet" size={13} color={colors.water} /> {data.current.humidity} %</Text>
              <Text style={styles.muted}><Feather name="umbrella" size={13} color={colors.water} /> {data.current.precip} mm</Text>
            </View>
          </View>
          <View style={styles.forecast}>
            {data.daily.map((day, index) => (
              <View key={day.date} style={[styles.day, !index && styles.today]}>
                <Text style={styles.dayName}>{dayLabel(day.date, index)}</Text>
                <Feather name={weatherInfo(day.code).icon} size={16} color={colors.water} />
                <Text style={styles.label}>{day.tmax}°</Text>
                <Text style={styles.dayName}>{day.tmin}°</Text>
                {day.precip > 0 ? <Text style={styles.rain}>{day.precip} mm</Text> : null}
              </View>
            ))}
          </View>
          {advice ? <Text style={styles.advice}>{advice}</Text> : null}
        </>
      ) : <Text style={styles.muted}>Prévisions indisponibles pour le moment.</Text>}
    </Card>
  )
}

const styles = StyleSheet.create({
  panel: { gap: 14, backgroundColor: colors.waterLight, borderColor: colors.waterLight },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  locality: { flex: 1 },
  title: { ...type.h2, color: colors.ink },
  muted: { ...type.caption, color: colors.textSecondary },
  current: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10 },
  temperature: { ...type.display, color: colors.ink },
  unit: { ...type.title, color: colors.water },
  label: { ...type.label, color: colors.ink },
  weatherDetails: { gap: 5 },
  forecast: { flexDirection: 'row', gap: 4, borderTopWidth: 1, borderColor: colors.surface, paddingTop: 10 },
  day: { flex: 1, minWidth: 0, alignItems: 'center', borderRadius: radius.xs, paddingVertical: 7, gap: 3 },
  today: { backgroundColor: colors.surface },
  dayName: { ...type.caption, fontSize: 11, color: colors.textSecondary, textTransform: 'capitalize', textAlign: 'center' },
  rain: { ...type.caption, fontSize: 10, color: colors.water, textAlign: 'center' },
  advice: { ...type.caption, color: colors.ink, backgroundColor: colors.surface, padding: 10, borderRadius: radius.sm },
  skeletons: { gap: 8 },
})
