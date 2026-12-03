import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import Storage from 'expo-sqlite/kv-store'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import smartDocument from './smart-model/smartDocument'
import headerColors from './smart-model/src/header-colors.json'
import { documentWithPlots, plotStorageKey } from './smart-model/src/plot-storage'
import { documentWithDevice, deviceStorageKey } from './smart-model/src/device-storage'
import { defaultSettings, documentWithSettings, parseSettings, settingsStorageKey } from './smart-model/src/settings-storage'
import { hostReply, readHostRequest } from './smart-model/src/host-bridge'
import { pickPlantImage } from './logic/capture'
import { handleModelRequest } from './model-host'
import { preloadVoice } from './logic/report-player'

export default function App() {
  const webView = useRef(null)
  const [source, setSource] = useState(null)

  useEffect(() => {
    let active = true
    const load = (key) => Storage.getItem(key).catch(() => null)
    Promise.all([load(plotStorageKey), load(deviceStorageKey), load(settingsStorageKey)]).then(([plots, device, settings]) => {
      // Download the voice report recordings in the background.
      preloadVoice((parseSettings(settings) ?? defaultSettings).voiceLanguage)
      const html = documentWithSettings(documentWithDevice(documentWithPlots(smartDocument, plots), device), settings)
      if (active) setSource({ html, baseUrl: 'about:blank' })
    })
    return () => { active = false }
  }, [])

  async function handleMessage(event) {
    const request = readHostRequest(event.nativeEvent.data)
    if (!request) return
    const reply = await handleModelRequest(request, Storage, pickPlantImage).then(
      (value) => hostReply(request.id, true, value),
      () => hostReply(request.id, false),
    )
    const data = JSON.stringify(reply)
    webView.current?.injectJavaScript(`window.dispatchEvent(new MessageEvent('message', { data: ${data} })); true;`)
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={styles.frame}>
        <SafeAreaView edges={['top']} />
        <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.content}>
          {source ? (
            <WebView
              ref={webView}
              source={source}
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={({ url }) => url === 'about:blank'}
              onMessage={handleMessage}
              automaticallyAdjustContentInsets={false}
              contentInsetAdjustmentBehavior="never"
              style={styles.content}
            />
          ) : null}
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  frame: { flex: 1, backgroundColor: headerColors.top },
  content: { flex: 1, backgroundColor: '#F5F7F5' },
})
