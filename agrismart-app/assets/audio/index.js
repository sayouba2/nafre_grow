// Voice report recordings, one folder per language.
// The bundler needs every file listed by name: to add a language, copy the
// "french" block, point it at the new folder, and add the language to
// smart-model/src/config/voice-languages.json with the same id.
// Clip ids must match the ones in smart-model/src/field-status.ts.

export const voiceClips = {
  french: {
    opening: require('./french/opening.m4a'),
    all_good: require('./french/all_good.m4a'),
    closing: require('./french/closing.m4a'),
    humidity_low: require('./french/humidity/low_humidity.m4a'),
    humidity_good: require('./french/humidity/good_humidity.m4a'),
    humidity_high: require('./french/humidity/high_humidity.m4a'),
    temperature_low: require('./french/temperature/low_temp.m4a'),
    temperature_good: require('./french/temperature/good_temp.m4a'),
    temperature_high: require('./french/temperature/high_temp.m4a'),
  },
}

// Language used when a clip is missing in the chosen language.
export const fallbackLanguage = 'french'

export function voiceClip(language, clip) {
  return voiceClips[language]?.[clip] ?? voiceClips[fallbackLanguage]?.[clip] ?? null
}
