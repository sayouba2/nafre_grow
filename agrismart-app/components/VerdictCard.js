import { View, Text, StyleSheet } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors, radius, type, font } from '../theme'
import Pill from './ui/Pill'
import IconCircle from './ui/IconCircle'

const HEALTH = {
  bonne: { tone: 'success', label: 'Bonne santé' },
  moyenne: { tone: 'warning', label: 'Santé moyenne' },
  mauvaise: { tone: 'danger', label: 'Mauvaise santé' },
}

export default function VerdictCard({ verdict }) {
  if (!verdict) return null
  const health = HEALTH[(verdict.sante || '').toLowerCase()] || { tone: 'neutral', label: verdict.sante || '—' }
  const hasAnomaly = verdict.anomalie?.presente
  const ready = verdict.pret_a_avancer

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={styles.overline}>Stade détecté par l'IA</Text>
          <Text style={styles.stage}>{verdict.stade_detecte || '—'}</Text>
        </View>
        <Pill label={health.label} tone={health.tone} icon="activity" />
      </View>

      <View style={[styles.statusBox, { backgroundColor: hasAnomaly ? colors.dangerBg : colors.successBg }]}>
        <IconCircle
          name={hasAnomaly ? 'alert-triangle' : 'check-circle'}
          color={hasAnomaly ? colors.danger : colors.success}
          bg={hasAnomaly ? colors.dangerBg : colors.successBg}
          size={34}
          iconSize={17}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.statusText, { color: hasAnomaly ? colors.danger : colors.success }]}>
            {hasAnomaly ? `${verdict.anomalie.type} · ${verdict.anomalie.gravite}` : 'Aucune anomalie détectée'}
          </Text>
          {hasAnomaly && verdict.anomalie.description ? (
            <Text style={styles.anomalyDesc}>{verdict.anomalie.description}</Text>
          ) : null}
        </View>
      </View>

      {verdict.recommandations?.length ? (
        <View style={styles.recoBlock}>
          <Text style={styles.recoTitle}>Recommandations</Text>
          {verdict.recommandations.map((r, i) => (
            <View key={i} style={styles.recoRow}>
              <View style={styles.numBadge}>
                <Text style={styles.numText}>{i + 1}</Text>
              </View>
              <Text style={styles.reco}>{r}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={[styles.ready, { backgroundColor: ready ? colors.successBg : colors.warningBg }]}>
        <Feather name={ready ? 'unlock' : 'clock'} size={17} color={ready ? colors.success : colors.warning} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.readyText, { color: ready ? colors.success : colors.warning }]}>
            {ready ? 'Prêt à passer au stade suivant' : 'Stade pas encore terminé'}
          </Text>
          {verdict.raison_blocage ? <Text style={styles.readyReason}>{verdict.raison_blocage}</Text> : null}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  overline: { ...type.overline, color: colors.textFaint },
  stage: { ...type.h2, color: colors.text, marginTop: 2 },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: radius.md,
    padding: 13,
    marginTop: 14,
  },
  statusText: { ...type.title, fontSize: 15 },
  anomalyDesc: { ...type.caption, color: colors.textSecondary, marginTop: 3, lineHeight: 17 },
  recoBlock: { marginTop: 16, gap: 8 },
  recoTitle: { ...type.label, color: colors.textMuted },
  recoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.surfaceMuted,
    padding: 11,
    borderRadius: radius.md,
  },
  numBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  numText: { fontFamily: font.displayBold, fontSize: 11.5, color: colors.accent },
  reco: { ...type.body, color: colors.text, flex: 1 },
  ready: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, padding: 13, marginTop: 16 },
  readyText: { ...type.title },
  readyReason: { ...type.caption, color: colors.textSecondary, marginTop: 2 },
})
