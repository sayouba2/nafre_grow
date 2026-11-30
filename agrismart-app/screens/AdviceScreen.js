import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { fetchRecommendations, fetchSensors } from '../api/sensors'
import { useApp } from '../context/AppContext'
import { getCrop } from '../data/crops'
import { getRegion } from '../data/regions'
import { getSoil } from '../data/soils'
import { buildAgroContext } from '../logic/agroContext'
import { colors, type } from '../theme'
import Screen from '../components/ui/Screen'
import Card from '../components/ui/Card'
import IconCircle from '../components/ui/IconCircle'
import Recommendations from '../components/Recommendations'
import WeatherCard from '../components/WeatherCard'

export default function AdviceScreen() {
  const { profile } = useApp()
  if (!profile) return null
  return <AdviceForPlot key={profile.id} profile={profile} />
}

function AdviceForPlot({ profile }) {
  const crop = getCrop(profile.crop_type)
  const region = getRegion(profile.region)
  const soil = getSoil(profile.soil_type)
  const [tips, setTips] = useState([])
  const [source, setSource] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const generate = async () => {
    setLoading(true)
    setError(null)
    try {
      let readings
      try {
        readings = await fetchSensors()
      } catch {
        setError('Le serveur est injoignable. Réessaie quand la connexion est rétablie.')
        return
      }
      if (!readings.connected || readings.temperature == null || readings.humidity == null) {
        setError('Les conseils nécessitent une mesure de température et d’humidité. Vérifie la connexion du capteur dans Accueil.')
        return
      }
      const { temperature, humidity, simulated } = readings
      const result = await fetchRecommendations({ temperature, humidity, ...buildAgroContext(profile) })
      if (!result.tips?.length) {
        setError('Aucun conseil disponible pour ces mesures. Réessaie.')
        return
      }
      setTips(result.tips)
      setSource(`${Number(temperature).toLocaleString('fr-FR')} °C · ${Number(humidity).toLocaleString('fr-FR')} %${simulated ? ' · Mesures simulées' : ''}`)
    } catch {
      setError('Impossible de générer les conseils pour le moment. Réessaie.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Screen title="Conseils de culture" subtitle="Recommandations pour la parcelle active">
      <Card style={styles.plot}>
        <IconCircle name="map-pin" />
        <View style={styles.plotFacts}>
          <Text style={styles.plotTitle}>{[crop?.label, profile.variety].filter(Boolean).join(' · ') || 'Ma parcelle'}</Text>
          {region ? <Text style={styles.caption}>{region.name} · {region.chefLieu}</Text> : null}
          {soil ? <Text style={styles.caption}>{soil.label}</Text> : null}
        </View>
      </Card>
      <Recommendations tips={tips} source={source} loading={loading} error={error} onRefresh={generate} />
      <WeatherCard region={region} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  plot: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  plotFacts: { flex: 1, gap: 3 },
  plotTitle: { ...type.title, color: colors.ink },
  caption: { ...type.caption, color: colors.textSecondary },
})
