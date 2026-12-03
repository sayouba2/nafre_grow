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
  moore: {
    opening: require('./moore/opening_mor.m4a'),
    all_good: require('./moore/all_good_mor.m4a'),
    closing: require('./moore/closing_mor.m4a'),
    humidity_low: require('./moore/humidity/low_humidity_mor.m4a'),
    humidity_good: require('./moore/humidity/good_humiduty_mor.m4a'),
    humidity_high: require('./moore/humidity/high_humidity_mor.m4a'),
    temperature_low: require('./moore/temperature/low_temp_mor.m4a'),
    temperature_good: require('./moore/temperature/good_temp_mor.m4a'),
    temperature_high: require('./moore/temperature/high_temp_mor.m4a'),
  },
}

// Language used when a clip is missing in the chosen language.
export const fallbackLanguage = 'french'

export function voiceClip(language, clip) {
  return voiceClips[language]?.[clip] ?? voiceClips[fallbackLanguage]?.[clip] ?? null
}
