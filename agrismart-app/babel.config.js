module.exports = function (api) {
  api.cache(true)
  return {
    // Expo SDK 58's babel-preset-expo automatically configures react-native-worklets/plugin
    presets: ['babel-preset-expo'],
  }
}
