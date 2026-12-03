import { analyzeInspection, fetchSensors } from './api/sensors'
import { plotStorageKey, parsePlots } from './smart-model/src/plot-storage'
import { deviceStorageKey, parseDevice } from './smart-model/src/device-storage'
import { settingsStorageKey, parseSettings } from './smart-model/src/settings-storage'
import { playReport, preloadVoice, stopReport } from './logic/report-player'

export async function handleModelRequest(request, storage, pickPhoto) {
  switch (request.action) {
    case 'save-plots': {
      if (!parsePlots(request.value)) throw new Error('Parcelles invalides')
      await storage.setItem(plotStorageKey, request.value)
      break
    }
    case 'save-device': {
      if (!parseDevice(request.value)) throw new Error('État du capteur invalide')
      await storage.setItem(deviceStorageKey, request.value)
      break
    }
    case 'save-settings': {
      const settings = parseSettings(request.value)
      if (!settings) throw new Error('Réglages invalides')
      await storage.setItem(settingsStorageKey, request.value)
      preloadVoice(settings.voiceLanguage)
      break
    }
    case 'play-report':
      return playReport(request.value.language, request.value.clips)
    case 'stop-report':
      stopReport()
      break
    case 'read-sensors': {
      const { temperature, humidity, connected } = await fetchSensors()
      return { temperature, humidity, connected: connected === true }
    }
    case 'pick-photo': {
      if (!pickPhoto) throw new Error('Utilise le sélecteur de photos')
      const photo = await pickPhoto(request.value)
      return photo?.base64 ?? null
    }
    case 'analyze-plant': {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 85000)
      try {
        return await analyzeInspection({ ...request.value, mode: 'photo' }, controller.signal)
      } finally {
        clearTimeout(timer)
      }
    }
  }
}
