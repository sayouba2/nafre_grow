import { analyzeInspection } from './api/sensors'
import { plotStorageKey, parsePlots } from './smart-model/src/plot-storage'
import { deviceStorageKey, parseDevice } from './smart-model/src/device-storage'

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
